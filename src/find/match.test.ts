import { describe, expect, it } from "vite-plus/test";
import { BLOCK_BREAK, MAX_MATCHES, contextOf, findMatches } from "./match.ts";

const found = (text: string, query: string, terms?: string[]) =>
  findMatches(text, query, terms).matches.map((m) => text.slice(m.start, m.end));

describe("findMatches", () => {
  it("finds every occurrence, any case, any spacing, inside words too", () => {
    expect(found("Offline\n cache, offline  CACHES", "offline cache")).toEqual([
      "Offline\n cache",
      "offline  CACHE",
    ]);
    expect(found("a.b axb", "a.b")).toEqual(["a.b"]);
    expect(found("anything", "  ")).toEqual([]);
  });

  it("does not match across blocks", () => {
    expect(found(`offline${BLOCK_BREAK}cache`, "offline cache")).toEqual([]);
  });

  it("falls back to the index's words, whole, only when the query does not occur", () => {
    const text = "The installer installs; install it.";
    expect(found(text, "installs", ["install"])).toEqual(["installs"]);
    expect(found(text, "instal it now", ["install", "it"])).toEqual(["install", "it"]);
    expect(found(text, "instal it now")).toEqual([]);
  });

  it("starts at the passage holding the most words, not at the first word", () => {
    const text = `the ${"filler ".repeat(80)}see the installer`;
    const { matches, best } = findMatches(text, "installer the", ["the", "installer"]);
    expect(matches).toHaveLength(3);
    expect(best).toBe(1);
  });

  it("stops at the limit and says so", () => {
    const { matches, more } = findMatches("a".repeat(MAX_MATCHES + 1), "a");
    expect(matches).toHaveLength(MAX_MATCHES);
    expect(more).toBe(true);
  });
});

describe("contextOf", () => {
  it("keeps to the block and to whole words", () => {
    const text = `Title${BLOCK_BREAK}Run the installer now.${BLOCK_BREAK}Next`;
    const start = text.indexOf("installer");
    expect(contextOf(text, { start, end: start + 9 })).toBe("Run the installer now.");
    expect(contextOf(text, { start, end: start + 9 }, 5)).toBe("the installer now.");
  });
});
