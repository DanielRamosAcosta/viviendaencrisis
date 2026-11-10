import { test as base, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

interface Fixtures {
  /** Runs axe-core on the current page (WCAG 2.2 AA) and fails on any violation. */
  expectNoA11yViolations: (options?: { exclude?: string[] }) => Promise<void>;
}

export const test = base.extend<Fixtures>({
  expectNoA11yViolations: async ({ page }, use) => {
    await use(async ({ exclude = [] } = {}) => {
      let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
      for (const selector of exclude) builder = builder.exclude(selector);
      const { violations } = await builder.analyze();
      const summary = violations.map((v) => `${v.id} (${v.impact ?? "n/a"}): ${v.help}`);
      expect(summary, "accessibility violations").toEqual([]);
    });
  },
});

export { expect };
