"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import type { GeoZone } from "@viviendaencrisis/shared";
import { Input } from "@/components/ui/Field";
import { searchZones } from "@/lib/maps/data";
import styles from "./MunicipalityCombobox.module.css";

interface Props {
  onSelect: (zone: GeoZone) => void;
  /** Injected in tests; defaults to GET /api/geo?level=municipality&q= */
  search?: (q: string, signal: AbortSignal) => Promise<GeoZone[]>;
}

type Results = { q: string; items: GeoZone[]; error: boolean };

/** WAI-ARIA 1.2 combobox (list autocomplete) over the municipality search endpoint, debounced. */
export function MunicipalityCombobox({ onSelect, search = searchZones }: Props) {
  const t = useTranslations("maps.explorer.search");
  const id = useId();
  const listId = `${id}-list`;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [results, setResults] = useState<Results | null>(null);
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      search(q, ctrl.signal).then(
        (items) => setResults({ q, items: items.slice(0, 12), error: false }),
        () => !ctrl.signal.aborted && setResults({ q, items: [], error: true }),
      );
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, search]);

  const current = results?.q === q && q.length >= 2 ? results : null;
  const items = current?.items ?? [];
  const expanded = open && q.length >= 2;

  const choose = (zone: GeoZone) => {
    setQuery(zone.name);
    setOpen(false);
    setActive(-1);
    onSelect(zone);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (items.length ? (a + 1) % items.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => {
        if (!items.length) return -1;
        return a <= 0 ? items.length - 1 : a - 1;
      });
    } else if (e.key === "Enter") {
      // Enter picks the highlighted option, or the only result when nothing is highlighted
      let pick: GeoZone | undefined;
      if (active >= 0) pick = items[active];
      else if (items.length === 1) pick = items[0];
      if (expanded && pick !== undefined) {
        e.preventDefault();
        choose(pick);
      }
    } else if (e.key === "Escape") {
      if (expanded) setOpen(false);
      else setQuery("");
      setActive(-1);
    }
  };

  let status = "";
  if (expanded) {
    if (!current) status = t("searching");
    else if (current.error) status = t("error");
    else status = items.length ? t("results", { count: items.length }) : t("noResults");
  } else if (open && q.length > 0) status = t("minChars");

  return (
    <div className={styles.combo}>
      <label htmlFor={`${id}-input`} className={styles.label}>
        {t("label")}
      </label>
      <div className={styles.field}>
        <Input
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded && items.length > 0}
          aria-controls={listId}
          aria-activedescendant={expanded && active >= 0 ? `${id}-opt-${active}` : undefined}
          aria-describedby={`${id}-status`}
          value={query}
          placeholder={t("placeholder")}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
        <ul
          id={listId}
          role="listbox"
          aria-label={t("listLabel")}
          className={styles.list}
          hidden={!expanded || items.length === 0}
        >
          {items.map((z, i) => (
            <li
              key={z.code}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={styles.option}
              // mousedown keeps focus in the input (blur would close the list before click)
              onMouseDown={(e) => {
                e.preventDefault();
                choose(z);
              }}
              onMouseEnter={() => setActive(i)}
            >
              <span>{z.name}</span>
              <span className={styles.code}>{z.code}</span>
            </li>
          ))}
        </ul>
      </div>
      <p id={`${id}-status`} className={styles.status} aria-live="polite">
        {status}
      </p>
    </div>
  );
}
