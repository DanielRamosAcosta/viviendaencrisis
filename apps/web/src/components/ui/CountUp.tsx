"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./CountUp.module.css";

export interface CountUpProps {
  /** Final value. Server and no-JS render show it directly, so there is no layout shift or empty state. */
  to: number;
  decimals?: number;
  /** Text around the number, e.g. "+" and " %". */
  prefix?: string;
  suffix?: string;
  durationMs?: number;
}

const format = (n: number, decimals: number) =>
  new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Counts from 0 to `to` the first time the number scrolls into view. Only animates when the figure
 * starts off-screen (so nobody sees the final value replaced by 0) and motion is allowed.
 * Assistive tech always reads the final value.
 */
export function CountUp({
  to,
  decimals = 0,
  prefix = "",
  suffix = "",
  durationMs = 1400,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let armed = false;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        setShown(t >= 1 ? null : to * easeOutExpo(t));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!armed) {
          armed = true;
          // Visible at hydration: keep the final value, no count.
          if (entry.isIntersecting) {
            io.disconnect();
            return;
          }
          setShown(0);
          return;
        }
        if (entry.isIntersecting) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, durationMs]);

  const finalText = `${prefix}${format(to, decimals)}${suffix}`;
  // The final value always sits in the flow (invisible while counting) and sizes the box from first
  // paint; the moving value is overlaid on top, so changing digit widths never resize the card.
  return (
    <span ref={ref} className={styles.root} data-countup="">
      <span aria-hidden="true" className={shown === null ? undefined : styles.ghost}>
        {finalText}
      </span>
      {shown === null ? null : (
        <span aria-hidden="true" className={styles.live}>
          {`${prefix}${format(shown, decimals)}${suffix}`}
        </span>
      )}
      <span className="visually-hidden">{finalText}</span>
    </span>
  );
}
