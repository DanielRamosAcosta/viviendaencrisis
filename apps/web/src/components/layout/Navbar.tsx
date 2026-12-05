import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { NAV_ITEMS } from "@/lib/nav";
import { BrandMark } from "./BrandMark";
import { NavAccount } from "./NavAccount";
import styles from "./Navbar.module.css";

/** Top bar: black background, condensed uppercase links (STYLEGUIDE, navigation section). */
export async function Navbar() {
  const t = await getTranslations("nav");
  return (
    <header className={`${styles.header} vt-site-header`}>
      <nav className={`container ${styles.nav}`} aria-label={t("label")}>
        <Link href="/" className={styles.brand} transitionTypes={["nav-back"]}>
          <BrandMark size={30} className={styles.mark} />
          <span>
            {t("brand")} <span className={styles.accent}>{t("brandAccent")}</span>
          </span>
        </Link>
        <ul className={styles.links}>
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{t(item.key)}</Link>
            </li>
          ))}
        </ul>
        <NavAccount />
      </nav>
    </header>
  );
}
