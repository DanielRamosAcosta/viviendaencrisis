import Link from "next/link";
import { NAV_ITEMS } from "@/lib/nav";
import { NavAccount } from "./NavAccount";
import styles from "./Navbar.module.css";

/** Top bar: black background, condensed uppercase links (STYLEGUIDE §Navegación). */
export function Navbar() {
  return (
    <header className={styles.header}>
      <nav className={`container ${styles.nav}`} aria-label="Principal">
        <Link href="/" className={styles.brand}>
          Vivienda <span>en Crisis</span>
        </Link>
        <ul className={styles.links}>
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </li>
          ))}
        </ul>
        <NavAccount />
      </nav>
    </header>
  );
}
