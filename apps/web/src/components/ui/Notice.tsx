import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import styles from "./Notice.module.css";

export type NoticeTone = "info" | "success" | "warning" | "error";

export interface NoticeProps {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  /**
   * Announce to screen readers when it appears: `polite` → role="status", `assertive` → role="alert".
   * Leave undefined for static notices present on page load.
   */
  live?: "polite" | "assertive";
  className?: string;
}

/** Inline message block (alert, info, empty/error states). Tone is conveyed by text and icon, not only colour. */
export function Notice({ tone = "info", title, children, live, className }: NoticeProps) {
  const t = useTranslations("ui.notice");
  const role = live === "assertive" ? "alert" : live === "polite" ? "status" : undefined;
  return (
    <div role={role} className={[styles.notice, styles[tone], className].filter(Boolean).join(" ")}>
      <svg
        className={styles.icon}
        viewBox="0 0 24 24"
        width="24"
        height="24"
        aria-hidden="true"
        focusable="false"
      >
        {tone === "error" || tone === "warning" ? (
          <>
            <path d="M12 2 23 21H1z" fill="currentColor" />
            <path d="M12 9v5M12 16.5v2" stroke="var(--color-offwhite)" strokeWidth="2.4" />
          </>
        ) : tone === "success" ? (
          <path
            d="M3 12.5 9 18 21 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="square"
          />
        ) : (
          <>
            <rect x="2" y="2" width="20" height="20" fill="currentColor" />
            <path d="M12 10v8M12 6v2" stroke="var(--color-offwhite)" strokeWidth="2.4" />
          </>
        )}
      </svg>
      <div className={styles.body}>
        <p className={styles.title}>
          <span className="visually-hidden">{t(tone)}: </span>
          {title ?? <span aria-hidden="true">{t(tone)}</span>}
        </p>
        {children ? <div className={styles.text}>{children}</div> : null}
      </div>
    </div>
  );
}
