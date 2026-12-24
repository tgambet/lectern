# Changelog

## 1.3.0 (2026-12-24)

- File tree from the keyboard: opening a document keeps the focus in the tree, so the arrows go on from there; Escape goes to the document. Down and Up go through closed folders, opening them; with Ctrl they pass over. The focus no longer jumps back when a document loads late, or gets lost when its row goes away.
- Find in document: opening a search result goes to the passage that matched, marks every occurrence and shows how many there are; Enter, F3 and Shift+F3 go through them, Escape leaves the reader on the current one. A header button opens the same bar for any document, HTML included (scripts off). Ctrl+F stays the browser's. See ADR 0018.
- Table of contents: sub-sections are indented and fold under their section, titles wrap or keep to one line (full title in a tooltip, or on keyboard focus), and its width can be changed like the file tree's. Its options menu holds the same choices.
- Exclude a folder from the search: right-click it in the tree (or Shift+F10). It stays in the tree, dimmed; the tree's options list the excluded folders. The choice is kept with the folder, and the text of excluded documents leaves the index. See ADR 0017.
- Bookmarked documents show it in the file tree.
- Dependencies updated (pnpm 12.30.1, Vite+ 1.11.1, TypeScript 7.1, Shiki 4.8, Preact 11.3, Playwright 1.66); `pnpm audit` is clean, with new overrides for `css-what` and `domutils` (build-time, through `@preact/preset-vite`).

## 1.2.0 (2026-12-02)

- All files, per folder: switch a folder from documents only (still the default) to all files in the tree's options. Source files then appear in the tree and in search, open as highlighted code with line numbers (about a hundred file types; binary and unknown files open as files), and links from documents to them stay in the reader. The choice is kept with the folder. See ADR 0016.
- Dependencies updated (pnpm 12.25.1, Vite+ 1.8.0, Shiki 4.6, Preact 11.2, Playwright 1.65); `pnpm audit` is clean, with overrides for vulnerable build-time transitive dependencies (`glob`, `minimatch`, `cross-spawn`, `ws`, `terser`).

## 1.1.0 (2026-11-28)

- Plain-text documents: `.txt` files are listed in the tree, searchable and shown as written in the reader (monospace, no markup interpreted); notes and bookmarks work on them, and `README.txt` can be a folder's landing page.
- Search works under `vp dev` again: the search worker no longer pulls in a DOM-only dependency.

## 1.0.0 (2026-11-12)

First public release.

- Known folders: switch between the folders you opened, or forget one (its index, bookmarks and notes go with it).
- Live reload with `FileSystemObserver`: edits show up in the tree, the open document and the search index, keeping scroll position and focus; the window-focus re-read stays as a fallback.
- Bookmarks and notes: bookmark a document, annotate Markdown on a selection or on the current section, export both as JSON. Stored in the browser only.
- Reading preferences: file tree width and view, reading column width, zen mode (`Alt+Z`), `Ctrl+K` / `Cmd+K` to search.
- GitHub-style alerts, themed HTML documents (`lectern-doc.css`), more highlighted-code fixes.
- Accessibility pass against WCAG 2.2: focus management, announcements, reflow, keyboard shortcuts with a modifier, resizing without dragging, clearer current row and matches.
- Chrome and Edge 130 or later.

## 0.1.0 (2026-11-02)

First release.

- Open a local folder (read-only, File System Access API) and browse its Markdown and HTML documents in a keyboard-navigable tree; ignore rules and the root `.gitignore` honoured.
- Markdown: GFM (tables, task lists, footnotes, strikethrough, autolinks), frontmatter, heading anchors, table of contents, sanitized raw HTML, syntax highlighting for 40 languages with copy-to-clipboard.
- HTML documents in a sandboxed frame with relative resources served by the service worker; scripts off by default, opt-in per document in an opaque origin with in-memory storage.
- Links between documents, relative images and SVG, folder README/index landing pages, broken-link indication.
- Full-text search in a worker: incremental, persisted in IndexedDB, progressive results, highlighted snippets, `/` to focus.
- Resume the last folder in at most one click, with the last document and scroll position.
- Installable PWA, fully offline; light, dark and system themes; update prompt.
- Strict CSP with `connect-src 'none'` and Trusted Types; no network request after install.
- Built-in demo folder; unsupported-browser screen.
