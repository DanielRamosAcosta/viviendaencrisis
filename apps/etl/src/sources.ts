/** Catalogue of raw downloads. File names are relative to data/raw/. */
export interface RawSource {
  id: string;
  file: string;
  url: string;
  description: string;
}

const INE = "https://servicios.ine.es/wstempus/js/ES";
const MIVAU_BULLETIN = "https://cdn.transportes.gob.es/estadistica/BoletinOnline2";
const MIVAU_SERPAVI = "https://cdn.mivau.gob.es/portal-web-mivau/vivienda/serpavi";

export const RAW_SOURCES: RawSource[] = [
  {
    id: "mivau-valor-tasado",
    file: "mivau/35101000.xls",
    url: `${MIVAU_BULLETIN}/35101000.xls`,
    description:
      "MIVAU – mean appraised value of free-market housing by region and province (€/m², quarterly)",
  },
  {
    id: "mivau-valor-tasado-municipios",
    file: "mivau/35103500.xls",
    url: `${MIVAU_BULLETIN}/35103500.xls`,
    description:
      "MIVAU – mean appraised value of free-market housing, municipalities > 25,000 inhabitants (€/m², quarterly)",
  },
  {
    id: "serpavi",
    file: "mivau/serpavi_2011-2024.xlsx",
    url: `${MIVAU_SERPAVI}/2026-03_09_bd_SERPAVI_2011-2024%20-%20DEFINITIVO%20WEB_v2.xlsx`,
    description: "MIVAU – SERPAVI, state rent price reference system 2011-2024",
  },
  {
    id: "ine-ipv-25171",
    file: "ine/ipv_25171.json",
    url: `${INE}/DATOS_TABLA/25171?tip=AM&nult=200`,
    description: "INE – IPV house price index by region: general, new and second-hand (base 2015)",
  },
  {
    id: "ine-adrh-53689",
    file: "ine/adrh_53689.json",
    url: `${INE}/DATOS_TABLA/53689?tip=AM&nult=30`,
    description: "INE – ADRH household income atlas (Spain, regions, provinces)",
  },
  {
    id: "ine-ipc-50913",
    file: "ine/ipc_50913.json",
    url: `${INE}/DATOS_TABLA/50913?tip=AM&nult=204&tv=762:304092&tv=3:83`,
    description: "INE – CPI general index by region and Spain, monthly (base 2021)",
  },
  {
    id: "ine-census-regions-2853",
    file: "ine/census_regions_2853.json",
    url: `${INE}/DATOS_TABLA/2853?tip=AM&nult=1&tv=18:451`,
    description: "INE – municipal register: population by region (both sexes)",
  },
  {
    id: "ine-census-provinces-2852",
    file: "ine/census_provinces_2852.json",
    url: `${INE}/DATOS_TABLA/2852?tip=AM&nult=1&tv=18:451`,
    description: "INE – municipal register: population by province (both sexes)",
  },
  {
    id: "ine-census-municipalities-29005",
    file: "ine/census_municipalities_29005.json",
    url: `${INE}/DATOS_TABLA/29005?tip=AM&nult=1&tv=18:451`,
    description: "INE – official municipal register figures by municipality (both sexes)",
  },
  {
    id: "ign-municipalities",
    file: "ign/EGRN_Municipios_WM_20201021.zip",
    url: `${MIVAU_SERPAVI}/EGRN_Municipios_WM_20201021.zip`,
    description:
      "IGN – municipal boundaries (EGRN, 2020-10-21 edition), Web Mercator shapefile redistributed by MIVAU",
  },
];

export function rawSource(id: string): RawSource {
  const s = RAW_SOURCES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown raw source ${id}`);
  return s;
}
