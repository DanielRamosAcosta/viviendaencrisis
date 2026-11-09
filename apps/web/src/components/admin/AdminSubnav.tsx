"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import styles from "./admin.module.css";

const ITEMS = [
  { href: "/admin", key: "dashboard" },
  { href: "/admin/users", key: "users" },
] as const;

export function AdminSubnav() {
  const t = useTranslations("admin.subnav");
  const pathname = usePathname();
  return (
    <nav aria-label={t("label")}>
      <ul className={styles.subnav}>
        {ITEMS.map((item) => (
          <li key={item.href}>
            <Link href={item.href} aria-current={pathname === item.href ? "page" : undefined}>
              {t(item.key)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
