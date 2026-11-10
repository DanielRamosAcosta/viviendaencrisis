// Lighthouse CI: audits the production build of the web app (`pnpm build` first).
const BASE_URL = process.env.LHCI_BASE_URL ?? "http://localhost:3000";

module.exports = {
  ci: {
    collect: {
      url: ["/", "/prices/map", "/prices/evolution"].map((path) => `${BASE_URL}${path}`),
      numberOfRuns: 1,
      // Started by lhci only when no server is provided (local runs)
      ...(process.env.LHCI_BASE_URL
        ? {}
        : {
            startServerCommand: "pnpm --filter @viviendaencrisis/web start",
            startServerReadyPattern: "Ready",
          }),
      settings: { chromeFlags: "--no-sandbox --headless=new" },
    },
    assert: {
      assertions: {
        // Shared CI runners make performance noisy: warn only
        "categories:performance": ["warn", { minScore: 0.9 }],
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "categories:best-practices": ["error", { minScore: 0.95 }],
        "categories:seo": ["error", { minScore: 0.95 }],
      },
    },
    upload: { target: "temporary-public-storage" },
  },
};
