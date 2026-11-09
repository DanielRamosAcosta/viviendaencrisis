"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { API_ROUTES, PublicUser, UpdateProfileInput } from "@viviendaencrisis/shared";
import { api } from "@/lib/api";
import { errorKey } from "@/lib/auth/errors";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import ui from "./ui.module.css";

export function ProfileForm({ initialName }: { initialName: string }) {
  const t = useTranslations("account");
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [invalid, setInvalid] = useState(false);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ ok: true } | { ok: false; key: string } | null>(null);

  async function onSubmit(e: { preventDefault: () => void }) {
    e.preventDefault();
    const parsed = UpdateProfileInput.safeParse({ name });
    if (!parsed.success) {
      setInvalid(true);
      setResult(null);
      return;
    }
    setInvalid(false);
    setPending(true);
    setResult(null);
    try {
      const user = await api(API_ROUTES.usersMe, PublicUser, {
        method: "PATCH",
        body: parsed.data,
        credentials: "include",
      });
      setName(user.name);
      setResult({ ok: true });
      router.refresh();
    } catch (err) {
      setResult({ ok: false, key: errorKey(err) });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-labelledby="profile-title">
      <Card className={ui.stack}>
        <h2 id="profile-title" className={ui.panelTitle}>
          {t("profile.title")}
        </h2>
        <Field
          id="profile-name"
          label={t("profile.nameLabel")}
          hint={t("profile.nameHint")}
          error={invalid ? t("profile.nameInvalid") : undefined}
        >
          {(control) => (
            <Input
              {...control}
              name="name"
              autoComplete="name"
              maxLength={60}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (invalid) setInvalid(false);
              }}
            />
          )}
        </Field>
        {result?.ok ? (
          <Notice tone="success" live="polite">
            {t("profile.saved")}
          </Notice>
        ) : null}
        {result && !result.ok ? (
          <Notice tone="error" live="assertive">
            {t(`errors.${result.key}`)}
          </Notice>
        ) : null}
        <Button type="submit" disabled={pending} aria-busy={pending || undefined}>
          {pending ? t("profile.saving") : t("profile.save")}
        </Button>
      </Card>
    </form>
  );
}
