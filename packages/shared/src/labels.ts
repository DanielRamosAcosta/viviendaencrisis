/** "2024-Q3" for quarterly observations, "2024" for annual ones (period 0). UI text lives in apps/web/messages. */
export const periodLabel = (year: number, period: number): string =>
  period === 0 ? String(year) : `${year}-Q${period}`;
