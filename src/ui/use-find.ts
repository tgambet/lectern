import { useEffect, useRef, useState } from "preact/hooks";
import { contextOf, findMatches } from "../find/match.ts";
import {
  clearPaint,
  firstInView,
  isReachable,
  paint,
  landOn,
  readPage,
  reveal,
} from "../find/page.ts";

/** A search inside one document. Each `id` is a new search: it moves the reader to a match. */
export interface FindRequest {
  id: number;
  path: string;
  query: string;
  /** From a search result: the words the index matched, used when the query is not there as typed. */
  terms: readonly string[];
}

export interface Found {
  count: number;
  more: boolean;
  /** Position of the current match, from 0. */
  index: number;
  /** The current match in its sentence, for screen readers. */
  context: string;
}

const TYPING_MS = 100;

/**
 * Finds `request` in `root` and keeps the matches painted, across re-renders
 * of the document (`content` changes identity with it). `found` is null until
 * the document has been searched.
 */
export function useFind(
  request: FindRequest | null,
  root: () => Element | null,
  content: unknown,
  bar: () => Element | null,
) {
  const [found, setFound] = useState<Found | null>(null);
  const page = useRef<{ text: string; ranges: Range[]; contexts: string[] } | null>(null);
  const shown = useRef<number | null>(null);
  const at = useRef(0);
  const more = useRef(false);

  const show = (index: number, move: boolean) => {
    const { ranges, contexts } = page.current!;
    at.current = index;
    const range = ranges[index];
    const doc = (range?.startContainer ?? root())?.ownerDocument;
    if (doc) paint(doc, ranges, range);
    if (range && move) {
      reveal(range);
      // Someone typing in the find field stays there.
      if (!bar()?.contains(document.activeElement)) landOn(range, "caret");
    }
    setFound({ count: ranges.length, more: more.current, index, context: contexts[index] ?? "" });
  };

  useEffect(() => {
    const el = request && root();
    if (!el) {
      setFound(null);
      return;
    }
    const doc = el.ownerDocument;
    const search = () => {
      const { text, rangeOf } = readPage(el);
      const result = findMatches(text, request.query, request.terms);
      const ranges: Range[] = [];
      const contexts: string[] = [];
      let best = 0;
      result.matches.forEach((match, i) => {
        const range = rangeOf(match);
        if (!isReachable(range)) return;
        if (i <= result.best) best = ranges.length;
        ranges.push(range);
        contexts.push(contextOf(text, match));
      });
      page.current = { text, ranges, contexts };
      more.current = result.more;
      if (shown.current === request.id) {
        // The same search on a document that changed: stay put.
        show(Math.min(at.current, Math.max(ranges.length - 1, 0)), false);
      } else {
        shown.current = request.id;
        show(request.terms.length > 0 ? best : firstInView(ranges), true);
      }
    };
    // Results move the reader at once; typing waits for a pause.
    const timer =
      request.terms.length > 0 || shown.current === request.id
        ? (search(), 0)
        : setTimeout(search, TYPING_MS);
    return () => {
      clearTimeout(timer);
      clearPaint(doc);
    };
  }, [request, content]);

  return {
    found,
    /** Goes to the next (`1`) or previous (`-1`) match, around the ends. */
    step: (direction: 1 | -1) => {
      const count = page.current?.ranges.length ?? 0;
      if (found && count > 0) show((at.current + direction + count) % count, true);
    },
    /** Leaves the reader on the current match, selected; false when there is none. */
    settle: (): boolean => {
      const range = found ? page.current?.ranges[at.current] : undefined;
      if (range) landOn(range, "select");
      return !!range;
    },
  };
}
