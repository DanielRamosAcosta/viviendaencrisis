"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useSession } from "@/lib/auth/use-session";
import { SignOutButton } from "@/components/auth/SignOutButton";
import styles from "./Navbar.module.css";
import local from "@/components/auth/NavAccount.module.css";

/**
 * Session-aware account area of the navbar (WEB-AUTH, VC-0017). Client island: the session is fetched
 * from the browser so the layout and every page shell stay static/cacheable.
 */
export function NavAccount() {
  const t = useTranslations("auth.nav");
  const pathname = usePathname();
  const state = useSession();
  const current = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined;

  if (state.status === "loading") {
    return (
      <div className={styles.account} aria-busy="true">
        <span className={local.placeholder}>
          <span className="visually-hidden">{t("loading")}</span>
        </span>
      </div>
    );
  }

  if (state.status === "anonymous") {
    const next =
      pathname && pathname !== "/" && !pathname.startsWith("/login")
        ? `?next=${encodeURIComponent(pathname)}`
        : "";
    return (
      <div className={styles.account}>
        <Link href={`/login${next}`} aria-current={current("/login")}>
          {t("signIn")}
        </Link>
      </div>
    );
  }

  const isAdmin = state.session.user.role === "admin";
  return (
    <div className={styles.account}>
      <Link href="/account" aria-current={current("/account")}>
        {t("account")}
      </Link>
      {isAdmin ? (
        <Link href="/admin" aria-current={current("/admin")}>
          {t("admin")}
        </Link>
      ) : null}
      <SignOutButton variant="nav" label={t("signOut")} />
    </div>
  );
}
