import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/intl";
import { toChartRows } from "@/lib/charts/transforms";
import { fixtureSeries } from "./__fixtures__";
import { BarChart } from "./BarChart";
import { LineChart } from "./LineChart";

afterEach(cleanup);

beforeAll(() => {
  // Recharts' responsive mode needs ResizeObserver, missing in jsdom
  const noop = () => undefined;
  globalThis.ResizeObserver = class {
    observe = noop;
    unobserve = noop;
    disconnect = noop;
  };
});

describe("LineChart", () => {
  it("exposes the summary as the accessible name and a legend per zone", () => {
    const series = fixtureSeries(["ES", "CA13"], "sale", "eur_m2");
    renderWithIntl(
      <LineChart
        rows={toChartRows(series)}
        series={series.map((s) => ({ key: s.geoCode, name: s.name }))}
        unit="eur_m2"
        ariaLabel="Resumen de la tendencia"
      />,
    );
    expect(screen.getByRole("img", { name: "Resumen de la tendencia" })).toBeInTheDocument();
    expect(screen.getByText("España")).toBeInTheDocument();
    expect(screen.getByText("Comunidad de Madrid")).toBeInTheDocument();
  });
});

describe("BarChart", () => {
  it("renders an accessible image sized to the number of bars", () => {
    renderWithIntl(
      <BarChart
        data={[
          { key: "CA13", name: "Madrid", value: 35, highlight: true },
          { key: "CA01", name: "Andalucía", value: 19 },
        ]}
        unit="pct"
        threshold={{ value: 30, label: "Umbral 30 %" }}
        ariaLabel="Esfuerzo del alquiler"
      />,
    );
    const img = screen.getByRole("img", { name: "Esfuerzo del alquiler" });
    expect(img).toHaveStyle({ height: "108px" });
  });
});
