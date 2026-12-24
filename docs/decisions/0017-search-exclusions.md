# 0017. Folders excluded from the search

- Status: accepted
- Date: 2026-12-24

## Context

Some folders drown the search: archives, generated references, translations. The ignore rules (ADR 0009, 0016) remove a folder from everything, tree included, and come from the project, not from the reader. Lectern cannot write a configuration file either: it is read-only.

## Decision

- **A list of folder paths on the folder's record** (`FolderRecord.searchExcluded`, optional, so no schema upgrade), next to its scope. The demo keeps it for the visit. A path stands for everything below it; excluding a parent replaces its sub-folders in the list. There is no "include this sub-folder of an excluded folder": the menu then offers to include the excluded one.
- **Search only.** The folder stays in the tree, in the tree's name filter, and its documents open and take links as before. It is dimmed and carries an icon, so a missing result can be explained.
- **The reader filters what it syncs**, as it does for the scope. The worker already drops what is no longer in the list, extracted text included, so an excluded folder leaves nothing in the index; including it again re-reads it.
- **On the folder's row**: a menu opened by the `contextmenu` event, which a right click, the Menu key, Shift+F10 and a long press all fire. Only folders take it over; files keep the browser's link menu. A button inside each row was set aside: interactive content is not allowed inside a `treeitem`.
- **In the tree's options**: the list of excluded folders, each with its way back. This also covers folders that were renamed or deleted since, and says how to exclude one when the list is empty.
- **In the results**: a line says how many folders are excluded.

## Consequences

- Renaming an excluded folder on disk makes it searched again, and leaves its old path in the list until it is removed there.
- Individual files cannot be excluded.
