# 0015. Plain-text documents

Status: accepted

## Context

Documentation folders often hold `.txt` files (`README.txt`, notes, changelogs). Lectern listed only Markdown and HTML, so these were hidden from the tree and search, and opening one showed "Not a document".

## Decision

`.txt` is a third document kind, `text`, shown in the reading column, not in the HTML frame.

- The file is never interpreted: its text goes into a single `div.lc-plain` as one text node, so neither Markdown nor HTML in it can render. No sanitizing is needed because nothing is parsed.
- `lc-plain` is monospace with `white-space: pre-wrap`: alignment and line breaks survive, long lines wrap to the column instead of scrolling.
- A `div`, not a `pre`, because notes are not anchored inside `pre` (code blocks).
- No title or outline: the file name is the title in the header, bookmarks and search.
- `README.txt` is a folder's landing document after `README.md` and `README.markdown`.
- Same 2 MB display limit as Markdown.

Other text formats (`.rst`, `.adoc`, `.log`) stay out: each would want its own rendering or is not documentation.
