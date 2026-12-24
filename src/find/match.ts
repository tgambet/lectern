/** Finds a query in the text of the open document (ADR 0018). No DOM: see `page.ts` for that. */

export interface TextMatch {
  start: number;
  end: number;
}

export interface Matches {
  matches: TextMatch[];
  /** There are more than `MAX_MATCHES`. */
  more: boolean;
  /** Position in `matches` of the best place to start reading. */
  best: number;
}

export const MAX_MATCHES = 1000;
/** Separates blocks in the searched text, so that no match spans two of them. */
export const BLOCK_BREAK = "\u0000";
/** Words this close together count as one passage. */
const PASSAGE = 300;

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function collect(text: string, pattern: RegExp): Pick<Matches, "matches" | "more"> {
  const matches: TextMatch[] = [];
  for (const m of text.matchAll(pattern)) {
    if (matches.length === MAX_MATCHES) return { matches, more: true };
    matches.push({ start: m.index, end: m.index + m[0].length });
  }
  return { matches, more: false };
}

/** The first match opening the passage that holds the most different words. */
function bestPassage(text: string, matches: TextMatch[]): number {
  let best = 0;
  let most = 0;
  for (let i = 0; i < matches.length; i++) {
    const words = new Set<string>();
    const limit = matches[i]!.start + PASSAGE;
    for (let j = i; j < matches.length && matches[j]!.start < limit; j++) {
      words.add(text.slice(matches[j]!.start, matches[j]!.end).toLowerCase());
    }
    if (words.size > most) {
      most = words.size;
      best = i;
    }
  }
  return best;
}

/**
 * Every occurrence of `query`, any case, any run of spaces standing for
 * another. When it does not occur as typed, the whole words of `terms` instead:
 * a search result matches words anywhere in the document, inflected or
 * misspelt, and `terms` are the ones the index found in it.
 */
export function findMatches(text: string, query: string, terms: readonly string[] = []): Matches {
  const words = query.trim().split(/\s+/).filter(Boolean).map(escape);
  if (words.length === 0) return { matches: [], more: false, best: 0 };
  const phrase = collect(text, new RegExp(words.join("\\s+"), "giu"));
  if (phrase.matches.length > 0 || terms.length === 0) return { ...phrase, best: 0 };
  const any = terms.toSorted((a, b) => b.length - a.length).map(escape);
  const found = collect(
    text,
    new RegExp(`(?<![\\p{L}\\p{N}])(?:${any.join("|")})(?![\\p{L}\\p{N}])`, "giu"),
  );
  return { ...found, best: bestPassage(text, found.matches) };
}

/** A match with a few words around it, on one line, to be read aloud. */
export function contextOf(text: string, match: TextMatch, radius = 40): string {
  const from = text.lastIndexOf(BLOCK_BREAK, match.start) + 1;
  const next = text.indexOf(BLOCK_BREAK, match.end);
  const to = next === -1 ? text.length : next;
  let before = text.slice(Math.max(from, match.start - radius), match.start);
  let after = text.slice(match.end, Math.min(to, match.end + radius));
  if (match.start - radius > from) before = before.replace(/^\S*\s/, "");
  if (match.end + radius < to) after = after.replace(/\s\S*$/, "");
  return `${before}${text.slice(match.start, match.end)}${after}`.replace(/\s+/g, " ").trim();
}
