/**
 * The DOM side of find in document (ADR 0018): reads the text on the page,
 * paints matches with the CSS Custom Highlight API and brings one into view.
 * Works the same on Lectern's own document and on an HTML document's frame.
 */
import { capabilities } from "../platform/capabilities.ts";
import { BLOCK_BREAK, type TextMatch } from "./match.ts";

type FrameWindow = Window & typeof globalThis;

/** On the page, but not part of what the document says. */
const LEFT_OUT = "script, style, template, noscript, .lc-code__bar, .lc-note-ref, .lc-sr-only";
const INLINE = new Set(
  "A ABBR B BDI BDO CITE CODE DATA DEL DFN EM FONT I INS KBD LABEL MARK Q S SAMP SMALL SPAN STRONG SUB SUP TIME U VAR WBR".split(
    " ",
  ),
);

function blockOf(node: Node): Element | null {
  let el = node.parentElement;
  while (el && INLINE.has(el.tagName)) el = el.parentElement;
  return el;
}

export interface PageText {
  text: string;
  rangeOf: (match: TextMatch) => Range;
}

export function readPage(root: Element): PageText {
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(
    root,
    5 /* elements and text */,
    (node) =>
      node.nodeType === 1
        ? (node as Element).matches(LEFT_OUT)
          ? 2 /* reject */
          : 3 /* skip */
        : 1 /* accept */,
  );
  const nodes: Text[] = [];
  const starts: number[] = [];
  const parts: string[] = [];
  let length = 0;
  let block: Element | null = null;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const own = blockOf(node);
    if (nodes.length > 0 && own !== block) {
      parts.push(BLOCK_BREAK);
      length++;
    }
    block = own;
    nodes.push(node);
    starts.push(length);
    parts.push(node.data);
    length += node.data.length;
  }

  /** Index of the text node holding the character at `at`. */
  const nodeAt = (at: number) => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (starts[middle]! <= at) low = middle;
      else high = middle - 1;
    }
    return low;
  };
  return {
    text: parts.join(""),
    rangeOf({ start, end }) {
      const range = doc.createRange();
      const first = nodeAt(start);
      const last = nodeAt(end - 1);
      range.setStart(nodes[first]!, start - starts[first]!);
      range.setEnd(nodes[last]!, end - starts[last]!);
      return range;
    },
  };
}

const parentOf = (range: Range) => range.startContainer.parentElement;

/** Shown, or in a closed `<details>` that can be opened to show it. */
export function isReachable(range: Range): boolean {
  const parent = parentOf(range);
  return !!parent && (parent.checkVisibility() || !!parent.closest("details:not([open])"));
}

const ALL = "lectern-find";
const CURRENT = "lectern-find-current";
const sheets = new WeakMap<Document, CSSStyleSheet>();

/** An HTML document has none of Lectern's styles: the colors are copied from the app. */
function styleFrame(doc: Document, win: FrameWindow) {
  let sheet = sheets.get(doc);
  if (!sheet) {
    sheet = new win.CSSStyleSheet();
    sheets.set(doc, sheet);
    doc.adoptedStyleSheets.push(sheet);
  }
  const app = getComputedStyle(document.documentElement);
  const token = (name: string) => app.getPropertyValue(`--${name}`).trim();
  sheet.replaceSync(
    `::highlight(${ALL}) { background-color: ${token("highlight")}; color: ${token("ink")}; text-decoration: underline; }
     ::highlight(${CURRENT}) { background-color: ${token("accent")}; color: ${token("on-accent")}; }`,
  );
}

export function paint(doc: Document, ranges: Range[], current: Range | undefined): void {
  const win = doc.defaultView as FrameWindow | null;
  if (!win || !capabilities.hasCustomHighlights) return;
  if (doc !== document) styleFrame(doc, win);
  const { highlights } = win.CSS;
  highlights.set(ALL, new win.Highlight(...ranges));
  const top = new win.Highlight(...(current ? [current] : []));
  top.priority = 1;
  highlights.set(CURRENT, top);
}

export function clearPaint(doc: Document): void {
  const win = doc.defaultView as FrameWindow | null;
  if (!win || !capabilities.hasCustomHighlights) return;
  win.CSS.highlights.delete(ALL);
  win.CSS.highlights.delete(CURRENT);
}

/** Space above the visible part of the page: the sticky header and the find bar. */
function coveredTop(doc: Document): number {
  return parseFloat(doc.defaultView!.getComputedStyle(doc.documentElement).scrollPaddingTop) || 0;
}

/** Position in `ranges` of the first one at or below the top of the window; else 0. */
export function firstInView(ranges: Range[]): number {
  const doc = ranges[0]?.startContainer.ownerDocument;
  if (!doc) return 0;
  const top = coveredTop(doc);
  return Math.max(
    ranges.findIndex((range) => range.getBoundingClientRect().top >= top),
    0,
  );
}

/** Scrolls as little as needed: what is already in view does not move. */
export function reveal(range: Range): void {
  const doc = range.startContainer.ownerDocument!;
  const win = doc.defaultView!;
  for (let el = parentOf(range); el; el = el.parentElement) {
    if (el.tagName === "DETAILS") (el as HTMLDetailsElement).open = true;
  }
  // Inner scrollers: wide code blocks and tables, or an HTML document's own panes.
  for (let el = parentOf(range); el && el !== doc.body; el = el.parentElement) {
    const wide = el.scrollWidth > el.clientWidth;
    const tall = el.scrollHeight > el.clientHeight;
    if (!wide && !tall) continue;
    const { overflowX, overflowY } = win.getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const at = range.getBoundingClientRect();
    if (wide && /auto|scroll/.test(overflowX) && (at.left < box.left || at.right > box.right))
      el.scrollLeft += at.left - box.left - el.clientWidth / 3;
    if (tall && /auto|scroll/.test(overflowY) && (at.top < box.top || at.bottom > box.bottom))
      el.scrollTop += at.top - box.top - el.clientHeight / 3;
  }
  const at = range.getBoundingClientRect();
  if (at.top < coveredTop(doc) || at.bottom > win.innerHeight - at.height)
    win.scrollBy({ top: at.top - win.innerHeight / 3, behavior: "instant" });
}

/**
 * Puts the reader at a match: the focus on its block, as for an anchor, and the
 * caret (or the selection) on the match. Tab, a screen reader and "Add a note"
 * go on from there. In a frame only the selection moves: focus inside it would
 * take the app's shortcuts away.
 */
export function landOn(range: Range, how: "caret" | "select"): void {
  const doc = range.startContainer.ownerDocument!;
  const block = blockOf(range.startContainer) as HTMLElement | null;
  if (doc === document && block) {
    if (block.tabIndex < 0) block.setAttribute("tabindex", "-1");
    block.dataset.found = "";
    block.focus({ preventScroll: true });
  }
  const selection = doc.getSelection();
  if (how === "caret") selection?.collapse(range.startContainer, range.startOffset);
  else {
    selection?.removeAllRanges();
    selection?.addRange(range.cloneRange());
  }
}
