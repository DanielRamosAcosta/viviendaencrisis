# E2E tests (Playwright)

- `pages/*.page.ts`: one Page Object per screen, extending `BasePage`. Locate elements by role/label
  (`getByRole`, `getByLabel`), never by CSS class.
- `specs/<area>/*.spec.ts`: specs grouped by area (`smoke`, `prices`, `maps`, `auth`, `admin`...).
- Import `test`/`expect` from `../../fixtures` to get `expectNoA11yViolations()` (axe-core, WCAG 2.2 AA).

```bash
pnpm --filter @viviendaencrisis/web build && pnpm e2e   # starts `next start` automatically
E2E_BASE_URL=http://localhost:3000 pnpm e2e             # against an already running server
```
