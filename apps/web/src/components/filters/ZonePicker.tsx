"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import type { ZoneOption } from "@/lib/charts/actions";
import { MAX_ZONES } from "@/lib/charts/params";
import { useFilters } from "./FilterForm";
import styles from "./Filters.module.css";

interface Props {
  /** Form field name; one hidden input per selected zone. */
  name: string;
  label: string;
  /** Zones offered without searching (country, regions, provinces). */
  options: ZoneOption[];
  selected: ZoneOption[];
  max: number;
  min?: number;
  /** Remote search (municipalities). Injected so the picker stays testable. */
  search?: (q: string) => Promise<ZoneOption[]>;
}

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Same footprint as a ZonePicker (one row of chips, input and hint) for static-shell placeholders. */
export function ZonePickerPlaceholder({
  label,
  max = MAX_ZONES,
  local = false,
}: {
  label: string;
  max?: number;
  /** Mirrors a picker without remote search (different placeholder and hint). */
  local?: boolean;
}) {
  const t = useTranslations("filters");
  return (
    <div className={styles.picker}>
      <span className={styles.label}>{label}</span>
      <ul className={styles.chips}>
        <li className={`${styles.chip} ${styles.chipGhost}`} />
      </ul>
      <div className={styles.comboWrap}>
        <input
          type="text"
          className={styles.input}
          placeholder={t(local ? "placeholderLocal" : "placeholder")}
          disabled
        />
      </div>
      <p className={styles.hint}>{t(local ? "hintLocal" : "hint", { max })}</p>
    </div>
  );
}

/**
 * Multi-select combobox (WAI-ARIA 1.2 combobox + listbox pattern): type to filter, arrows to move,
 * Enter to add, Escape to close. Selected zones are removable chips; each change updates the URL.
 */
export function ZonePicker({
  name,
  label,
  options,
  selected: selectedProp,
  max,
  min = 1,
  search,
}: Props) {
  const t = useTranslations("filters");
  const { submit } = useFilters();
  const id = useId();
  const inputId = `${id}-input`;
  const [selected, setSelected] = useState(selectedProp);
  const propKey = selectedProp.map((z) => z.code).join(",");
  const [from, setFrom] = useState(propKey);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [remote, setRemote] = useState<ZoneOption[]>([]);
  const [announcement, setAnnouncement] = useState("");

  // Follow the URL (back/forward) without remounting.
  if (from !== propKey) {
    setFrom(propKey);
    setSelected(selectedProp);
  }

  useEffect(() => {
    if (!search || query.trim().length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void search(query).then((r) => {
        if (!cancelled) setRemote(r);
      });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, search]);

  const selectedCodes = useMemo(() => new Set(selected.map((z) => z.code)), [selected]);
  const results = useMemo(() => {
    const q = normalize(query.trim());
    const local = options.filter((o) => !q || normalize(o.name).includes(q));
    const extra = q.length >= 2 ? remote.filter((r) => normalize(r.name).includes(q)) : [];
    // de-duplicate by code (a remote result can repeat a local one) and hide selected zones
    const unique = new Map([...local, ...extra].map((o) => [o.code, o]));
    return [...unique.values()].filter((o) => !selectedCodes.has(o.code)).slice(0, 30);
  }, [options, remote, query, selectedCodes]);

  const full = selected.length >= max;
  const listId = `${id}-list`;
  const hintId = `${id}-hint`;
  const showList = open && !full && results.length > 0;
  const activeIndex = Math.min(active, results.length - 1);
  // without remote search only the local zones (no municipalities) can be picked
  const searchHint = search ? t("placeholder") : t("placeholderLocal");

  const commit = (next: ZoneOption[], message: string) => {
    flushSync(() => {
      setSelected(next);
      setAnnouncement(message);
    });
    submit();
  };

  const add = (zone: ZoneOption) => {
    if (full) return;
    setQuery("");
    setOpen(false);
    setActive(0);
    commit([...selected, zone], t("added", { name: zone.name }));
    document.getElementById(inputId)?.focus();
  };

  const remove = (zone: ZoneOption) => {
    if (selected.length <= min) return;
    commit(
      selected.filter((z) => z.code !== zone.code),
      t("removed", { name: zone.name }),
    );
    document.getElementById(inputId)?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (showList && results[activeIndex]) add(results[activeIndex]);
    } else if (e.key === "Escape") {
      if (open) setOpen(false);
      else setQuery("");
    }
  };

  return (
    <div className={styles.picker} data-manual-submit>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <ul className={styles.chips} aria-label={t("selected")}>
        {selected.map((z) => (
          <li key={z.code} className={styles.chip}>
            <input type="hidden" name={name} value={z.code} />
            <span>{z.name}</span>
            <button
              type="button"
              className={styles.chipRemove}
              onClick={() => remove(z)}
              disabled={selected.length <= min}
              aria-label={t("remove", { name: z.name })}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                <path d="M1 1 L11 11 M11 1 L1 11" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.comboWrap}>
        <input
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          className={styles.input}
          placeholder={full ? t("full", { max }) : searchHint}
          readOnly={full}
          value={query}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-describedby={hintId}
          aria-activedescendant={
            showList && results[activeIndex] ? `${id}-opt-${results[activeIndex].code}` : undefined
          }
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          // a scrollable list is a Tab stop in Chromium: it would steal focus, then hide on blur
          tabIndex={-1}
          className={styles.listbox}
          hidden={!showList}
        >
          {showList &&
            results.map((o, i) => (
              <li
                key={o.code}
                id={`${id}-opt-${o.code}`}
                role="option"
                aria-selected={i === activeIndex}
                className={styles.option}
                data-active={i === activeIndex || undefined}
                // mousedown keeps focus in the input (blur would close the list before click)
                onMouseDown={(e) => {
                  e.preventDefault();
                  add(o);
                }}
                onMouseEnter={() => setActive(i)}
              >
                <span>{o.name}</span>
                <span className={styles.optionLevel}>{t(`levels.${o.level}`)}</span>
              </li>
            ))}
        </ul>
      </div>
      <p id={hintId} className={styles.hint}>
        {search ? t("hint", { max }) : t("hintLocal", { max })}
      </p>
      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
