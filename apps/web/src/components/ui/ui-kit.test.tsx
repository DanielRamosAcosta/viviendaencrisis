import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { Breadcrumbs } from "./Breadcrumbs";
import { Button } from "./Button";
import { ChartDataDetails } from "./ChartDataDetails";
import { DataTable } from "./DataTable";
import { Field, Input, fieldIds } from "./Field";
import { Notice } from "./Notice";
import { StatCard, trendDirection } from "./StatCard";

type Row = { zone: string; value: number };
const rows: Row[] = [
  { zone: "Madrid", value: 4012 },
  { zone: "Cataluña", value: 3120 },
];
const columns = [
  { key: "zone", header: "Zona", cell: (r: Row) => r.zone, rowHeader: true },
  { key: "value", header: "€/m²", cell: (r: Row) => String(r.value), numeric: true },
];

describe("Button", () => {
  it("renders a native button with type=button by default", () => {
    renderWithIntl(<Button>Enviar</Button>);
    expect(screen.getByRole("button", { name: "Enviar" })).toHaveAttribute("type", "button");
  });
  it("renders a link when href is given", () => {
    renderWithIntl(
      <Button href="/prices/map" arrow>
        Ver mapa
      </Button>,
    );
    expect(screen.getByRole("link", { name: "Ver mapa" })).toHaveAttribute("href", "/prices/map");
  });
});

describe("DataTable", () => {
  it("exposes caption, column headers and row headers", () => {
    renderWithIntl(
      <DataTable caption="Precio de venta" columns={columns} rows={rows} rowKey={(r) => r.zone} />,
    );
    const table = screen.getByRole("table", { name: "Precio de venta" });
    expect(within(table).getByRole("columnheader", { name: "Zona" })).toHaveAttribute(
      "scope",
      "col",
    );
    expect(within(table).getByRole("rowheader", { name: "Madrid" })).toHaveAttribute(
      "scope",
      "row",
    );
    expect(screen.getByRole("region", { name: "Precio de venta" })).toHaveAttribute(
      "tabindex",
      "0",
    );
  });
  it("shows the empty message when there are no rows", () => {
    renderWithIntl(
      <DataTable
        caption="Vacía"
        columns={columns}
        rows={[]}
        rowKey={(r) => r.zone}
        empty="Sin datos"
      />,
    );
    expect(screen.getByText("Sin datos")).toBeInTheDocument();
  });
});

describe("ChartDataDetails", () => {
  it("wraps the table in a collapsed disclosure with a default Spanish summary", () => {
    const { container } = renderWithIntl(
      <ChartDataDetails caption="Serie" columns={columns} rows={rows} rowKey={(r) => r.zone} />,
    );
    expect(screen.getByText("Ver los datos del gráfico en una tabla").tagName).toBe("SUMMARY");
    expect(container.querySelector("details")).not.toHaveAttribute("open");
  });
});

describe("Field", () => {
  it("wires label, hint and error to the control", () => {
    renderWithIntl(
      <Field
        id="email"
        label="Correo"
        hint="Te enviaremos un enlace"
        error="Formato no válido"
        required
      >
        {(control) => <Input type="email" {...control} />}
      </Field>,
    );
    const input = screen.getByLabelText(/Correo/);
    const ids = fieldIds("email");
    expect(input).toHaveAttribute("aria-describedby", `${ids.hint} ${ids.error}`);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toBeRequired();
    expect(input).toHaveAccessibleDescription("Te enviaremos un enlace Formato no válido");
  });
  it("omits aria attributes when there is no hint or error", () => {
    renderWithIntl(
      <Field id="q" label="Buscar">
        {(control) => <Input {...control} />}
      </Field>,
    );
    const input = screen.getByLabelText("Buscar");
    expect(input).not.toHaveAttribute("aria-describedby");
    expect(input).not.toHaveAttribute("aria-invalid");
  });
});

describe("StatCard", () => {
  it("classifies trends", () => {
    expect(trendDirection(null)).toBeNull();
    expect(trendDirection(0.01)).toBe("flat");
    expect(trendDirection(5)).toBe("up");
    expect(trendDirection(-2)).toBe("down");
  });
  it("spells out the trend direction for screen readers", () => {
    renderWithIntl(<StatCard value="2.091 €/m²" label="Precio de venta" trendPct={7.24} />);
    expect(screen.getByText("Sube:", { exact: false })).toHaveClass("visually-hidden");
    expect(screen.getByText("+7,2 %")).toBeInTheDocument();
  });
});

describe("Notice", () => {
  it("uses role=alert for assertive notices and prefixes the tone", () => {
    renderWithIntl(
      <Notice tone="error" title="No se pudieron cargar los datos" live="assertive">
        <p>Inténtalo más tarde.</p>
      </Notice>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Error: No se pudieron cargar los datos");
  });
});

describe("Breadcrumbs", () => {
  it("prepends Inicio and marks the current page", () => {
    renderWithIntl(
      <Breadcrumbs items={[{ label: "Datos", href: "/data" }, { label: "Metodología" }]} />,
    );
    const nav = screen.getByRole("navigation", { name: "Ruta de navegación" });
    expect(within(nav).getByRole("link", { name: "Inicio" })).toHaveAttribute("href", "/");
    expect(within(nav).getByText("Metodología")).toHaveAttribute("aria-current", "page");
  });
});
