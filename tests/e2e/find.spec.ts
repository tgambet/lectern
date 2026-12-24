import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openFixture, repoFixture } from "./fixture.ts";

const filler = "Nothing to see in this line.\n\n".repeat(60);
const files = {
  ...repoFixture,
  "long.md": `# Long\n\n${filler}First **zebra** crossing. [After](README.md)\n\n${filler}## Zebra again\n\nA zebra, and\nthe crossing guard.\n\n<details><summary>More</summary>\n\nHidden zebra.\n\n</details>\n\n\`\`\`ts\nconst zebra = "${"x".repeat(300)} zebra";\n\`\`\`\n`,
  "site/xylophone.html": "<!doctype html><title>Other</title><h1>Other</h1>",
  "long.html": `<!doctype html><title>Long page</title><h1>Long page</h1>${"<p>Nothing here.</p>".repeat(80)}<p id="t">A <b>quagga</b> stands.</p>`,
};

const field = (page: Page) => page.getByRole("combobox", { name: "Search the documentation" });
const bar = (page: Page) => page.getByRole("search", { name: "In this document" });
const count = (page: Page) => bar(page).locator(".lc-find__count");

async function openResult(page: Page, query: string, path: string) {
  await field(page).fill(query);
  const option = page.getByRole("option").filter({ hasText: path });
  await expect(option).toBeVisible();
  await option.click();
  await expect(page).toHaveURL(`/read/repo/${path}`);
}

/** Text and vertical position of what is painted as the current match, in the page or its frame. */
const current = (page: Page) =>
  page.evaluate(() => {
    const frame = document.querySelector("iframe")?.contentWindow as typeof window | undefined;
    const win = frame ?? window;
    const [range] = [...(win.CSS.highlights.get("lectern-find-current") ?? [])] as Range[];
    if (!range) return null;
    const { top, left, right } = range.getBoundingClientRect();
    return {
      text: String(range),
      top,
      left,
      right,
      height: win.innerHeight,
      width: win.innerWidth,
    };
  });

test("a result opens at its first match; F3 goes through them, Escape stays there", async ({
  page,
}) => {
  await openFixture(page, files);
  await openResult(page, "zebra", "long.md");
  await expect(count(page)).toHaveText("1 of 6");
  await expect(page.locator("p:focus")).toHaveText("First zebra crossing. After");
  const first = (await current(page))!;
  expect(first.text).toBe("zebra");
  expect(first.top).toBeGreaterThan(100);
  expect(first.top).toBeLessThan(first.height);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(500);
  await expect(bar(page).getByRole("status")).toHaveText(
    "Match 1 of 6: First zebra crossing. After",
  );

  // Tab goes on from the match.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "After" })).toBeFocused();

  await page.keyboard.press("F3");
  await expect(count(page)).toHaveText("2 of 6");
  await page.keyboard.press("Shift+F3");
  await page.keyboard.press("Shift+F3"); // around the start, to the end of a long code line
  await expect(count(page)).toHaveText("6 of 6");
  const last = (await current(page))!;
  expect(last.right).toBeLessThan(last.width);

  await page.keyboard.press("Shift+F3");
  await page.keyboard.press("Shift+F3"); // in a closed <details>
  await expect(count(page)).toHaveText("4 of 6");
  await expect(page.getByText("Hidden zebra.")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(bar(page)).toHaveCount(0);
  await expect(page.locator("main#main :focus")).toHaveCount(1);
  expect(await page.evaluate(() => getSelection()?.toString())).toBe("zebra");
  expect(await current(page)).toBeNull();
});

test("words that do not follow each other are found, starting where they meet", async ({
  page,
}) => {
  await openFixture(page, files);
  await openResult(page, "guard zebra", "long.md");
  await expect(count(page)).toHaveText(/^\d of 7$/);
  await expect(bar(page).getByRole("status")).toContainText(/zebra/i);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(3000);
  // The document already open, searched again.
  await openResult(page, "crossing", "long.md");
  await expect(count(page)).toHaveText("1 of 2");
});

test("the bar opens from the header, on any document, and is about that document", async ({
  page,
}) => {
  await openFixture(page, files);
  await page.getByRole("button", { name: "Find in this document" }).click();
  const input = bar(page).getByRole("textbox", { name: "Find in this document" });
  // Typed at once, without waiting for the field.
  await page.keyboard.type("paragraph 12");
  await expect(input).toHaveValue("paragraph 12");
  await expect(count(page)).toHaveText("1 of 1");
  await expect(input).toBeFocused();
  await input.fill("paragraph");
  await expect(count(page)).toHaveText(/ of 40$/);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Shift+Enter");
  await expect(input).toBeFocused();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await input.fill("no such words");
  await expect(count(page)).toHaveText("No match");
  await expect(bar(page).getByRole("button", { name: "Next match" })).toBeDisabled();

  await page.getByRole("treeitem", { name: "long.md" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Long" })).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
});

test("a match in the path alone opens the document as usual", async ({ page }) => {
  await openFixture(page, files);
  await openResult(page, "xylophone", "site/xylophone.html");
  await expect(page.frameLocator("iframe").getByRole("heading")).toHaveText("Other");
  await expect(bar(page)).toHaveCount(0);
});

test("HTML documents: matches are painted and reached in the frame", async ({ page }) => {
  await openFixture(page, files);
  await openResult(page, "quagga stands", "long.html");
  await expect(count(page)).toHaveText("1 of 1");
  const match = (await current(page))!;
  expect(match.text).toBe("quagga stands");
  expect(match.top).toBeGreaterThan(0);
  expect(match.top).toBeLessThan(match.height);
  await page.frameLocator("iframe").locator("body").press("Escape");
  await expect(bar(page)).toHaveCount(0);

  await page.goto("/read/repo/site/index.html");
  await page.getByRole("button", { name: "Run scripts" }).click();
  await page.getByRole("button", { name: "Find in this document" }).click();
  await expect(count(page)).toHaveText("Not available while scripts run");
});
