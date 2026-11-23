import { isRegionCode } from "./regionFacts";

/** Region chosen in "¿Dónde vives?", kept only in this browser (a preference the visitor asked for). */
const REGION_KEY = "vec-region";
const EVENT = "vec-region-change";
/** Fallback when storage is blocked, so the choice still applies to this visit. */
let memory: string | null = null;

export function readRegion(): string | null {
  try {
    const v = localStorage.getItem(REGION_KEY);
    return isRegionCode(v) ? v : memory;
  } catch {
    return memory;
  }
}

export function saveRegion(code: string) {
  memory = code;
  try {
    localStorage.setItem(REGION_KEY, code);
  } catch {
    // Storage blocked (private mode, policies): `memory` keeps the choice for this visit.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeRegion(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export const getServerRegion = () => null;
