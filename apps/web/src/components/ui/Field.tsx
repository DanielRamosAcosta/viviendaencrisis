import { useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import styles from "./Field.module.css";

/** Props a Field hands to its control so label, hint and error are announced together. */
export interface FieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  required?: boolean;
}

export interface FieldProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  /** Render prop receiving the wiring props for the control (`<Input {...control} />`). */
  children: (control: FieldControlProps) => ReactNode;
  className?: string;
}

/** Ids used by a Field for its hint and error, exported for tests and custom controls. */
export const fieldIds = (id: string) => ({ hint: `${id}-hint`, error: `${id}-error` });

/** Label + control + hint + error, with `aria-describedby` / `aria-invalid` wired automatically. */
export function Field({ id, label, hint, error, required, children, className }: FieldProps) {
  const t = useTranslations("ui");
  const ids = fieldIds(id);
  const describedBy =
    [hint ? ids.hint : null, error ? ids.error : null].filter(Boolean).join(" ") || undefined;
  return (
    <div
      className={[styles.field, error ? styles.invalid : null, className].filter(Boolean).join(" ")}
    >
      <label htmlFor={id} className={styles.label}>
        {label}
        {required ? <span className={styles.required}> ({t("required")})</span> : null}
      </label>
      {hint ? (
        <p id={ids.hint} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        required,
      })}
      {error ? (
        <p id={ids.error} className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input {...props} className={[styles.control, className].filter(Boolean).join(" ")} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      {...props}
      className={[styles.control, styles.textarea, className].filter(Boolean).join(" ")}
    />
  );
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select
      {...props}
      className={[styles.control, styles.select, className].filter(Boolean).join(" ")}
    >
      {children}
    </select>
  );
}

/** Checkbox or radio with its label to the right. */
export function Choice({
  label,
  className,
  type = "checkbox",
  ...props
}: Omit<ComponentProps<"input">, "type"> & { type?: "checkbox" | "radio"; label: ReactNode }) {
  return (
    <label className={[styles.choice, className].filter(Boolean).join(" ")}>
      <input {...props} type={type} />
      <span>{label}</span>
    </label>
  );
}

/** Groups related choices under a legend. */
export function Fieldset({
  legend,
  children,
  className,
}: {
  legend: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <fieldset className={[styles.fieldset, className].filter(Boolean).join(" ")}>
      <legend className={styles.label}>{legend}</legend>
      {children}
    </fieldset>
  );
}
