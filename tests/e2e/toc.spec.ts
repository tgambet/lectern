import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openFixture, repoFixture } from "./fixture.ts";

const text = "Text.\n\n".repeat(30);
const longTitle =
  "A rather long section title that cannot fit on one line of the table of contents";
const files = {
  ...repoFixture,
  "toc.md": `# Contents\n\n## First\n\n${text}### ${longTitle}\n\n${text}### Second part\n\n${text}## Last\n\n${text}`,
};

const toc = (page: Page) => page.getByRole("navigation", { name: "On this page" });
const link = (page: Page, name: string) => toc(page).getByRole("link", { name });
const height = (page: Page, name: string) =>
  link(page, name).evaluate((el) => el.getBoundingClientRect().height);

async function open(page: Page) {
  await page.setViewportSize({ width: 1400, height: 800 });
  await openFixture(page, files);
  await page.goto("/read/repo/toc.md");
  await expect(toc(page)).toBeVisible();
}

async function choose(page: Page, name: string) {
  await toc(page).getByRole("button", { name: "Contents options" }).click();
  await toc(page).getByRole("button", { name }).click();
}

test("sub-sections are indented, and fold under their section", async ({ page }) => {
  await open(page);
  const left = (name: string) =>
    link(page, name).evaluate(
      (el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft),
    );
  expect(await left("Second part")).toBeGreaterThan((await left("First")) + 8);
  expect(await left("Last")).toBe(await left("First"));

  const fold = toc(page).getByRole("button", { name: "Sub-sections of First" });
  await expect(fold).toHaveAttribute("aria-expanded", "true");
  await link(page, "Second part").click();
  await expect(link(page, "Second part")).toHaveAttribute("aria-current", "true");
  await fold.focus();
  await page.keyboard.press("Enter");
  await expect(fold).toHaveAttribute("aria-expanded", "false");
  await expect(link(page, "Second part")).toHaveCount(0);
  // The section stands for the one being read inside it.
  await expect(link(page, "First")).toHaveAttribute("aria-current", "true");

  await choose(page, "Expand all");
  await expect(link(page, "Second part")).toBeVisible();
  await choose(page, "Collapse all");
  await expect(toc(page).getByRole("link")).toHaveText(["First", "Last"]);
});

test("titles keep to one line on request, in full in a tooltip and on focus", async ({ page }) => {
  await open(page);
  expect(await height(page, longTitle)).toBeGreaterThan(40);
  await choose(page, "Wrap titles");
  await expect.poll(() => height(page, longTitle)).toBeLessThan(30);
  await expect(link(page, longTitle)).toHaveAttribute("title", longTitle);
  await page.reload();
  await expect.poll(() => height(page, longTitle)).toBeLessThan(30);

  await toc(page).getByRole("button", { name: "Sub-sections of First" }).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(link(page, longTitle)).toBeFocused();
  await expect.poll(() => height(page, longTitle)).toBeGreaterThan(40);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});

test("its width changes by dragging, from the keyboard and from its menu, and is kept", async ({
  page,
}) => {
  await open(page);
  const width = () => page.locator("#page-toc").evaluate((el: HTMLElement) => el.offsetWidth);
  const start = await width();
  const handle = page.getByRole("separator", { name: "Resize the table of contents" });
  const box = (await handle.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(24);
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(x - 60, box.y + 20, { steps: 4 });
  await page.mouse.up();
  await expect.poll(width).toBe(start + 60);
  await handle.focus();
  await page.keyboard.press("ArrowRight"); // towards the panel: narrower
  await expect.poll(width).toBe(start + 44);
  await choose(page, "Wider");
  await expect.poll(width).toBe(start + 92);
  await page.reload();
  await expect.poll(width).toBe(start + 92);
  await handle.focus();
  await page.keyboard.press("Enter");
  await expect.poll(width).toBe(start);
});
