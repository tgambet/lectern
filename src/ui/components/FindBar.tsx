import { useLayoutEffect, useRef } from "preact/hooks";
import type { Found } from "../use-find.ts";
import { useSettled } from "../use-settled.ts";
import { Icon } from "./Icon.tsx";

/** `lc-find`: finds text in the open document, one match after the other (ADR 0018). */
export function FindBar(props: {
  query: string;
  /** Null while the document is not searched yet. */
  found: Found | null;
  /** The document runs its own scripts: Lectern cannot look inside. */
  blocked: boolean;
  /** Changes when the field should take the focus; 0 leaves the focus alone. */
  focusKey: number;
  onQuery: (query: string) => void;
  onStep: (direction: 1 | -1) => void;
  onClose: () => void;
}) {
  const { query, found, blocked, focusKey } = props;
  const input = useRef<HTMLInputElement>(null);
  // Before paint, so that what is typed right after opening lands in the field.
  useLayoutEffect(() => {
    if (focusKey === 0) return;
    input.current?.focus();
    input.current?.select();
  }, [focusKey]);

  const searched = query.trim() !== "" && found !== null;
  const count = blocked
    ? "Not available while scripts run"
    : !searched
      ? ""
      : found.count === 0
        ? "No match"
        : `${found.index + 1} of ${found.count}${found.more ? "+" : ""}`;
  const announced = useSettled(
    searched && found.count > 0 && !blocked ? `Match ${count}: ${found.context}` : count,
    300,
  );
  const none = blocked || !searched || found.count === 0;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") props.onClose();
    else if (event.key === "Enter" && event.target === input.current)
      props.onStep(event.shiftKey ? -1 : 1);
    else return;
    event.preventDefault();
  };

  return (
    <div class="lc-find" role="search" aria-label="In this document" onKeyDown={onKeyDown}>
      <div class="lc-find__field">
        <Icon name="search" />
        <input
          ref={input}
          type="text"
          enterkeyhint="search"
          spellcheck={false}
          placeholder="Find in this document"
          aria-label="Find in this document"
          value={query}
          onInput={(e) => props.onQuery(e.currentTarget.value)}
        />
        <span class="lc-find__count" aria-hidden="true">
          {count}
        </span>
      </div>
      <button
        type="button"
        class="lc-btn lc-btn--ghost lc-btn--icon"
        aria-label="Previous match"
        aria-keyshortcuts="Shift+F3"
        title="Previous match (Shift+F3)"
        disabled={none}
        onClick={() => props.onStep(-1)}
      >
        <Icon name="chevron" class="lc-find__up" />
      </button>
      <button
        type="button"
        class="lc-btn lc-btn--ghost lc-btn--icon"
        aria-label="Next match"
        aria-keyshortcuts="F3"
        title="Next match (F3)"
        disabled={none}
        onClick={() => props.onStep(1)}
      >
        <Icon name="chevron" class="lc-find__down" />
      </button>
      <button
        type="button"
        class="lc-btn lc-btn--ghost lc-btn--icon"
        aria-label="Close find"
        title="Close (Esc)"
        onClick={props.onClose}
      >
        <Icon name="close" />
      </button>
      <p class="lc-sr-only" role="status">
        {announced}
      </p>
    </div>
  );
}

/** Header button: opens the find bar, or returns to its field. */
export function FindButton(props: { onOpen: () => void }) {
  return (
    <button
      type="button"
      class="lc-btn lc-btn--ghost lc-btn--icon"
      aria-label="Find in this document"
      title="Find in this document"
      onClick={props.onOpen}
    >
      <Icon name="find" />
    </button>
  );
}
