"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import styles from "./Filters.module.css";

interface FilterContextValue {
  /** Serializes the filter form into the URL (shareable, back-button friendly). */
  submit: () => void;
  pending: boolean;
  formRef: React.RefObject<HTMLFormElement | null>;
  action: string;
}

const FilterContext = createContext<FilterContextValue | null>(null);

export const useFilters = () => {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error("useFilters must be used inside <FilterScope>");
  return ctx;
};

/** Shares the pending navigation state between the filter form and the results it refreshes. */
export function FilterScope({ action, children }: { action: string; children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const submit = useCallback(() => {
    const form = formRef.current;
    if (!form) return;
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(form))
      if (typeof v === "string" && v !== "") params.append(k, v);
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${action}?${qs}` : action, { scroll: false }));
  }, [action, router]);

  const value = useMemo(() => ({ submit, pending, formRef, action }), [submit, pending, action]);
  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}

/**
 * GET form: works without JavaScript (submit button in <noscript>); with JS every change
 * navigates client-side immediately. Text inputs opt out with `data-manual-submit`.
 */
export function FilterForm({
  label,
  submitLabel,
  children,
}: {
  label: string;
  submitLabel: string;
  children: ReactNode;
}) {
  const { submit, pending, formRef, action } = useFilters();
  return (
    <form
      ref={formRef}
      action={action}
      method="get"
      aria-label={label}
      className={styles.form}
      data-pending={pending || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onChange={(e) => {
        const target = e.target as HTMLElement;
        if (!target.closest("[data-manual-submit]")) submit();
      }}
    >
      {children}
      <noscript>
        <button type="submit" className={styles.submit}>
          {submitLabel}
        </button>
      </noscript>
    </form>
  );
}

/**
 * Static-shell stand-in for a FilterForm while its Suspense boundary reads the URL: the same frame
 * and controls (so the swap causes no layout shift), inert and hidden from assistive technology.
 */
export function FilterFormPlaceholder({ children }: { children: ReactNode }) {
  return (
    <div className={styles.form} inert aria-hidden="true" data-placeholder>
      {children}
    </div>
  );
}

/** Carries params owned by another form on the same page, so submitting this one keeps them in the URL. */
export function HiddenParams({
  params,
}: {
  params: Record<string, string | string[] | undefined>;
}) {
  return Object.entries(params).flatMap(([name, v]) =>
    (typeof v === "string" ? [v] : (v ?? [])).map((value, i) => (
      <input key={`${name}-${i}`} type="hidden" name={name} value={value} />
    )),
  );
}

/** Wraps results: dims them and sets aria-busy while the new URL renders on the server. */
export function PendingArea({ children }: { children: ReactNode }) {
  const { pending } = useFilters();
  return (
    <div className={styles.pendingArea} aria-busy={pending} data-pending={pending || undefined}>
      {children}
    </div>
  );
}
