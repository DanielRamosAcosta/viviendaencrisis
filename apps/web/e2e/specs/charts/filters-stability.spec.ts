import { expect, test } from "../../fixtures";
import { ComparePage } from "../../pages/compare.page";
import { EvolutionPage } from "../../pages/evolution.page";

// The filter form paints with the static shell (an inert placeholder of identical size) and must
// not move or resize when the real form and the chart stream in.

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

declare global {
  interface Window {
    __firstFilterBox?: Box;
    __formShift?: number;
  }
}

test("the evolution filter form keeps its box from first paint to loaded data", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const filters = () =>
      document.querySelector<HTMLElement>("main [data-placeholder], main form[aria-label]");
    const capture = () => {
      const el = filters();
      if (!el) return requestAnimationFrame(capture);
      const r = el.getBoundingClientRect();
      window.__firstFilterBox = { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    requestAnimationFrame(capture);

    // layout shifts whose moved nodes live inside the filter area
    window.__formShift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
        sources?: { node?: Node | null }[];
      })[]) {
        if (entry.hadRecentInput) continue;
        const inForm = entry.sources?.some((s) => {
          const el = s.node instanceof Element ? s.node : s.node?.parentElement;
          return Boolean(el?.closest("[data-placeholder], form[aria-label]"));
        });
        if (inForm) window.__formShift = (window.__formShift ?? 0) + entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

  const evolution = new EvolutionPage(page);
  await evolution.goto();
  await expect(evolution.chart).toBeVisible();
  await expect(evolution.selectedZones).toHaveCount(3);

  const first = await page.evaluate(() => window.__firstFilterBox);
  const form = page.getByRole("form", { name: /filtros/i });
  const last = await form.boundingBox();
  expect(first, "filter area painted before the data").toBeTruthy();
  expect(last).toBeTruthy();
  for (const key of ["x", "y", "width", "height"] as const)
    expect(Math.abs(last![key] - first![key]), key).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => window.__formShift)).toBeLessThan(0.001);
});

test("Tab from the zone picker moves to the next control, not to <body>", async ({ page }) => {
  const compare = new ComparePage(page);
  await compare.goto();
  const input = page.getByRole("combobox", { name: /zonas/i });
  await input.focus();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { checked: true }).first()).toBeFocused();
});
