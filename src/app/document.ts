/** Loads what the reading column shows for a path. No DOM: testable with MemoryFS. */
import type { Root } from "hast";
import { isFsError } from "../fs/errors.ts";
import type { VirtualFS } from "../fs/virtual-fs.ts";
import { hasScripts } from "../html/rewrite.ts";
import type { LinkContext, RenderedMarkdown } from "../markdown/pipeline.ts";
import { documentKind, type FolderScope } from "../tree/documents.ts";
import { sourceLanguage } from "../tree/sources.ts";
import { lookup, type FileIndex } from "../tree/file-index.ts";
import { readUrl } from "./routes.ts";

/** Larger files are not displayed (they would freeze the page and rarely are prose). */
export const MAX_DISPLAY_BYTES = 2 * 1024 * 1024;

export type DocumentView =
  | { kind: "markdown"; path: string; rendered: RenderedMarkdown }
  /** A plain-text file, shown as is in the reading column. */
  | { kind: "text"; path: string; rendered: RenderedMarkdown }
  | { kind: "html"; path: string; hasScripts: boolean }
  /** A source file, when the folder shows all files: one highlighted, numbered block. */
  | { kind: "code"; path: string; language: string; tree: Root }
  | { kind: "other"; path: string }
  | { kind: "missing"; path: string }
  /** A folder without README or index (`path` is the folder, `""` for the root). */
  | { kind: "no-landing"; path: string }
  | { kind: "too-large"; path: string; size: number }
  | { kind: "error"; path: string; message: string };

export interface DocumentSource {
  fs: VirtualFS;
  index: FileIndex;
  folderId: string;
  /** Documents only (the default), or all files with sources read as code. */
  scope?: FolderScope;
}

let controlled: Promise<void> | null = null;

/**
 * Resolves once the service worker controls the page (at most 3 s), so the
 * first document's images and files resolve through `/~/`.
 */
export function whenControlled(): Promise<void> {
  controlled ??= new Promise((resolve) => {
    const sw = typeof navigator === "undefined" ? undefined : navigator.serviceWorker;
    if (!sw || sw.controller) return resolve();
    sw.addEventListener("controllerchange", () => resolve(), { once: true });
    setTimeout(resolve, 3000);
  });
  return controlled;
}

export async function loadDocument(source: DocumentSource, path: string): Promise<DocumentView> {
  if (lookup(source.index, path) !== "file") return { kind: "missing", path };
  const kind = documentKind(path, source.scope);
  if (kind === null) return { kind: "other", path };
  try {
    const { size } = await source.fs.stat(path);
    if (kind === "html") {
      // The frame loads the document itself; it is read here only to tell whether it has scripts.
      const scripts = size <= MAX_DISPLAY_BYTES && hasScripts(await source.fs.readText(path));
      return { kind: "html", path, hasScripts: scripts };
    }
    if (size > MAX_DISPLAY_BYTES) return { kind: "too-large", path, size };
    const text = await source.fs.readText(path);
    if (kind === "text") return { kind: "text", path, rendered: renderPlainText(text) };
    if (kind === "code") {
      const language = sourceLanguage(path) ?? "text";
      const { renderSource } = await import("../highlight/highlight.ts");
      return { kind: "code", path, language, tree: await renderSource(text, language) };
    }
    const ctx: LinkContext = {
      docPath: path,
      folderName: source.fs.name,
      rootId: source.folderId,
      lookup: (p) => lookup(source.index, p),
      scope: source.scope,
      readUrl,
    };
    // The pipeline and the highlighter are lazy chunks: the shell stays small.
    const { renderMarkdown } = await import("../markdown/pipeline.ts");
    const rendered = await renderMarkdown(text, ctx);
    const { hasCodeBlocks, highlightCodeBlocks } = await import("../highlight/highlight.ts");
    if (hasCodeBlocks(rendered.tree)) await highlightCodeBlocks(rendered.tree);
    return { kind: "markdown", path, rendered };
  } catch (error) {
    if (isFsError(error, "not-found")) return { kind: "missing", path };
    return { kind: "error", path, message: error instanceof Error ? error.message : String(error) };
  }
}

/** What the reading column renders for Markdown and plain text, null otherwise. */
export function renderedOf(view: DocumentView | null): RenderedMarkdown | null {
  return view?.kind === "markdown" || view?.kind === "text" ? view.rendered : null;
}

/**
 * Plain text keeps its line breaks and spacing; nothing in it is interpreted.
 * A `div`, not a `pre`: notes can be anchored in it.
 */
export function renderPlainText(text: string): RenderedMarkdown {
  const tree: Root = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "div",
        properties: { className: ["lc-plain"] },
        children: [{ type: "text", value: text.replace(/\r\n?/g, "\n").replace(/^\uFEFF/, "") }],
      },
    ],
  };
  return { tree, toc: [], title: null, frontmatter: null };
}

export function formatSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
