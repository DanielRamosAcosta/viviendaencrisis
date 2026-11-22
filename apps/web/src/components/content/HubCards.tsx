import Link from "next/link";
import { Glyph, type GlyphName } from "./Glyph";
import styles from "./HubCards.module.css";

export interface HubCard {
  href: string;
  glyph: GlyphName;
  title: string;
  /** One short line. */
  line: string;
  /** The single key number of the card, e.g. "8.131". */
  figure: string;
  /** What the number counts, e.g. "municipios". */
  figureLabel: string;
}

/**
 * Hub entry points: big glyph, one key number, title and one line. The first card is featured.
 * Each card is a single link; its accessible name is the title, the rest is the description.
 */
export function HubCards({ cards }: { cards: HubCard[] }) {
  return (
    <ul className={styles.grid}>
      {cards.map((card, i) => (
        <li key={card.href} className={i === 0 ? styles.featured : undefined}>
          <Link href={card.href} className={styles.card} aria-describedby={`hub-${i}-desc`}>
            <span className={styles.top}>
              <Glyph name={card.glyph} size={i === 0 ? 72 : 52} className={styles.glyph} />
              <span className={styles.figure}>
                <span className={styles.number}>{card.figure}</span>
                <span className={styles.figureLabel}>{card.figureLabel}</span>
              </span>
            </span>
            <span className={styles.bottom}>
              <span className={styles.title}>{card.title}</span>
              <span id={`hub-${i}-desc`} className={styles.line}>
                {card.line}
              </span>
            </span>
            <svg
              className={styles.arrow}
              viewBox="0 0 24 24"
              width="28"
              height="28"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M3 12h15M12 5l7 7-7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="square"
              />
            </svg>
          </Link>
        </li>
      ))}
    </ul>
  );
}
