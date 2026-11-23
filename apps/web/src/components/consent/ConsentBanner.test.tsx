import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { ConsentBanner } from "./ConsentBanner";
import { ConsentPreferencesButton } from "./ConsentPreferencesButton";
import {
  CONSENT_KEY,
  CONSENT_MAX_AGE_MS,
  readConsent,
  resetConsentStoreForTests,
} from "./consentStore";

const UMAMI = 'script[src="https://cloud.umami.is/script.js"]';

// Recent Node versions ship a global `localStorage` that shadows jsdom's; use a deterministic in-memory one.
const memory = new Map<string, string>();
const storage = {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memory.set(k, v);
  },
  removeItem: (k: string) => {
    memory.delete(k);
  },
  clear: () => memory.clear(),
};
Object.defineProperty(window, "localStorage", { value: storage, configurable: true });
Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });

describe("ConsentBanner", () => {
  beforeEach(() => {
    localStorage.clear();
    resetConsentStoreForTests();
    document.head.querySelectorAll(UMAMI).forEach((s) => s.remove());
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("shows accept and reject with equal prominence and links to the privacy notice", () => {
    renderWithIntl(<ConsentBanner websiteId="site-123" />);
    const region = screen.getByRole("region", { name: "¿Nos dejas medir las visitas?" });
    const accept = screen.getByRole("button", { name: "Aceptar" });
    const reject = screen.getByRole("button", { name: "Rechazar" });
    expect(region).toBeInTheDocument();
    expect(accept.className).toBe(reject.className);
    expect(screen.getByRole("link", { name: /Privacidad/ })).toHaveAttribute(
      "href",
      "/privacy#cookies",
    );
    expect(document.querySelector(UMAMI)).toBeNull();
  });

  it("loads Umami only after accepting and remembers the choice", () => {
    renderWithIntl(<ConsentBanner websiteId="site-123" />);
    fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
    expect(screen.queryByRole("region")).toBeNull();
    const script = document.querySelector<HTMLScriptElement>(UMAMI);
    expect(script?.dataset.websiteId).toBe("site-123");
    expect(readConsent()).toBe("granted");
  });

  it("reserves its height as scroll padding while open so focus is never hidden behind it", () => {
    renderWithIntl(<ConsentBanner />);
    expect(document.documentElement.style.scrollPaddingBottom).toMatch(/px$/);
    fireEvent.click(screen.getByRole("button", { name: "Rechazar" }));
    expect(document.documentElement.style.scrollPaddingBottom).toBe("");
  });

  it("does not load analytics when rejected", () => {
    renderWithIntl(<ConsentBanner websiteId="site-123" />);
    fireEvent.click(screen.getByRole("button", { name: "Rechazar" }));
    expect(screen.queryByRole("region")).toBeNull();
    expect(document.querySelector(UMAMI)).toBeNull();
    expect(readConsent()).toBe("denied");
  });

  it("asks again when the stored choice is older than 6 months", () => {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ choice: "granted", at: Date.now() - CONSENT_MAX_AGE_MS - 1000 }),
    );
    expect(readConsent()).toBe("pending");
  });

  it("can be reopened from the footer preferences button", () => {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice: "denied", at: Date.now() }));
    renderWithIntl(
      <>
        <ConsentPreferencesButton />
        <ConsentBanner />
      </>,
    );
    expect(screen.queryByRole("region")).toBeNull();
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Preferencias de cookies" }));
    });
    expect(screen.getByRole("region")).toHaveFocus();
  });
});
