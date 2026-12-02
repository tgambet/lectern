import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openFixture, repoFixture } from "./fixture.ts";

const files = {
  ...repoFixture,
  "src/util.ts":
    "// Shared helpers.\nexport function frobnicate(value: number): number {\n  return value * 2;\n}\n",
  Makefile: "build:\n\tvp build\n",
  "bin/data.bin": { base64: "AAECAw==" },
};

const tree = (page: Page) => page.getByRole("tree");

async function showAllFiles(page: Page, choice: "All files" | "Documents" = "All files") {
  await page.getByRole("button", { name: "Tree options" }).click();
  await page.getByRole("button", { name: choice }).click();
}

test("all files: sources show in the tree, read as numbered, highlighted code", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openFixture(page, files);
  await expect(tree(page).getByRole("treeitem", { name: "src" })).toHaveCount(0);

  await showAllFiles(page);
  await expect(page.getByRole("status").filter({ hasText: "Showing all files." })).toHaveCount(1);
  await expect(page.getByText(/^repo · \d+ files$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Tree options" })).toBeFocused();

  await tree(page).getByRole("treeitem", { name: "src" }).click();
  await tree(page).getByRole("treeitem", { name: "util.ts" }).click();
  await expect(page).toHaveURL("/read/repo/src/util.ts");
  const code = page.locator(".lc-code--source");
  await expect(code.locator(".lc-code__lang")).toHaveText("typescript");
  await expect(code.locator(".line")).toHaveCount(4);
  await expect(code.locator(".tk-kw").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Bookmark this document" })).toBeVisible();

  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  // A file that is not text opens as a file, as before.
  await page.goto("/read/repo/bin/data.bin");
  await expect(page.getByText("Lectern shows documents and source files.")).toBeVisible();
});

test("all files: sources are searchable, and the choice is kept with the folder", async ({
  page,
}) => {
  await openFixture(page, files);
  const field = page.getByRole("combobox", { name: "Search the documentation" });
  await field.fill("frobnicate");
  await expect(page.getByText(/No document matches/).first()).toBeVisible();

  await showAllFiles(page);
  await field.fill("frobnicate");
  await expect(page.getByRole("listbox").getByRole("option").first()).toContainText("src/util.ts");

  await page.reload();
  await expect(page.getByText(/^repo · \d+ files$/)).toBeVisible();

  await showAllFiles(page, "Documents");
  await expect(page.getByText("repo · 9 documents")).toBeVisible();
  await field.fill("frobnicate");
  await expect(page.getByText(/No document matches/).first()).toBeVisible();
});
