The table of contents lists a document's second- and third-level headings beside the reading column, and marks the section being read.

The consumer provides the headings (text and id) and which one is current. Use `<nav class="lc-toc" aria-label="On this page">` with a `lc-toc__head` (an `lc-label` title "On this page" and a `more` button opening an `lc-menu`), then `lc-toc__list`: one `lc-toc__row` per section holding an `lc-toc__link`, and the sub-sections in a nested `lc-toc__sub`.

- The current section uses `aria-current="true"`: `accent`, weight 500. Others are `ink-muted`.
- A section with sub-sections has a chevron button (`lc-toc__fold`, `aria-expanded`). Folded, it is marked as current while one of its sub-sections is read. Sections without any keep an empty `lc-toc__fold`, so that titles line up.
- Sub-sections are indented past the chevron, along a `rule` hairline.
- Titles wrap. With `data-nowrap` they keep to one line, cut with an ellipsis, the full title in a tooltip; the title that has the keyboard focus shows in full.
- An `lc-splitter lc-splitter--left` on the left edge resizes it, as for the file tree; the width overrides `--toc` and is kept per device. The menu has Wrap titles, Expand all, Collapse all, Narrower and Wider.
- Show it only when a document has two headings or more, and only when there is room beside the column (`toc` wide).
- Links jump to the heading; they never animate unless motion is allowed.
