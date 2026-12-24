import { useEffect, useMemo, useState } from "preact/hooks";
import { tocWrap } from "../../app/preferences.ts";
import type { TocEntry } from "../../markdown/pipeline.ts";
import { groupToc } from "../../markdown/toc-groups.ts";
import { Icon } from "./Icon.tsx";
import { Menu, MenuChoice } from "./Menu.tsx";
import { ResizeHandle, WidthChoices, tocPanel } from "./ResizeHandle.tsx";

/** Id of the section being read: the last heading above the top third of the window. */
function useCurrentSection(entries: TocEntry[]): string | null {
  const [current, setCurrent] = useState<string | null>(entries[0]?.id ?? null);
  useEffect(() => {
    const headings = entries
      .map((e) => document.getElementById(e.id))
      .filter((el): el is HTMLElement => el !== null);
    if (headings.length === 0) return;
    const observer = new IntersectionObserver(
      () => {
        const line = innerHeight / 3;
        let id = headings[0]!.id;
        for (const h of headings) if (h.getBoundingClientRect().top <= line) id = h.id;
        setCurrent(id);
      },
      { rootMargin: "0px 0px -66% 0px", threshold: [0, 1] },
    );
    for (const h of headings) observer.observe(h);
    return () => observer.disconnect();
  }, [entries]);
  return current;
}

/**
 * `lc-toc`: the document's sections, the one being read marked as it scrolls
 * by. Sub-sections fold under their section, which then stands for them.
 * Titles wrap, or keep to one line with the full text in a tooltip.
 */
export function Toc({ entries }: { entries: TocEntry[] }) {
  const current = useCurrentSection(entries);
  const groups = useMemo(() => groupToc(entries), [entries]);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const parents = groups.filter((g) => g.children.length > 0).map((g) => g.entry.id);
  const wrap = tocWrap.value;

  const toggle = (id: string) =>
    setFolded((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  if (entries.length < 2) return null;

  const link = (entry: TocEntry, isCurrent: boolean) => (
    <a
      class="lc-toc__link"
      href={`#${entry.id}`}
      title={wrap ? undefined : entry.text}
      aria-current={isCurrent ? "true" : undefined}
    >
      {entry.text}
    </a>
  );

  return (
    <nav class="lc-toc" aria-label="On this page" data-nowrap={wrap ? undefined : ""}>
      <div class="lc-toc__head">
        <p class="lc-label">On this page</p>
        <Menu id="toc-menu" label="Contents options" icon="more" class="lc-toc__menu">
          {(pick) => (
            <>
              <MenuChoice checked={wrap} onClick={pick(() => (tocWrap.value = !wrap))}>
                Wrap titles
              </MenuChoice>
              <hr class="lc-menu__sep" />
              <button
                type="button"
                class="lc-btn"
                disabled={parents.length === 0}
                onClick={pick(() => setFolded(new Set()))}
              >
                Expand all
              </button>
              <button
                type="button"
                class="lc-btn"
                disabled={parents.length === 0}
                onClick={pick(() => setFolded(new Set(parents)))}
              >
                Collapse all
              </button>
              <hr class="lc-menu__sep" />
              <WidthChoices panel={tocPanel} pick={pick} />
            </>
          )}
        </Menu>
      </div>
      <ul class="lc-toc__list">
        {groups.map(({ entry, children }) => {
          const isFolded = folded.has(entry.id);
          const inside = children.some((c) => c.id === current);
          return (
            <li key={entry.id}>
              <div class="lc-toc__row">
                {children.length > 0 ? (
                  <button
                    type="button"
                    class="lc-toc__fold"
                    aria-label={`Sub-sections of ${entry.text}`}
                    aria-expanded={!isFolded}
                    onClick={() => toggle(entry.id)}
                  >
                    <Icon
                      name="chevron"
                      class="lc-tree__chev"
                      data-open={isFolded ? undefined : ""}
                    />
                  </button>
                ) : (
                  parents.length > 0 && <span class="lc-toc__fold" />
                )}
                {link(entry, entry.id === current || (isFolded && inside))}
              </div>
              {children.length > 0 && !isFolded && (
                <ul class="lc-toc__sub">
                  {children.map((child) => (
                    <li key={child.id}>{link(child, child.id === current)}</li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <ResizeHandle
        panel={tocPanel}
        label="Resize the table of contents"
        controls="page-toc"
        edge="left"
      />
    </nav>
  );
}
