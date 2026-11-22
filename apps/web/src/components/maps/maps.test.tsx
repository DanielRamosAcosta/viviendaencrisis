import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GeoZone } from "@viviendaencrisis/shared";
import { renderWithIntl } from "@/test/intl";
import { metricById } from "@/lib/maps/indicators";
import { Legend } from "./Legend";
import { MunicipalityCombobox } from "./MunicipalityCombobox";
import { sortZones, ZoneTable } from "./ZoneTable";

afterEach(cleanup);

const wrap = renderWithIntl;

const rows = [
  { code: "28", name: "Madrid", value: 4100, yoyPct: 8.2 },
  { code: "08", name: "Barcelona", value: 3900, yoyPct: 5.1 },
  { code: "05", name: "Ávila", value: 900, yoyPct: -1.3 },
  { code: "42", name: "Soria", value: null, yoyPct: null },
];
const metric = metricById("sale_eur_m2");

describe("sortZones", () => {
  it("sorts by value with missing data last in both directions", () => {
    expect(sortZones(rows, "value_desc").map((r) => r.code)).toEqual(["28", "08", "05", "42"]);
    expect(sortZones(rows, "value_asc").map((r) => r.code)).toEqual(["05", "08", "28", "42"]);
  });
  it("sorts names with Spanish collation", () => {
    expect(sortZones(rows, "name_asc").map((r) => r.name)).toEqual([
      "Ávila",
      "Barcelona",
      "Madrid",
      "Soria",
    ]);
  });
});

describe("ZoneTable", () => {
  it("lists every zone, sorted by value, and marks missing data", () => {
    wrap(
      <ZoneTable rows={rows} metric={metric} selected={null} onSelect={vi.fn()} caption="Zonas" />,
    );
    const body = screen.getAllByRole("rowgroup")[1];
    const names = within(body)
      .getAllByRole("rowheader")
      .map((c) => c.textContent);
    expect(names).toEqual(["Madrid", "Barcelona", "Ávila", "Soria"]);
    expect(screen.getByText("Sin datos")).toBeInTheDocument();
  });

  it("filters by accent-insensitive search and toggles sort", () => {
    wrap(
      <ZoneTable rows={rows} metric={metric} selected={null} onSelect={vi.fn()} caption="Zonas" />,
    );
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar zona" }), {
      target: { value: "avila" },
    });
    expect(screen.getAllByRole("rowheader").map((c) => c.textContent)).toEqual(["Ávila"]);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Ordenar por" }), {
      target: { value: "name_asc" },
    });
    expect(screen.getAllByRole("rowheader").map((c) => c.textContent)).toEqual([
      "Ávila",
      "Barcelona",
      "Madrid",
      "Soria",
    ]);
  });

  it("selects a zone and reflects the selection", () => {
    const onSelect = vi.fn();
    wrap(
      <ZoneTable rows={rows} metric={metric} selected={null} onSelect={onSelect} caption="Zonas" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Barcelona" }));
    expect(onSelect).toHaveBeenCalledWith("08");
    cleanup();
    wrap(
      <ZoneTable rows={rows} metric={metric} selected="08" onSelect={onSelect} caption="Zonas" />,
    );
    expect(screen.getByRole("button", { name: "Barcelona" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

describe("Legend", () => {
  it("renders one range per class plus the no-data entry", () => {
    wrap(
      <Legend
        ranges={[
          { min: 900, max: 1500 },
          { min: 1500, max: 4100 },
        ]}
        metric={metric}
        missing={1}
        why="Motivo"
      />,
    );
    const items = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toEqual(["900 – 1.500", "1.500 – 4.100"]);
    expect(screen.getByText("Sin datos (1 zona)")).toBeInTheDocument();
    expect(screen.getByRole("figure", { name: /Compraventa por m²/ })).toBeInTheDocument();
  });

  it("explains when there is no data at all", () => {
    wrap(<Legend ranges={[]} metric={metric} missing={52} why="Motivo" />);
    expect(screen.getByText("Sin datos para este indicador y nivel.")).toBeInTheDocument();
  });
});

describe("MunicipalityCombobox", () => {
  afterEach(() => vi.useRealTimers());

  it("searches after typing, navigates with arrows and selects with Enter", async () => {
    vi.useFakeTimers();
    const zones: GeoZone[] = [
      { code: "28065", level: "municipality", name: "Getafe", parentCode: "28", properties: {} },
      { code: "18087", level: "municipality", name: "Granada", parentCode: "18", properties: {} },
    ];
    const search = vi.fn().mockResolvedValue(zones);
    const onSelect = vi.fn();
    wrap(<MunicipalityCombobox onSelect={onSelect} search={search} />);
    const input = screen.getByRole("combobox", { name: "Buscar municipio" });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "ge" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(search).toHaveBeenCalledWith("ge", expect.any(AbortSignal));
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("option")).toHaveLength(2);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBe(screen.getAllByRole("option")[1].id);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith(zones[1]);
    expect(input).toHaveValue("Granada");
  });
});
