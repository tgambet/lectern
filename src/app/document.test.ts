import { describe, expect, it } from "vite-plus/test";
import { MemoryFS } from "../fs/memory-fs.ts";
import { buildFileIndex } from "../tree/file-index.ts";
import { createIgnoreRule } from "../tree/ignore.ts";
import { MAX_DISPLAY_BYTES, formatSize, loadDocument, renderedOf } from "./document.ts";

async function source(files: Record<string, string>) {
  const fs = new MemoryFS("repo", files);
  return { fs, index: await buildFileIndex(fs, { ignore: createIgnoreRule() }), folderId: "f1" };
}

describe("loadDocument", () => {
  it("renders Markdown with highlighted code", async () => {
    const view = await loadDocument(
      await source({ "a.md": "# A\n\n```js\nlet x = 1;\n```\n" }),
      "a.md",
    );
    expect(view.kind).toBe("markdown");
    if (view.kind === "markdown") expect(view.rendered.title).toBe("A");
  });

  it("shows plain text as written, never as markup", async () => {
    const view = await loadDocument(
      await source({ "notes.txt": "\uFEFF# not a heading\r\n  <b>kept</b>\r\n" }),
      "notes.txt",
    );
    expect(view).toMatchObject({ kind: "text", path: "notes.txt" });
    const rendered = renderedOf(view);
    expect(rendered).toMatchObject({ title: null, toc: [] });
    expect(rendered?.tree.children).toEqual([
      {
        type: "element",
        tagName: "div",
        properties: { className: ["lc-plain"] },
        children: [{ type: "text", value: "# not a heading\n  <b>kept</b>\n" }],
      },
    ]);
  });

  it("reads source files as code only when the folder shows all files", async () => {
    const files = { "src/main.ts": "export const a = 1;\n", "logo.png": "" };
    expect(await loadDocument(await source(files), "src/main.ts")).toMatchObject({ kind: "other" });
    const all = { ...(await source(files)), scope: "all" as const };
    const view = await loadDocument(all, "src/main.ts");
    expect(view).toMatchObject({ kind: "code", path: "src/main.ts", language: "typescript" });
    expect(renderedOf(view)).toBeNull();
    expect(await loadDocument(all, "logo.png")).toMatchObject({ kind: "other" });
  });

  it("classifies other paths", async () => {
    const src = await source({
      "a.html": "<p>static</p>",
      "s.html": "<script>1</script>",
      "b.py": "",
      "big.md": "x".repeat(MAX_DISPLAY_BYTES + 1),
      "big.txt": "x".repeat(MAX_DISPLAY_BYTES + 1),
    });
    expect(await loadDocument(src, "a.html")).toEqual({
      kind: "html",
      path: "a.html",
      hasScripts: false,
    });
    expect(await loadDocument(src, "s.html")).toMatchObject({ kind: "html", hasScripts: true });
    expect((await loadDocument(src, "b.py")).kind).toBe("other");
    expect((await loadDocument(src, "nope.md")).kind).toBe("missing");
    expect(await loadDocument(src, "big.md")).toMatchObject({ kind: "too-large" });
    expect(await loadDocument(src, "big.txt")).toMatchObject({ kind: "too-large" });
  });

  it("formats sizes for people", () => {
    expect(formatSize(2048)).toBe("2 KB");
    expect(formatSize(3.2 * 1024 * 1024)).toBe("3.2 MB");
  });
});
