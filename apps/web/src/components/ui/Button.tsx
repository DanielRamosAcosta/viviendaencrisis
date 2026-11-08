import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "outline" | "link";
export type ButtonSize = "md" | "lg";

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Decorative trailing arrow, hidden from assistive tech. */
  arrow?: boolean;
  className?: string;
  children: ReactNode;
}

type AsButton = CommonProps &
  Omit<ComponentProps<"button">, keyof CommonProps> & { href?: undefined };
type AsLink = CommonProps & Omit<ComponentProps<typeof Link>, keyof CommonProps> & { href: string };

export type ButtonProps = AsButton | AsLink;

export const buttonClassName = (
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  extra?: string,
) => [styles.button, styles[variant], styles[size], extra].filter(Boolean).join(" ");

const OWN_PROPS = new Set(["variant", "size", "arrow", "className", "children"]);
const omitOwnProps = (props: ButtonProps) =>
  Object.fromEntries(Object.entries(props).filter(([k]) => !OWN_PROPS.has(k)));

/**
 * Square, poster-like action. Renders a Next `Link` when `href` is given, otherwise a native `<button>`.
 * Hover inverts colours (STYLEGUIDE §Botones).
 */
export function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", arrow = false, className, children } = props;
  const cls = buttonClassName(variant, size, className);
  const content = (
    <>
      <span>{children}</span>
      {arrow ? (
        <svg
          className={styles.arrow}
          viewBox="0 0 24 24"
          width="20"
          height="20"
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
      ) : null}
    </>
  );

  const rest = omitOwnProps(props);
  if (props.href !== undefined) {
    return (
      <Link {...(rest as Omit<AsLink, keyof CommonProps>)} className={cls}>
        {content}
      </Link>
    );
  }
  const buttonRest = rest as Omit<AsButton, keyof CommonProps>;
  return (
    <button {...buttonRest} type={buttonRest.type ?? "button"} className={cls}>
      {content}
    </button>
  );
}
