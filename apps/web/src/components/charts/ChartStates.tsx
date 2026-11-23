import { getTranslations } from "next-intl/server";
import { Notice } from "@/components/ui/Notice";
import { Skeleton } from "@/components/ui/Skeleton";
import styles from "./Chart.module.css";

/** Static placeholder shown while a chart's data streams in (same footprint as the real content: no CLS). */
export function ChartSkeleton({
  rows = 1,
  chartHeight = "clamp(360px, 60vw, 560px)",
}: {
  rows?: number;
  /** Height of each chart block; match the real figure to keep CLS at 0. */
  chartHeight?: string;
}) {
  return (
    <div className={styles.skeletonGroup} aria-busy="true">
      <Skeleton height="9rem" announce />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={chartHeight} />
      ))}
    </div>
  );
}

interface MessageProps {
  kind: "empty" | "error";
  title?: string;
  message?: string;
}

/** Empty / error state using the kit Notice (tone conveyed by icon and text, not only colour). */
export async function ChartMessage({ kind, title, message }: MessageProps) {
  const t = await getTranslations("charts");
  return (
    <Notice
      tone={kind === "error" ? "error" : "info"}
      title={title ?? t(`states.${kind}Title`)}
      live={kind === "error" ? "assertive" : "polite"}
    >
      <p>{message ?? t(`states.${kind}`)}</p>
    </Notice>
  );
}
