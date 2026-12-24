# 0018. Find in document, painted with the CSS Custom Highlight API

- Status: accepted
- Date: 2026-12-24

## Context

Opening a search result led to the top of the document. Readers had to press Ctrl+F, type their query again and step through it.

## Decision

- **Opening a result starts a search inside the document**: matches are marked, the page goes to the one that matters, and a bar says "2 of 5" with previous, next and close. A header button opens the same bar empty.
- **Ctrl+F stays the browser's.** Taking it over would remove a tool people know and that also covers the rest of the page. F3 and Shift+F3 are taken only while the bar is open.
- **What is matched** (`src/find/match.ts`): the query as typed, any case, any spacing, within one block. The index is looser (every word anywhere, prefixes, typos), so when the query does not occur as typed, the document's own words that the index matched are used, whole, and the reader starts at the passage that holds the most of them. When none is on the page (a match in the path or the frontmatter title), the bar does not open.
- **Custom highlights rather than `<mark>`.** Notes are real elements (ADR 0014) because they are content that must be reachable. Matches are transient, up to a thousand, span inline elements, and appear in highlighted code and in HTML documents, where wrapping text would fight Preact's rendering or change the document's layout. Highlights leave the DOM alone and work the same in the page and in a frame.
- **What highlights do not give assistive technology, the bar does**: each move is announced with its position and the words around it, the focus goes to the block that holds the match (the caret, in a frame), so Tab and a screen reader continue from there, and closing selects it.
- **HTML documents** work with scripts off: the frame is same-origin, and Lectern reads its text and adds one constructed style sheet for the two highlight colors. With scripts on the frame is opaque, and the bar says so.

## Consequences

- The text is read from the page again when the document is re-rendered (a note, a live reload), keeping the current match.
- At most 1,000 matches are marked.
- The bar covers the top right corner of the column; `scroll-padding-top` keeps headings and focused elements below it.
