import type { ComponentProps, ElementType, ReactNode } from "react";
import styles from "./Card.module.css";

export type CardTone = "paper" | "ink" | "red";

export interface CardProps extends Omit<ComponentProps<"div">, "children"> {
  /** Element to render: `article` for self-contained items, `section` when titled, `div` otherwise. */
  as?: ElementType;
  tone?: CardTone;
  /** Adds a red diagonal wedge in the top-right corner. */
  wedge?: boolean;
  children: ReactNode;
}

/** Flat, square container with a solid ink border. No shadows (STYLEGUIDE §Tarjetas). */
export function Card({
  as: Tag = "div",
  tone = "paper",
  wedge = false,
  className,
  children,
  ...rest
}: CardProps) {
  const cls = [styles.card, styles[tone], wedge ? styles.wedge : null, className]
    .filter(Boolean)
    .join(" ");
  return (
    <Tag {...rest} className={cls}>
      {children}
    </Tag>
  );
}
