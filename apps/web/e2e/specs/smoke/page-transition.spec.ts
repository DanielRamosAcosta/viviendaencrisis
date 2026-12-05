import type { Page } from "@playwright/test";
import { expect, test } from "../../fixtures";
import { ConsentBanner } from "../../pages/consent.page";
import { EvolutionPage } from "../../pages/evolution.page";
import { HomePage } from "../../pages/home.page";

// "Cambio de plancha": client-side route changes run a View Transition (red wedge, old sheet pulled away,
// new page printed). Navigation must keep working, reduced motion must drop the movement, and filter
// changes on the same page must not animate.

interface VtAnimation {
  name: string;
  duration: number;
}

declare global {
  interface Window {
    __vtCount?: number;
    __vtAnimations?: VtAnimation[];
  }
}

/** Counts view transitions and records the animations each one runs on its pseudo-elements. */
async function recordViewTransitions(page: Page) {
  await page.addInitScript(() => {
    window.__vtCount = 0;
    window.__vtAnimations = [];
    // Chromium (the only e2e project) supports View Transitions.
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = ((arg: Parameters<typeof start>[0]) => {
      const vt = start(arg);
      window.__vtCount = (window.__vtCount ?? 0) + 1;
      void vt.ready.then(() => {
        for (const a of document.getAnimations()) {
          const effect = a.effect as KeyframeEffect | null;
          if (!effect?.pseudoElement?.startsWith("::view-transition")) continue;
          window.__vtAnimations?.push({
            name: (a as CSSAnimation).animationName,
            duration: Number(effect.getComputedTiming().duration) || 0,
          });
        }
      });
      return vt;
    }) as typeof document.startViewTransition;
  });
}

test.beforeEach(async ({ page }) => {
  await ConsentBanner.preset(page);
  await recordViewTransitions(page);
});

test("a nav link changes plate and lands on the new page", async ({ page }) => {
  const home = new HomePage(page);
  await home.goto();
  await home.navLink(/^precios$/i).click();

  await expect(page).toHaveURL(/\/prices$/);
  await expect(home.heading(/precios/i)).toBeVisible();
  expect(await page.evaluate(() => window.__vtCount)).toBeGreaterThan(0);
  await expect
    .poll(() => page.evaluate(() => window.__vtAnimations?.map((a) => a.name) ?? []))
    .toEqual(expect.arrayContaining(["plate-wedge", "plate-pull", "plate-print"]));
});

test("with reduced motion the page still navigates, with at most a short crossfade", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const home = new HomePage(page);
  await home.goto();
  await home.navLink(/^precios$/i).click();

  await expect(page).toHaveURL(/\/prices$/);
  await expect(home.heading(/precios/i)).toBeVisible();
  const animations = (await page.evaluate(() => window.__vtAnimations)) ?? [];
  expect(animations.map((a) => a.name)).not.toEqual(
    expect.arrayContaining([expect.stringMatching(/plate-(wedge|pull|print)/)]),
  );
  for (const a of animations) expect(a.duration).toBeLessThanOrEqual(150);
});

test("changing a filter on the same page does not animate", async ({ page }) => {
  const evolution = new EvolutionPage(page);
  await evolution.goto();
  await expect(evolution.chart).toBeVisible();
  // A marker on the document proves the filter change stayed a client-side update (no full reload).
  await page.evaluate(() => document.documentElement.setAttribute("data-e2e-marker", ""));

  await evolution.measure(/Alquiler \(€\/mes\)/).check();
  await expect(page).toHaveURL(/measure=rent_eur_month/);
  await expect(page.locator("html[data-e2e-marker]")).toHaveCount(1);
  expect(await page.evaluate(() => window.__vtCount)).toBe(0);
});
