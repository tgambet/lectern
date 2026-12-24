import { describe, expect, it } from "vite-plus/test";
import type { TocEntry } from "./plugins/toc.ts";
import { groupToc } from "./toc-groups.ts";

const entry = (depth: 2 | 3, id: string): TocEntry => ({ depth, id, text: id });

describe("groupToc", () => {
  it("puts sub-sections under their section, and keeps orphans at the top level", () => {
    const groups = groupToc([
      entry(3, "orphan"),
      entry(2, "a"),
      entry(3, "a1"),
      entry(3, "a2"),
      entry(2, "b"),
    ]);
    expect(groups.map((g) => [g.entry.id, g.children.map((c) => c.id)])).toEqual([
      ["orphan", []],
      ["a", ["a1", "a2"]],
      ["b", []],
    ]);
  });
});
