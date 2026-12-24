import { useLayoutEffect, useRef } from "preact/hooks";
import { useDismiss } from "./use-dismiss.ts";

/** The folder row a menu was opened on, and where the row sits in the tree's frame. */
export interface FolderRow {
  path: string;
  name: string;
  top: number;
  bottom: number;
}

/** Closest the menu may come to the frame's lower edge before it opens above its row. */
const ROOM = 64;

/**
 * A folder's own menu, opened by a right click, the Menu key or Shift+F10 on
 * its row. For now it holds one choice: whether the folder is searched.
 */
export function FolderRowMenu(props: {
  row: FolderRow;
  /** The excluded folder this one is, or is in; null when it is searched. */
  excludedBy: string | null;
  onExclude: (path: string) => void;
  onInclude: (path: string) => void;
  /** Closes the menu; `refocus` returns the focus to the row. */
  onClose: (refocus: boolean) => void;
}) {
  const { row, excludedBy, onClose } = props;
  const root = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const frame = root.current!.offsetParent!;
    const above = row.bottom + ROOM > frame.clientHeight;
    root.current!.style.setProperty("top", above ? "auto" : `${row.bottom}px`);
    root.current!.style.setProperty("bottom", above ? `${frame.clientHeight - row.top}px` : "auto");
    back.current = document.activeElement as HTMLElement | null;
    action.current?.focus();
  }, [row]);
  useDismiss(true, () => onClose(false), root, back);

  const run = (act: () => void) => () => {
    act();
    onClose(true);
  };
  return (
    <div class="lc-menu lc-tree__row-menu" ref={root} role="group" aria-label={row.name}>
      {excludedBy === null ? (
        <button
          type="button"
          class="lc-btn"
          ref={action}
          onClick={run(() => props.onExclude(row.path))}
        >
          Exclude from search
        </button>
      ) : (
        <button
          type="button"
          class="lc-btn"
          ref={action}
          onClick={run(() => props.onInclude(excludedBy))}
        >
          {excludedBy === row.path ? "Include in search" : `Include ${excludedBy} in search`}
        </button>
      )}
    </div>
  );
}
