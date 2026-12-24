The find bar looks for text in the open document. It sits at the top right of the reading column, on `paper-raised` with `shadow-popover`, and stays there while the document scrolls; above an HTML document it takes a line of its own.

`<div class="lc-find" role="search">` holds `lc-find__field` (search icon, text field, `lc-find__count`), then three ghost icon buttons: previous (`lc-find__up`), next (`lc-find__down`) and close.

- The count reads "2 of 5", "No match", or "1 of 1000+" past the limit. It is announced with the words around the match, since the marks themselves are not exposed to assistive technology.
- Matches use `highlight` behind `ink`, underlined. The current one uses `accent` behind `on-accent`.
- Enter and Shift+Enter in the field, F3 and Shift+F3 anywhere, go through the matches. Escape closes the bar and leaves the reader on the current match, selected.
- Previous and next are disabled when there is nothing to go to.
