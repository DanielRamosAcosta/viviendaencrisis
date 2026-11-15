"use client";

import { useState } from "react";
import { Select } from "@/components/ui/Field";
import styles from "./Filters.module.css";

/** Local state that follows the server value when the URL changes (back/forward), without remounting. */
function useSyncedValue(value: string) {
  const [state, setState] = useState({ value, from: value });
  const stale = state.from !== value;
  if (stale) setState({ value, from: value });
  return [stale ? value : state.value, (v: string) => setState({ value: v, from: value })] as const;
}

interface FieldOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SegmentedProps {
  name: string;
  legend: string;
  options: FieldOption[];
  value: string;
}

/** Radio group styled as a segmented control: native keyboard support (arrow keys), no JS needed. */
export function Segmented({ name, legend, options, value }: SegmentedProps) {
  const [current, setCurrent] = useSyncedValue(value);
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.label}>{legend}</legend>
      <div className={styles.segmented}>
        {options.map((o) => (
          <label
            key={o.value}
            className={styles.segment}
            data-disabled={o.disabled ? true : undefined}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={o.value === current}
              disabled={o.disabled}
              onChange={() => setCurrent(o.value)}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface SelectProps {
  id: string;
  name: string;
  label: string;
  options: FieldOption[];
  value: string;
}

export function SelectField({ id, name, label, options, value }: SelectProps) {
  const [current, setCurrent] = useSyncedValue(value);
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <Select id={id} name={name} value={current} onChange={(e) => setCurrent(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
