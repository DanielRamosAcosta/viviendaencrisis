import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

/** /prices/ranking: level/indicator filters, top/bottom highlights and the sortable table. */
export class RankingPage extends BasePage {
  readonly path = "/prices/ranking";
  readonly table: Locator;
  readonly rows: Locator;

  constructor(page: Page) {
    super(page);
    this.table = page.getByRole("table");
    this.rows = this.table.getByRole("row");
  }

  open(query = "") {
    return this.page.goto(`${this.path}${query}`);
  }

  sortBy(column: string | RegExp): Locator {
    return this.table.getByRole("link", { name: column });
  }

  columnHeader(column: string | RegExp): Locator {
    return this.table.getByRole("columnheader", { name: column });
  }
}
