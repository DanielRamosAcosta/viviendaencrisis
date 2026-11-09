"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { API_ROUTES } from "@viviendaencrisis/shared";
import { api } from "@/lib/api";
import { errorKey } from "@/lib/auth/errors";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { ConfirmDialog } from "./ConfirmDialog";
import ui from "./ui.module.css";

export function DeleteAccount({ email }: { email: string }) {
  const t = useTranslations("account");
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setPending(true);
    setError(null);
    try {
      await api(API_ROUTES.usersMe, null, { method: "DELETE", credentials: "include" });
      // Full reload on purpose: resets every session-aware client island (navbar) after the cookie is gone.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch (err) {
      setPending(false);
      setOpen(false);
      setError(errorKey(err));
    }
  }

  return (
    <Card as="section" aria-labelledby="danger-title" className={`${ui.stack} ${ui.danger}`}>
      <h2 id="danger-title" className={ui.panelTitle}>
        {t("danger.title")}
      </h2>
      <p>{t("danger.body")}</p>
      {error ? (
        <Notice tone="error" live="assertive">
          {t(`errors.${error}`)}
        </Notice>
      ) : null}
      <Button onClick={() => setOpen(true)}>{t("danger.action")}</Button>
      <ConfirmDialog
        open={open}
        destructive
        title={t("danger.confirmTitle")}
        body={t("danger.confirmBody", { email })}
        confirmLabel={t("danger.confirm")}
        cancelLabel={t("danger.cancel")}
        pending={pending}
        pendingLabel={t("danger.deleting")}
        onConfirm={() => void confirm()}
        onCancel={() => setOpen(false)}
      />
    </Card>
  );
}
