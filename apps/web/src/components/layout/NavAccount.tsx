import Link from "next/link";
import { getTranslations } from "next-intl/server";
import styles from "./Navbar.module.css";

/**
 * Account area of the navbar. Owned by WEB-AUTH (VC-0017): show "Mi cuenta" / "Admin" / "Salir"
 * when a session exists.
 */
export async function NavAccount() {
  const t = await getTranslations("nav");
  return (
    <div className={styles.account}>
      <Link href="/login">{t("signIn")}</Link>
    </div>
  );
}
