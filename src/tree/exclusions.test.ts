import { describe, expect, it } from "vite-plus/test";
import { excludedBy, excludeFolder, includeFolder } from "./exclusions.ts";

describe("search exclusions", () => {
  it("covers the folder and everything below it, not its namesakes", () => {
    const excluded = ["docs/old"];
    expect(excludedBy("docs/old", excluded)).toBe("docs/old");
    expect(excludedBy("docs/old/a/b.md", excluded)).toBe("docs/old");
    expect(excludedBy("docs/older/b.md", excluded)).toBeNull();
    expect(excludedBy("docs", excluded)).toBeNull();
  });

  it("replaces sub-folders when their parent is excluded", () => {
    expect(excludeFolder(["docs/old", "a"], "docs")).toEqual(["a", "docs"]);
    expect(excludeFolder(["docs"], "docs/old")).toEqual(["docs"]);
  });

  it("includes a folder again", () => {
    expect(includeFolder(["a", "docs"], "docs")).toEqual(["a"]);
    expect(includeFolder(["a"], "docs")).toEqual(["a"]);
  });
});
