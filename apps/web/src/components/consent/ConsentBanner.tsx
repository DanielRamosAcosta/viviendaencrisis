"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { getServerSnapshot, getSnapshot, saveConsent, subscribe } from "./consentStore";
import styles from "./ConsentBanner.module.css";

const UMAMI_SRC = "https://cloud.umami.is/script.js";

/** Inject the Umami script once. Only called after explicit consent. */
function loadUmami(websiteId: string | undefined) {
  if (!websiteId || document.querySelector(`script[src="${UMAMI_SRC}"]`)) return;
  const s = document.createElement("script");
  s.src = UMAMI_SRC;
  s.defer = true;
  s.dataset.websiteId = websiteId;
  document.head.appendChild(s);
}

/**
 * Non-blocking consent banner (no modal, page stays usable). Accept and reject are equally prominent.
 * Analytics (Umami) loads only after "Aceptar"; the choice lasts 6 months and can be changed from the footer.
 */
export function ConsentBanner({ websiteId }: { websiteId?: string }) {
  const t = useTranslations("consent");
  const { state, open } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const titleId = useId();
  const regionRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (state === "granted") loadUmami(websiteId);
  }, [state, websiteId]);

  // When reopened from the footer, move focus into the banner so keyboard users land on it.
  useEffect(() => {
    if (open && !wasOpen.current && state !== "pending") regionRef.current?.focus();
    wasOpen.current = open;
  }, [open, state]);

  // The fixed banner must not hide the focused element (WCAG 2.4.11): reserve its height as scroll padding.
  useEffect(() => {
    const el = regionRef.current;
    if (!open || !el) return;
    const root = document.documentElement;
    const sync = () => {
      root.style.scrollPaddingBottom = `${el.offsetHeight}px`;
    };
    sync();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
    observer?.observe(el);
    return () => {
      observer?.disconnect();
      root.style.scrollPaddingBottom = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <section
      ref={regionRef}
      className={`${styles.banner} vt-consent-banner`}
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      <div className={`container ${styles.inner}`}>
        <div className={styles.text}>
          <h2 id={titleId} className={styles.title}>
            {t("title")}
          </h2>
          <p>
            {t("body")} <Link href="/privacy#cookies">{t("more")}</Link>
          </p>
        </div>
        <div className={styles.actions}>
          <Button variant="outline" className={styles.choice} onClick={() => saveConsent("denied")}>
            {t("reject")}
          </Button>
          <Button
            variant="outline"
            className={styles.choice}
            onClick={() => saveConsent("granted")}
          >
            {t("accept")}
          </Button>
        </div>
      </div>
    </section>
  );
}
