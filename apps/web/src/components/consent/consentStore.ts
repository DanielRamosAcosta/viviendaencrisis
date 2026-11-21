/**
 * Analytics consent stored in localStorage for 6 months (AEPD guidance: renew consent at most every 24 months;
 * we ask again after 6). Tiny external store for useSyncExternalStore.
 */
export type ConsentChoice = "granted" | "denied";
export type ConsentState = ConsentChoice | "pending";

export const CONSENT_KEY = "vec-consent";
export const CONSENT_MAX_AGE_MS = 182 * 24 * 60 * 60 * 1000;
const CHANGE_EVENT = "vec-consent-change";

interface Stored {
  choice: ConsentChoice;
  at: number;
}

let reopened = false;

export function readConsent(now = Date.now()): ConsentState {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return "pending";
    const stored = JSON.parse(raw) as Partial<Stored>;
    if (
      (stored.choice !== "granted" && stored.choice !== "denied") ||
      now - (stored.at ?? 0) > CONSENT_MAX_AGE_MS
    ) {
      return "pending";
    }
    return stored.choice;
  } catch {
    return "pending";
  }
}

const emit = () => window.dispatchEvent(new Event(CHANGE_EVENT));

export function saveConsent(choice: ConsentChoice) {
  try {
    window.localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ choice, at: Date.now() } satisfies Stored),
    );
  } catch {
    // Storage blocked: the choice applies to this page view only.
  }
  reopened = false;
  memoryChoice = choice;
  emit();
}

/** Show the banner again (footer "Preferencias de cookies"). */
export function reopenConsent() {
  reopened = true;
  emit();
}

let memoryChoice: ConsentChoice | null = null;

export interface ConsentSnapshot {
  state: ConsentState;
  open: boolean;
}

let lastKey = "";
let lastSnapshot: ConsentSnapshot = { state: "pending", open: false };

export function getSnapshot(): ConsentSnapshot {
  const stored = readConsent();
  const state: ConsentState = stored === "pending" && memoryChoice ? memoryChoice : stored;
  const open = reopened || state === "pending";
  const key = `${state}|${open}`;
  if (key !== lastKey) {
    lastKey = key;
    lastSnapshot = { state, open };
  }
  return lastSnapshot;
}

const SERVER_SNAPSHOT: ConsentSnapshot = { state: "pending", open: false };
export const getServerSnapshot = () => SERVER_SNAPSHOT;

export function subscribe(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === CONSENT_KEY) callback();
  };
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

/** Test helper: reset module state. */
export function resetConsentStoreForTests() {
  reopened = false;
  memoryChoice = null;
  lastKey = "";
}
