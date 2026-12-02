import type { ComponentChildren } from "preact";
import { useRef, useState } from "preact/hooks";
import { Icon } from "./Icon.tsx";

/**
 * `lc-code`: a fenced code block with its language and a copy button. A whole
 * source file (`data-source`) gets line numbers.
 */
export function CodeBlock(props: {
  children?: ComponentChildren;
  "data-lang"?: string;
  "data-source"?: string;
}) {
  const pre = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pre.current?.textContent ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard refused (no focus, or permission): nothing to do.
    }
  };
  return (
    <div class={props["data-source"] === undefined ? "lc-code" : "lc-code lc-code--source"}>
      <div class="lc-code__bar">
        <span class="lc-code__lang">{props["data-lang"] ?? "text"}</span>
        <button type="button" class="lc-btn lc-btn--ghost" onClick={copy} aria-live="polite">
          <Icon name={copied ? "check" : "copy"} />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre ref={pre}>{props.children}</pre>
    </div>
  );
}
