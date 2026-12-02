# 0016. Showing all files

Status: accepted

## Context

Lectern lists documents only: the point is reading docs without the code around them (roadmap, "a tree option to show every file"). Documentation often refers to the code next to it, though, and opening `src/config.ts` from a guide gave "Not a document" and a raw file in a new tab.

## Decision

Each folder has a scope: `documents` (the default, unchanged) or `all`. It is chosen in the tree's options menu ("Show: Documents / All files") and kept on the folder's record (`FolderRecord.scope`, optional, so no schema upgrade); the demo keeps it for the visit.

With `all`:

- The tree lists every file of the file index, folders without documents included. The ignore rules do not change: tooling folders, hidden entries and the root `.gitignore` still apply, so `node_modules`, build output and `.git` stay out.
- Source files are a fourth document kind, `code`. A file is source when its extension or name is in `src/tree/sources.ts` (about a hundred entries: the 40 highlighted languages, plus text formats without a grammar such as `.csv`, `.rst`, `LICENSE`). Anything else, binary or unknown, opens as a file, as before. The list is explicit rather than sniffed: content is never sniffed (`src/fs/mime.ts`), and a wrong guess on a binary file would show noise.
- A source file renders as one `lc-code lc-code--source` block: the language label, Copy, and one `span.line` per line numbered by a CSS counter (generated content with empty alternative text, so neither read aloud nor copied). Shiki highlights it on the main thread like fenced code; files over 512 K characters, or without a grammar, render as plain lines. The file only ever becomes text nodes.
- Search indexes source files as plain text (title: the file name). The reader decides what to sync, so switching back to `documents` drops them from the index; the index format does not change.
- Links from Markdown and HTML documents to source files open in the reader instead of a new tab.
- Bookmarks work on source files; notes do not (they are not anchored inside code blocks). The page gets a visually hidden `h1` with the file name, like HTML documents.

The landing document of a folder, the document count shown on the resume card and in the folder list, and the 2 MB display limit are unchanged.

## Consequences

- Large repositories show many more rows and index many more files. The tree and the worker already handle a 5,000-file folder (`tests/e2e/large.spec.ts`); a very large monorepo in `all` mode will take longer to index the first time.
- Images, PDFs and other binary files are listed but not previewed; a preview is possible later as its own kind.
- Hidden files (`.github/`, `.env.example`) stay hidden in both modes. Showing them would be a separate option.
