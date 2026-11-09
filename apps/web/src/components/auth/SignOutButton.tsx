"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth/client";
import { buttonClassName } from "@/components/ui/Button";
import nav from "./NavAccount.module.css";

interface SignOutButtonProps {
  variant?: "nav" | "button";
  label?: string;
}

/** Signs out through Better Auth (POST /api/auth/sign-out) and does a full reload to reset every session-aware island. */
export function SignOutButton({ variant = "button", label }: SignOutButtonProps) {
  const t = useTranslations("auth.signOut");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) {
      setPending(false);
      setFailed(true);
      return;
    }
    // Full reload on purpose: resets every session-aware client island (navbar) after the cookie is gone.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={pending}
        aria-busy={pending || undefined}
        className={variant === "nav" ? nav.navButton : buttonClassName("outline")}
      >
        {pending ? t("pending") : (label ?? t("label"))}
      </button>
      {failed ? (
        <span role="alert" className={variant === "nav" ? "visually-hidden" : nav.error}>
          {t("error")}
        </span>
      ) : null}
    </>
  );
}
