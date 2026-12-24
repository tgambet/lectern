import type { TocEntry } from "./plugins/toc.ts";

/** A section of the table of contents with its sub-sections. */
export interface TocGroup {
  entry: TocEntry;
  children: TocEntry[];
}

/** Third-level headings go under the second-level one before them; those without one stand alone. */
export function groupToc(entries: readonly TocEntry[]): TocGroup[] {
  const groups: TocGroup[] = [];
  for (const entry of entries) {
    const last = groups.at(-1);
    if (entry.depth === 3 && last?.entry.depth === 2) last.children.push(entry);
    else groups.push({ entry, children: [] });
  }
  return groups;
}
