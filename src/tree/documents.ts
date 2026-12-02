import { basename, dirname, extname } from "../fs/path.ts";
import type { FileIndex } from "./file-index.ts";
import { sourceLanguage } from "./sources.ts";

/** `code`: a source file, shown only when the folder shows all files (ADR 0016). */
export type DocumentKind = "markdown" | "html" | "text" | "code";

/**
 * What a folder shows and indexes: its documents (the default), or every file,
 * with source files read as highlighted code (ADR 0016).
 */
export type FolderScope = "documents" | "all";

export function parseFolderScope(value: unknown): FolderScope {
  return value === "all" ? "all" : "documents";
}

const kinds: Record<string, DocumentKind> = {
  ".md": "markdown",
  ".markdown": "markdown",
  ".mdown": "markdown",
  ".html": "html",
  ".htm": "html",
  ".txt": "text",
};

/** How Lectern reads `path` in a folder of this scope; null: not read, it opens as a file. */
export function documentKind(path: string, scope: FolderScope = "documents"): DocumentKind | null {
  const kind = kinds[extname(path)];
  if (kind) return kind;
  return scope === "all" && sourceLanguage(path) !== null ? "code" : null;
}

const landingNames = [
  "readme.md",
  "readme.markdown",
  "readme.txt",
  "index.md",
  "index.html",
  "index.htm",
];

/** The document shown for a folder: its README, else its index. */
export function landingFor(index: FileIndex, dir: string): string | null {
  const byName = new Map<string, string>();
  for (const file of index.files) {
    if (dirname(file) === dir) byName.set(basename(file).toLowerCase(), file);
  }
  for (const name of landingNames) {
    const file = byName.get(name);
    if (file) return file;
  }
  return null;
}

/** Markdown, HTML and text documents, whatever the folder's scope. */
export function countDocuments(index: FileIndex): number {
  let count = 0;
  for (const file of index.files) if (documentKind(file)) count++;
  return count;
}
