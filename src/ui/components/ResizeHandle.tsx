import type { Signal } from "@preact/signals";
import {
  SIDEBAR_MAX,
  SIDEBAR_MIN,
  TOC_MAX,
  TOC_MIN,
  clamp,
  sidebarWidth,
  tocWidth,
} from "../../app/preferences.ts";

const STEP = 16;
/** How far each "Narrower" or "Wider" goes: enough to be worth two clicks. */
const MENU_STEP = 48;

/** A side panel whose width the reader chooses. */
export class Panel {
  readonly #chosen: Signal<number | null>;
  /** The design token holding the default width. */
  readonly #token: string;
  readonly min: number;
  readonly max: number;

  constructor(chosen: Signal<number | null>, token: string, min: number, max: number) {
    this.#chosen = chosen;
    this.#token = token;
    this.min = min;
    this.max = max;
  }

  get width(): number {
    if (this.#chosen.value !== null) return this.#chosen.value;
    const token = getComputedStyle(document.documentElement).getPropertyValue(this.#token);
    return parseFloat(token) || this.min;
  }

  set width(next: number) {
    this.#chosen.value = clamp(next, this.min, this.max);
  }

  /** Back to the design default. */
  reset() {
    this.#chosen.value = null;
  }
}

export const treePanel = new Panel(sidebarWidth, "--sidebar", SIDEBAR_MIN, SIDEBAR_MAX);
export const tocPanel = new Panel(tocWidth, "--toc", TOC_MIN, TOC_MAX);

/** "Narrower" and "Wider" for a panel's menu: the splitter's job without dragging (WCAG 2.5.7). */
export function WidthChoices(props: { panel: Panel; pick: (action: () => void) => () => void }) {
  const { panel, pick } = props;
  return (
    <>
      <button
        type="button"
        class="lc-btn"
        disabled={panel.width <= panel.min}
        onClick={pick(() => (panel.width -= MENU_STEP))}
      >
        Narrower
      </button>
      <button
        type="button"
        class="lc-btn"
        disabled={panel.width >= panel.max}
        onClick={pick(() => (panel.width += MENU_STEP))}
      >
        Wider
      </button>
    </>
  );
}

/**
 * `lc-splitter` on a panel's inner edge: drag, or focus and use the arrows,
 * Home and End. Double-click (or Enter) returns to the default width. Without
 * dragging or a keyboard, the panel's menu has "Narrower" and "Wider".
 */
export function ResizeHandle(props: {
  panel: Panel;
  label: string;
  /** Id of the element it resizes. */
  controls: string;
  /** The panel's edge it sits on: moving away from the panel widens it. */
  edge: "left" | "right";
}) {
  const { panel, edge } = props;
  const outward = edge === "right" ? 1 : -1;

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const handle = event.currentTarget as HTMLElement;
    const startX = event.clientX;
    const start = panel.width;
    handle.setPointerCapture(event.pointerId);
    handle.dataset.dragging = "";
    const onMove = (e: PointerEvent) => (panel.width = start + (e.clientX - startX) * outward);
    const onUp = () => {
      delete handle.dataset.dragging;
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onUp);
      handle.removeEventListener("pointercancel", onUp);
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onUp);
    event.preventDefault();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    switch (event.key) {
      case "ArrowLeft":
        panel.width -= STEP * outward;
        break;
      case "ArrowRight":
        panel.width += STEP * outward;
        break;
      case "Home":
        panel.width = panel.min;
        break;
      case "End":
        panel.width = panel.max;
        break;
      case "Enter":
        panel.reset();
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return (
    <div
      class={edge === "left" ? "lc-splitter lc-splitter--left" : "lc-splitter"}
      role="separator"
      aria-orientation="vertical"
      aria-label={props.label}
      aria-controls={props.controls}
      aria-valuemin={panel.min}
      aria-valuemax={panel.max}
      aria-valuenow={panel.width}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onDblClick={() => panel.reset()}
      onKeyDown={onKeyDown}
    />
  );
}
