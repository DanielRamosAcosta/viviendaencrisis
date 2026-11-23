import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/intl";
import { FilterForm, FilterFormPlaceholder, FilterScope } from "./FilterForm";
import { ZonePicker, ZonePickerPlaceholder } from "./ZonePicker";
import { Segmented } from "./Fields";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const options = [
  { code: "ES", name: "España", level: "country" as const },
  { code: "CA13", name: "Comunidad de Madrid", level: "region" as const },
  { code: "28", name: "Madrid", level: "province" as const },
  { code: "CA01", name: "Andalucía", level: "region" as const },
];

function setup(selected = [options[0]], max = 5) {
  return renderWithIntl(
    <FilterScope action="/prices/evolution">
      <FilterForm label="Filtros" submitLabel="Aplicar">
        <ZonePicker name="zone" label="Zonas" options={options} selected={selected} max={max} />
        <Segmented
          name="measure"
          legend="Indicador"
          value="sale_eur_m2"
          options={[
            { value: "sale_eur_m2", label: "Compraventa" },
            { value: "rent_eur_m2", label: "Alquiler" },
          ]}
        />
      </FilterForm>
    </FilterScope>,
  );
}

describe("ZonePicker", () => {
  beforeEach(() => push.mockClear());
  afterEach(cleanup);

  it("filters options ignoring accents and adds the active one with Enter", () => {
    setup();
    const input = screen.getByRole("combobox", { name: "Zonas" });
    fireEvent.change(input, { target: { value: "andalucia" } });
    expect(input).toHaveAttribute("aria-expanded", "true");
    const opts = screen.getAllByRole("option");
    expect(opts).toHaveLength(1);
    expect(opts[0]).toHaveTextContent("Andalucía");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/prices/evolution?zone=ES&zone=CA01&measure=sale_eur_m2", {
      scroll: false,
    });
  });

  it("moves the active option with the arrow keys (aria-activedescendant)", () => {
    setup();
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    const active = input.getAttribute("aria-activedescendant");
    expect(active).toBeTruthy();
    expect(document.getElementById(active!)).toHaveAttribute("aria-selected", "true");
    expect(document.getElementById(active!)).toHaveTextContent("Madrid");
  });

  it("does not offer zones that are already selected", () => {
    setup();
    fireEvent.focus(screen.getByRole("combobox"));
    expect(screen.queryByRole("option", { name: /España/ })).toBeNull();
  });

  it("removes a zone with its chip button and keeps at least one", () => {
    setup([options[0], options[1]]);
    fireEvent.click(screen.getByRole("button", { name: "Quitar Comunidad de Madrid" }));
    expect(push).toHaveBeenCalledWith("/prices/evolution?zone=ES&measure=sale_eur_m2", {
      scroll: false,
    });
    expect(screen.getByRole("button", { name: "Quitar España" })).toBeDisabled();
  });

  it("stops offering options when the maximum is reached", () => {
    setup([options[0], options[1]], 2);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).toHaveAttribute("placeholder", "Máximo de 2 zonas alcanzado");
  });

  it("submits other filters on change", () => {
    setup();
    fireEvent.click(screen.getByRole("radio", { name: "Alquiler" }));
    expect(push).toHaveBeenCalledWith("/prices/evolution?zone=ES&measure=rent_eur_m2", {
      scroll: false,
    });
  });
});

describe("FilterFormPlaceholder", () => {
  afterEach(cleanup);

  it("paints the same controls but keeps them inert and out of the accessibility tree", () => {
    const { container } = renderWithIntl(
      <FilterFormPlaceholder>
        <ZonePickerPlaceholder label="Zonas" />
        <Segmented
          name="measure"
          legend="Indicador"
          value="sale_eur_m2"
          options={[{ value: "sale_eur_m2", label: "Compraventa" }]}
        />
      </FilterFormPlaceholder>,
    );
    const shell = container.firstElementChild as HTMLElement;
    expect(shell).toHaveAttribute("inert");
    expect(shell).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("form")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(container.querySelector("input[type=text]")).toBeDisabled();
  });
});
