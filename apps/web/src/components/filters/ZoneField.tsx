import type { GeoZone } from "@viviendaencrisis/shared";
import { searchMunicipalities, type ZoneOption } from "@/lib/charts/actions";
import { MAX_ZONES } from "@/lib/charts/params";
import { pickerOptions } from "@/lib/charts/zones";
import { ZonePicker } from "./ZonePicker";

interface Props {
  label: string;
  /** Zones offered without searching (country, regions, provinces). */
  known: GeoZone[];
  selected: ZoneOption[];
}

/** The `zone` URL param as a ZonePicker: local options plus server-side municipality search. */
export function ZoneField({ label, known, selected }: Props) {
  return (
    <ZonePicker
      name="zone"
      label={label}
      options={pickerOptions(known)}
      selected={selected}
      max={MAX_ZONES}
      search={searchMunicipalities}
    />
  );
}
