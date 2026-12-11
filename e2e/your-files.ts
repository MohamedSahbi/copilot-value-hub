import type { Locator, Page } from "@playwright/test";

/** "Your files" on /me (U1): the one card that names and loads every file the page takes. */
export const yourFiles = (page: Page): Locator => page.getByRole("region", { name: "Your files" });

/** One row of "Your files", by the file's name, e.g. "AI Fluency file". */
export const fileRow = (page: Page, name: "Your profile file" | "AI Fluency file" | "GitHub Copilot usage export"): Locator =>
  yourFiles(page).getByRole("list", { name: "Files this page takes, one at a time" }).locator(":scope > li").filter({ has: page.getByText(name, { exact: true }) });

/** Loads one file through that row's own button ("Open your profile file" or "Add one"). */
export const loadInRow = (page: Page, name: Parameters<typeof fileRow>[1], path: string) =>
  fileRow(page, name).locator('input[type="file"]').setInputFiles(path);
