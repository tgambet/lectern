import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openFixture } from "./fixture.ts";

const field = (page: Page) => page.getByRole("combobox", { name: "Search the documentation" });
const folder = (page: Page, name: string) => page.getByRole("treeitem", { name, exact: true });
const options = (page: Page) => page.getByRole("button", { name: "Tree options" });

test("a folder is excluded from the search on its row, kept, and included again", async ({
  page,
}) => {
  await openFixture(page);
  await folder(page, "docs").click({ button: "right" });
  await page.getByRole("button", { name: "Exclude from search" }).click();
  const excluded = folder(page, "docs, not searched");
  await expect(excluded).toBeFocused();
  await expect(
    page.getByRole("status").filter({ hasText: "docs is excluded from the search." }),
  ).toHaveCount(1);

  // Out of the results, still in the tree.
  await field(page).fill("installer");
  // The README says "install", close enough to be found.
  await expect(page.getByRole("option").first()).toContainText("README.md");
  await expect(page.getByRole("listbox")).not.toContainText("docs/guide.md");
  await expect(page.getByRole("listbox")).toContainText("1 folder is excluded from the search.");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  await page.reload();
  await expect(excluded).toBeVisible();
  await field(page).fill("installer");
  await expect(page.getByRole("option").first()).toContainText("README.md");
  await expect(page.getByRole("listbox")).not.toContainText("docs/guide.md");
  await page.keyboard.press("Escape");

  await options(page).click();
  await page.getByRole("button", { name: "Include docs in search" }).click();
  await expect(options(page)).toBeFocused();
  await expect(folder(page, "docs")).toBeVisible();
  await field(page).fill("installer");
  await expect(page.getByRole("option").first()).toContainText("docs/guide.md");
});

test("the row's menu works from the keyboard, sub-folders included", async ({ page }) => {
  await openFixture(page);
  await folder(page, "site").focus();
  await page.keyboard.press("Shift+F10");
  const exclude = page.getByRole("button", { name: "Exclude from search" });
  await expect(exclude).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(exclude).toHaveCount(0);
  await expect(folder(page, "site")).toBeFocused();

  await page.keyboard.press("Shift+F10");
  await page.keyboard.press("Enter");
  await expect(folder(page, "site, not searched")).toBeFocused();
  await page.keyboard.press("Shift+F10");
  await page.getByRole("button", { name: "Include in search" }).click();
  await expect(folder(page, "site")).toBeFocused();
});
