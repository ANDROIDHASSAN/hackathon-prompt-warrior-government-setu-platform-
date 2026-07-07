import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// WCAG 2.2 AA — zero critical/serious violations on every page (claude.md §10).
const PAGES = ["/", "/chat", "/schemes", "/complaints", "/profile", "/about"];

for (const path of PAGES) {
  test(`a11y: ${path} has no critical or serious violations`, async ({ page }) => {
    await page.goto(path);
    // Let the client hydrate.
    await page.waitForLoadState("networkidle");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    const serious = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    if (serious.length) {
      console.log(
        `Violations on ${path}:`,
        serious.map((v) => `${v.id} (${v.impact})`).join(", "),
      );
    }
    expect(serious).toEqual([]);
  });
}
