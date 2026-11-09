"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { MagicLinkRequest } from "@viviendaencrisis/shared";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import ui from "./ui.module.css";
import styles from "./LoginForm.module.css";

export const RESEND_COOLDOWN_S = 60;

interface LoginFormProps {
  /** Sanitised internal path to land on after verifying the link. */
  next: string;
  /** Error from a failed magic-link verification (`?error=`), already mapped. */
  linkError?: "expired" | "invalid" | "generic" | null;
}

type Status = "idle" | "sending" | "sent";

export function LoginForm({ next, linkError = null }: LoginFormProps) {
  const t = useTranslations("auth.login");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [fieldError, setFieldError] = useState<"emailRequired" | "emailInvalid" | null>(null);
  const [formError, setFormError] = useState<"rateLimited" | "generic" | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [resent, setResent] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sentHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  useEffect(() => {
    if (sentTo !== null && !resent) sentHeadingRef.current?.focus();
  }, [sentTo, resent]);

  async function send(isResend: boolean) {
    const origin = window.location.origin;
    const parsed = MagicLinkRequest.safeParse({
      email: email.trim(),
      callbackURL: `${origin}${next}`,
      errorCallbackURL: `${origin}/login?next=${encodeURIComponent(next)}`,
    });
    if (!parsed.success) {
      setFieldError(email.trim() === "" ? "emailRequired" : "emailInvalid");
      inputRef.current?.focus();
      return;
    }
    setFieldError(null);
    setFormError(null);
    setResent(false);
    setStatus("sending");
    const { error } = await authClient.signIn
      .magicLink(parsed.data)
      .catch(() => ({ error: { status: 0 } }));
    setStatus(error ? (isResend ? "sent" : "idle") : "sent");
    if (error) {
      setFormError(error.status === 429 ? "rateLimited" : "generic");
      return;
    }
    setSentTo(parsed.data.email);
    setCooldown(RESEND_COOLDOWN_S);
    if (isResend) setResent(true);
  }

  function onSubmit(e: { preventDefault: () => void }) {
    e.preventDefault();
    void send(false);
  }

  const formErrorNotice = formError ? (
    <Notice tone="error" live="assertive">
      {t(`errors.${formError}`)}
    </Notice>
  ) : null;

  if (sentTo !== null) {
    return (
      <Card as="section" aria-labelledby="login-sent-title" className={ui.stack}>
        <h2 id="login-sent-title" ref={sentHeadingRef} tabIndex={-1} className={styles.sentTitle}>
          {t("sent.title")}
        </h2>
        <p>{t.rich("sent.body", { email: sentTo, strong: (c) => <strong>{c}</strong> })}</p>
        <p>{t("sent.expiry")}</p>
        <p className={ui.hint}>{t("sent.spam")}</p>
        {resent ? (
          <Notice tone="success" live="polite">
            {t("sent.resent")}
          </Notice>
        ) : null}
        {formErrorNotice}
        <div className={ui.actions}>
          <Button
            variant="secondary"
            onClick={() => void send(true)}
            disabled={cooldown > 0 || status === "sending"}
          >
            {cooldown > 0 ? t("sent.resendIn", { seconds: cooldown }) : t("sent.resend")}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setStatus("idle");
              setSentTo(null);
              setResent(false);
              setFormError(null);
              requestAnimationFrame(() => inputRef.current?.focus());
            }}
          >
            {t("sent.changeEmail")}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className={ui.stack}>
      {linkError ? (
        <Notice tone="error" live="assertive" title={t("linkError.title")}>
          {t(`linkError.${linkError}`)}
        </Notice>
      ) : null}
      {formErrorNotice}
      <form onSubmit={onSubmit} noValidate aria-busy={status === "sending"}>
        <Card className={ui.stack}>
          <Field
            id="login-email"
            label={t("emailLabel")}
            hint={t("emailHint")}
            error={fieldError ? t(`errors.${fieldError}`) : undefined}
          >
            {(control) => (
              <Input
                {...control}
                ref={inputRef}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                spellCheck={false}
                autoCapitalize="none"
                maxLength={254}
                placeholder={t("emailPlaceholder")}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldError) setFieldError(null);
                }}
              />
            )}
          </Field>
          <Button type="submit" size="lg" arrow disabled={status === "sending"}>
            {status === "sending" ? t("submitting") : t("submit")}
          </Button>
          <p className={ui.hint}>
            {t.rich("privacy", { link: (c) => <Link href="/privacy">{c}</Link> })}
          </p>
        </Card>
      </form>
    </div>
  );
}
