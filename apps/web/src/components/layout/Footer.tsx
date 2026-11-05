import Link from "next/link";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p>
          <strong>Vivienda en Crisis</strong> — observatorio de datos abiertos sobre vivienda en España. Trabajo Final de
          Máster, UOC.
        </p>
        <p>
          Datos: Ministerio de Vivienda y Agenda Urbana, INE, Catastro e IGN. <Link href="/datos/metodologia">Fuentes y metodología</Link>
        </p>
      </div>
    </footer>
  );
}
