import { nameKeys } from "./normalize.js";

/** INE codes of the regions (comunidades and ciudades autónomas) with official names and aliases. */
export const REGIONS: { ine: string; name: string; aliases: string[] }[] = [
  { ine: "01", name: "Andalucía", aliases: [] },
  { ine: "02", name: "Aragón", aliases: [] },
  {
    ine: "03",
    name: "Asturias, Principado de",
    aliases: ["Principado de Asturias", "Asturias", "Asturias (Principado de )"],
  },
  { ine: "04", name: "Balears, Illes", aliases: ["Illes Balears", "Balears (Illes)", "Baleares"] },
  { ine: "05", name: "Canarias", aliases: [] },
  { ine: "06", name: "Cantabria", aliases: [] },
  { ine: "07", name: "Castilla y León", aliases: [] },
  { ine: "08", name: "Castilla - La Mancha", aliases: ["Castilla-La Mancha"] },
  { ine: "09", name: "Cataluña", aliases: ["Catalunya"] },
  { ine: "10", name: "Comunitat Valenciana", aliases: ["Comunidad Valenciana"] },
  { ine: "11", name: "Extremadura", aliases: [] },
  { ine: "12", name: "Galicia", aliases: [] },
  {
    ine: "13",
    name: "Madrid, Comunidad de",
    aliases: ["Comunidad de Madrid", "Madrid (Comunidad de)"],
  },
  { ine: "14", name: "Murcia, Región de", aliases: ["Región de Murcia", "Murcia (Región de)"] },
  {
    ine: "15",
    name: "Navarra, Comunidad Foral de",
    aliases: [
      "Comunidad Foral de Navarra",
      "Navarra (Comunidad Foral de)",
      "Navarra (Com. Foral de)",
    ],
  },
  { ine: "16", name: "País Vasco", aliases: ["Euskadi"] },
  { ine: "17", name: "Rioja, La", aliases: ["La Rioja", "Rioja (La)"] },
  { ine: "18", name: "Ceuta", aliases: [] },
  { ine: "19", name: "Melilla", aliases: [] },
];

/** INE province codes -> name and region INE code. */
export const PROVINCES: { code: string; name: string; region: string; aliases?: string[] }[] = [
  { code: "01", name: "Araba/Álava", region: "16", aliases: ["Alava"] },
  { code: "02", name: "Albacete", region: "08" },
  { code: "03", name: "Alicante/Alacant", region: "10" },
  { code: "04", name: "Almería", region: "01" },
  { code: "05", name: "Ávila", region: "07" },
  { code: "06", name: "Badajoz", region: "11" },
  { code: "07", name: "Balears, Illes", region: "04", aliases: ["Illes Balears"] },
  { code: "08", name: "Barcelona", region: "09" },
  { code: "09", name: "Burgos", region: "07" },
  { code: "10", name: "Cáceres", region: "11" },
  { code: "11", name: "Cádiz", region: "01" },
  { code: "12", name: "Castellón/Castelló", region: "10" },
  { code: "13", name: "Ciudad Real", region: "08" },
  { code: "14", name: "Córdoba", region: "01" },
  { code: "15", name: "Coruña, A", region: "12", aliases: ["A Coruña", "La Coruña"] },
  { code: "16", name: "Cuenca", region: "08" },
  { code: "17", name: "Girona", region: "09", aliases: ["Gerona"] },
  { code: "18", name: "Granada", region: "01" },
  { code: "19", name: "Guadalajara", region: "08" },
  { code: "20", name: "Gipuzkoa", region: "16", aliases: ["Guipúzcoa"] },
  { code: "21", name: "Huelva", region: "01" },
  { code: "22", name: "Huesca", region: "02" },
  { code: "23", name: "Jaén", region: "01" },
  { code: "24", name: "León", region: "07" },
  { code: "25", name: "Lleida", region: "09", aliases: ["Lérida"] },
  { code: "26", name: "Rioja, La", region: "17" },
  { code: "27", name: "Lugo", region: "12" },
  { code: "28", name: "Madrid", region: "13" },
  { code: "29", name: "Málaga", region: "01" },
  { code: "30", name: "Murcia", region: "14" },
  { code: "31", name: "Navarra", region: "15" },
  { code: "32", name: "Ourense", region: "12", aliases: ["Orense"] },
  { code: "33", name: "Asturias", region: "03" },
  { code: "34", name: "Palencia", region: "07" },
  { code: "35", name: "Palmas, Las", region: "05" },
  { code: "36", name: "Pontevedra", region: "12" },
  { code: "37", name: "Salamanca", region: "07" },
  { code: "38", name: "Santa Cruz de Tenerife", region: "05" },
  { code: "39", name: "Cantabria", region: "06" },
  { code: "40", name: "Segovia", region: "07" },
  { code: "41", name: "Sevilla", region: "01" },
  { code: "42", name: "Soria", region: "07" },
  { code: "43", name: "Tarragona", region: "09" },
  { code: "44", name: "Teruel", region: "02" },
  { code: "45", name: "Toledo", region: "08" },
  { code: "46", name: "Valencia/València", region: "10" },
  { code: "47", name: "Valladolid", region: "07" },
  { code: "48", name: "Bizkaia", region: "16", aliases: ["Vizcaya"] },
  { code: "49", name: "Zamora", region: "07" },
  { code: "50", name: "Zaragoza", region: "02" },
  { code: "51", name: "Ceuta", region: "18" },
  { code: "52", name: "Melilla", region: "19" },
];

/** Regions made of a single province: the region territory equals the province territory. */
export const SINGLE_PROVINCE_REGIONS: Record<string, string> = Object.fromEntries(
  REGIONS.map((c) => [c.ine, PROVINCES.filter((p) => p.region === c.ine)])
    .filter(([, ps]) => (ps as unknown[]).length === 1)
    .map(([ine, ps]) => [ine as string, (ps as { code: string }[])[0].code]),
);

const regionByKey = new Map<string, string>();
for (const c of REGIONS)
  for (const n of [c.name, ...c.aliases]) for (const k of nameKeys(n)) regionByKey.set(k, c.ine);

const provinceByKey = new Map<string, string>();
for (const p of PROVINCES)
  for (const n of [p.name, ...(p.aliases ?? [])])
    for (const k of nameKeys(n)) provinceByKey.set(k, p.code);

/** Region INE code from a (free-form) name, or null. */
export function regionByName(name: string): string | null {
  for (const k of nameKeys(name)) {
    const hit = regionByKey.get(k);
    if (hit) return hit;
  }
  return null;
}

/** Province code from a (free-form) name, or null. */
export function provinceByName(name: string): string | null {
  for (const k of nameKeys(name)) {
    const hit = provinceByKey.get(k);
    if (hit) return hit;
  }
  return null;
}

/** Contract code of the region a province belongs to. */
export function provinceParent(code: string): string {
  const p = PROVINCES.find((x) => x.code === code);
  if (!p) throw new Error(`Unknown province ${code}`);
  return `CA${p.region}`;
}
