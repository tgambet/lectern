import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { treeView } from "../../app/preferences.ts";
import { markMatches, type SnippetPart } from "../../search/snippet.ts";
import type { FolderScope } from "../../tree/documents.ts";
import {
  ancestorsOf,
  compactTree,
  directoryPaths,
  filterTree,
  flatRows,
  stepThrough,
  visibleRows,
  type TreeNode,
  type TreeRow,
  type TreeView,
} from "../../tree/tree.ts";
import { excludedBy } from "../../tree/exclusions.ts";
import { FolderRowMenu, type FolderRow } from "./FolderRowMenu.tsx";
import { Icon } from "./Icon.tsx";
import { useSettled } from "../use-settled.ts";
import {
  ResizeHandle,
  canNarrowTree,
  canWidenTree,
  narrowTree,
  widenTree,
} from "./ResizeHandle.tsx";
import { Menu, MenuChoice } from "./Menu.tsx";

interface Props {
  root: TreeNode;
  title: string;
  /** Path of the open document, marked `aria-current`. */
  current: string | null;
  hrefFor: (path: string) => string;
  /** Documents only, or every file of the folder. */
  scope: FolderScope;
  onScopeChange: (scope: FolderScope) => void;
  /** Paths of the bookmarked documents. */
  bookmarked: ReadonlySet<string>;
  /** Folders left out of the search. */
  excluded: readonly string[];
  onExclude: (path: string) => void;
  onInclude: (path: string) => void;
  /** Escape: the reader leaves the tree for the document. */
  onLeave: () => void;
}

const scopes: Array<[FolderScope, string]> = [
  ["documents", "Documents"],
  ["all", "All files"],
];

const views: Array<[TreeView, string]> = [
  ["tree", "Tree"],
  ["compact", "Compact folders"],
  ["flat", "Flat list"],
];

/** The tree's options: which files, how they are shown, and expand or collapse every folder. */
function TreeMenu(props: {
  canFold: boolean;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  scope: FolderScope;
  onScopeChange: (scope: FolderScope) => void;
  excluded: readonly string[];
  onInclude: (path: string) => void;
}) {
  return (
    <Menu id="tree-menu" label="Tree options" icon="more" class="lc-tree__menu">
      {(pick) => (
        <>
          <p class="lc-label lc-menu__label" id="tree-scope-label">
            Show
          </p>
          <div role="group" aria-labelledby="tree-scope-label">
            {scopes.map(([scope, label]) => (
              <MenuChoice
                key={scope}
                checked={props.scope === scope}
                onClick={pick(() => props.onScopeChange(scope))}
              >
                {label}
              </MenuChoice>
            ))}
          </div>
          <hr class="lc-menu__sep" />
          <p class="lc-label lc-menu__label" id="tree-view-label">
            View
          </p>
          <div role="group" aria-labelledby="tree-view-label">
            {views.map(([view, label]) => (
              <MenuChoice
                key={view}
                checked={treeView.value === view}
                onClick={pick(() => (treeView.value = view))}
              >
                {label}
              </MenuChoice>
            ))}
          </div>
          <hr class="lc-menu__sep" />
          <p class="lc-label lc-menu__label" id="tree-excluded-label">
            Excluded from search
          </p>
          {props.excluded.length === 0 ? (
            <p class="lc-menu__hint">None. Right-click a folder, or press Shift+F10 on it.</p>
          ) : (
            <div role="group" aria-labelledby="tree-excluded-label">
              {props.excluded.map((path) => (
                <button
                  key={path}
                  type="button"
                  class="lc-btn"
                  aria-label={`Include ${path} in search`}
                  title={`Include ${path} in search`}
                  onClick={pick(() => props.onInclude(path))}
                >
                  <Icon name="close" />
                  <span class="lc-menu__path">{path}</span>
                </button>
              ))}
            </div>
          )}
          <hr class="lc-menu__sep" />
          <button
            type="button"
            class="lc-btn"
            disabled={!props.canFold}
            onClick={pick(props.onExpandAll)}
          >
            Expand all
          </button>
          <button
            type="button"
            class="lc-btn"
            disabled={!props.canFold}
            onClick={pick(props.onCollapseAll)}
          >
            Collapse all
          </button>
          {/* Like the splitter, only where the tree sits beside the document. */}
          <div class="app-tree-width">
            <hr class="lc-menu__sep" />
            <button
              type="button"
              class="lc-btn"
              disabled={!canNarrowTree()}
              onClick={pick(narrowTree)}
            >
              Narrower
            </button>
            <button
              type="button"
              class="lc-btn"
              disabled={!canWidenTree()}
              onClick={pick(widenTree)}
            >
              Wider
            </button>
          </div>
        </>
      )}
    </Menu>
  );
}

function Parts({ parts }: { parts: SnippetPart[] }) {
  return <>{parts.map((part, i) => (part.match ? <mark key={i}>{part.text}</mark> : part.text))}</>;
}

/** Splits highlighted parts at character `at`, for a path's folder and name. */
function splitParts(parts: SnippetPart[], at: number): [SnippetPart[], SnippetPart[]] {
  const before: SnippetPart[] = [];
  const after: SnippetPart[] = [];
  let offset = 0;
  for (const part of parts) {
    const cut = Math.min(Math.max(at - offset, 0), part.text.length);
    if (cut > 0) before.push({ ...part, text: part.text.slice(0, cut) });
    if (cut < part.text.length) after.push({ ...part, text: part.text.slice(cut) });
    offset += part.text.length;
  }
  return [before, after];
}

function Label({ name, flat, query }: { name: string; flat: boolean; query: string }) {
  const parts = markMatches(name, query ? [query] : []);
  if (!flat) {
    return (
      <span class="lc-tree__label">
        <Parts parts={parts} />
      </span>
    );
  }
  const [dir, base] = splitParts(parts, name.lastIndexOf("/") + 1);
  return (
    <span class="lc-tree__label lc-tree__label--path">
      {dir.length > 0 && (
        <span class="lc-tree__dir">
          <Parts parts={dir} />
        </span>
      )}
      <span class="lc-tree__base">
        <Parts parts={base} />
      </span>
    </span>
  );
}

/** What a row shows beyond its name, at its end; the row's `aria-label` says it in words. */
function RowState({ state }: { state: "bookmarked" | "not searched" }) {
  const marked = state === "bookmarked";
  return (
    <span class="lc-tree__state" title={marked ? "Bookmarked" : "Excluded from search"}>
      <Icon name={marked ? "bookmarked" : "unsearched"} />
    </span>
  );
}

/**
 * `lc-tree` as a WAI-ARIA tree: one tab stop, arrows to move, Right/Left to
 * open and close folders, Home/End, type-ahead. Down and Up walk through
 * closed folders, opening them; with Ctrl they pass over. Opening a file keeps
 * the focus here; Escape goes to the document. Files are real links. A filter
 * field above narrows it to matching paths; a menu switches between
 * documents and all files, and between nested, compact and flat views.
 */
export function FileTree(props: Props) {
  const { root, title, current, hrefFor, scope, onScopeChange, bookmarked, excluded, onLeave } =
    props;
  const view = treeView.value;
  const [query, setQuery] = useState("");
  const filter = query.trim();
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(current ? ancestorsOf(current) : []),
  );
  const [focused, setFocused] = useState<string | null>(current);
  const items = useRef(new Map<string, HTMLAnchorElement>());
  const list = useRef<HTMLUListElement>(null);
  const [menuRow, setMenuRow] = useState<FolderRow | null>(null);

  // Reveal the open document when it changes.
  useEffect(() => {
    if (!current) return;
    setExpanded((prev) => {
      const missing = ancestorsOf(current).filter((p) => !prev.has(p));
      return missing.length ? new Set([...prev, ...missing]) : prev;
    });
    // Someone walking the tree keeps their row, even if the document they opened loads late.
    if (list.current?.contains(document.activeElement)) return;
    setFocused(current);
    items.current.get(current)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  const shown = useMemo(() => {
    const filtered = filterTree(root, filter);
    return view === "compact" ? compactTree(filtered) : filtered;
  }, [root, filter, view]);
  // While filtering, every folder on the way to a match is open.
  const rows = useMemo(() => {
    if (view === "flat") return flatRows(shown);
    return visibleRows(shown, filter ? new Set(directoryPaths(shown)) : expanded);
  }, [shown, view, filter, expanded]);
  const siblings = useMemo(() => {
    const byParent = new Map<string, TreeRow[]>();
    for (const row of rows) byParent.set(row.parent, [...(byParent.get(row.parent) ?? []), row]);
    return byParent;
  }, [rows]);

  const tabStop = rows.some((r) => r.node.path === focused)
    ? focused
    : (rows[0]?.node.path ?? null);

  // Keyboard moves the tab stop; DOM focus follows while it is inside the tree.
  // Read before the rows change: a focused row that goes away takes the focus with it.
  const held = !!list.current?.contains(document.activeElement);
  useLayoutEffect(() => {
    const el = tabStop ? items.current.get(tabStop) : undefined;
    if (held && el && document.activeElement !== el) el.focus();
  }, [tabStop, rows]);

  // Opening also opens the folders above, so a compact row stays open in the nested view.
  const openFolders = (paths: string[]) =>
    setExpanded((prev) => new Set([...prev, ...paths.flatMap((p) => [...ancestorsOf(p), p])]));
  const toggle = (path: string) => {
    if (!expanded.has(path)) return openFolders([path]);
    setExpanded((prev) => new Set([...prev].filter((p) => p !== path)));
  };

  const move = (path: string | undefined) => {
    if (path !== undefined) setFocused(path);
  };

  const step = (index: number, direction: 1 | -1, over: boolean) => {
    // Filtered, every folder is open already; Ctrl passes over the closed ones.
    if (over || filter) return move(rows[index + direction]?.node.path);
    const next = stepThrough(rows, index, direction, expanded);
    if (!next) return;
    if (next.open.length > 0) openFolders(next.open);
    setFocused(next.focus);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const index = rows.findIndex((r) => r.node.path === tabStop);
    const row = rows[index];
    if (!row) return;
    const { node } = row;
    const isOpen = node.kind === "directory" && (!!filter || expanded.has(node.path));
    switch (event.key) {
      case "ArrowDown":
        step(index, 1, event.ctrlKey || event.metaKey);
        break;
      case "ArrowUp":
        step(index, -1, event.ctrlKey || event.metaKey);
        break;
      case "Escape":
        onLeave();
        break;
      case "Home":
        move(rows[0]?.node.path);
        break;
      case "End":
        move(rows.at(-1)?.node.path);
        break;
      case "ArrowRight":
        // On a file, nothing: the list must not scroll sideways instead.
        if (isOpen) move(rows[index + 1]?.node.path);
        else if (node.kind === "directory") toggle(node.path);
        break;
      case "ArrowLeft":
        if (isOpen && !filter) toggle(node.path);
        else if (row.parent !== "") move(row.parent);
        break;
      case "Enter":
      case " ":
        if (node.kind === "directory") {
          if (!filter) toggle(node.path);
        } else if (event.key === " ") items.current.get(node.path)?.click();
        else return; // Enter on a link follows it natively
        break;
      default: {
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
        const key = event.key.toLowerCase();
        const order = [...rows.slice(index + 1), ...rows.slice(0, index + 1)];
        move(order.find((r) => r.node.name.toLowerCase().startsWith(key))?.node.path);
      }
    }
    event.preventDefault();
  };

  // Right click, the Menu key and Shift+F10 all arrive here. Files keep the browser's link menu.
  const onContextMenu = (event: MouseEvent, node: TreeNode) => {
    if (node.kind !== "directory") return;
    event.preventDefault();
    const el = event.currentTarget as HTMLElement;
    el.focus();
    const box = el.getBoundingClientRect();
    const frame = el.closest(".lc-tree")!.getBoundingClientRect();
    setMenuRow({
      path: node.path,
      name: node.name,
      top: box.top - frame.top,
      bottom: box.bottom - frame.top,
    });
  };

  const firstFile = rows.find((r) => r.node.kind === "file")?.node.path;
  const matches = rows.filter((r) => r.node.kind === "file").length;
  const announced = useSettled(
    !filter
      ? ""
      : matches === 0
        ? `No document name matches “${filter}”.`
        : `${matches} ${matches === 1 ? "document" : "documents"} found.`,
    300,
  );
  const onFilterKey = (event: KeyboardEvent) => {
    const first = rows[0]?.node.path;
    if (event.key === "ArrowDown" && first) {
      setFocused(first);
      items.current.get(first)?.focus();
    } else if (event.key === "Enter" && firstFile) {
      items.current.get(firstFile)?.click();
    } else if (event.key === "Escape" && query) {
      setQuery("");
    } else {
      return;
    }
    event.preventDefault();
  };

  return (
    <nav class="lc-tree" aria-label="Documentation">
      <div class="lc-tree__head">
        <p class="lc-tree__title" id="tree-title">
          {title}
        </p>
        <TreeMenu
          canFold={view !== "flat" && !filter}
          onExpandAll={() => setExpanded(new Set(directoryPaths(root)))}
          onCollapseAll={() => setExpanded(new Set())}
          scope={scope}
          onScopeChange={onScopeChange}
          excluded={excluded}
          onInclude={props.onInclude}
        />
      </div>
      <div class="lc-tree__filter">
        <Icon name="search" />
        <input
          type="search"
          spellcheck={false}
          placeholder="Filter by name"
          aria-label="Filter by name"
          aria-controls="tree-list"
          value={query}
          onInput={(e) => setQuery(e.currentTarget.value)}
          onKeyDown={onFilterKey}
        />
      </div>
      <p class="lc-sr-only" role="status">
        {announced}
      </p>
      <p class="lc-sr-only" id="tree-keys">
        Escape goes to the document. Control with Up or Down passes over closed folders. Shift+F10
        on a folder offers to exclude it from the search.
      </p>
      {rows.length === 0 ? (
        <p class="lc-tree__empty">No document name matches “{filter}”.</p>
      ) : (
        <ul
          ref={list}
          id="tree-list"
          class="lc-tree__list"
          role="tree"
          aria-labelledby="tree-title"
          aria-describedby="tree-keys"
          onKeyDown={onKeyDown}
        >
          {rows.map(({ node, depth, parent }) => {
            const group = siblings.get(parent) ?? [];
            const isDir = node.kind === "directory";
            const isOpen = isDir && (!!filter || expanded.has(node.path));
            const outside = excludedBy(node.path, excluded);
            const state = bookmarked.has(node.path)
              ? "bookmarked"
              : outside === node.path
                ? "not searched"
                : null;
            return (
              <li key={node.path} role="none">
                <a
                  ref={(el) => {
                    if (el) items.current.set(node.path, el);
                    else items.current.delete(node.path);
                  }}
                  role="treeitem"
                  class="lc-tree__item"
                  style={{ "--depth": depth }}
                  href={isDir ? undefined : hrefFor(node.path)}
                  title={view === "flat" || view === "compact" ? node.name : undefined}
                  // Folder and name are separate boxes: name the row by its path, without a gap.
                  aria-label={
                    state ? `${node.name}, ${state}` : view === "flat" ? node.name : undefined
                  }
                  data-unsearched={outside !== null ? "" : undefined}
                  tabIndex={node.path === tabStop ? 0 : -1}
                  onContextMenu={(event) => onContextMenu(event, node)}
                  aria-level={depth + 1}
                  aria-setsize={group.length}
                  aria-posinset={group.findIndex((r) => r.node.path === node.path) + 1}
                  aria-expanded={isDir ? isOpen : undefined}
                  aria-current={node.path === current ? "page" : undefined}
                  // Assistive technology and the pointer focus rows without the arrows.
                  onFocus={() => setFocused(node.path)}
                  onClick={() => {
                    setFocused(node.path);
                    if (isDir && !filter) toggle(node.path);
                  }}
                >
                  {isDir ? (
                    <Icon
                      name="chevron"
                      class="lc-tree__chev"
                      data-open={isOpen ? "" : undefined}
                    />
                  ) : (
                    view !== "flat" && <span class="app-tree-spacer" />
                  )}
                  <Icon name={isDir ? "folder" : "document"} />
                  <Label name={node.name} flat={view === "flat"} query={filter} />
                  {state && <RowState state={state} />}
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {menuRow && (
        <FolderRowMenu
          key={menuRow.path}
          row={menuRow}
          excludedBy={excludedBy(menuRow.path, excluded)}
          onExclude={props.onExclude}
          onInclude={props.onInclude}
          onClose={(refocus) => {
            setMenuRow(null);
            if (refocus) items.current.get(menuRow.path)?.focus();
          }}
        />
      )}
      <p class="lc-label app-reader__foot">Read-only · works offline</p>
      <ResizeHandle />
    </nav>
  );
}
