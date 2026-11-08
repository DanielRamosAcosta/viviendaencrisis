import type { ReactNode } from "react";
import styles from "./Tag.module.css";

export type TagTone = "ink" | "red" | "outline";

/** Small uppercase label (source, level, status). Not interactive; wrap in a link/button if needed. */
export function Tag({
  tone = "outline",
  children,
  className,
}: {
  tone?: TagTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={[styles.tag, styles[tone], className].filter(Boolean).join(" ")}>
      {children}
    </span>
  );
}
