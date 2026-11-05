import Link from "next/link";
import styles from "./Navbar.module.css";

/**
 * Account area of the navbar. Owned by WEB-AUTH (VC-0017): replace with a client
 * component showing "Mi cuenta" / "Admin" / "Salir" when logged in.
 */
export function NavAccount() {
  return (
    <div className={styles.account}>
      <Link href="/login">Entrar</Link>
    </div>
  );
}
