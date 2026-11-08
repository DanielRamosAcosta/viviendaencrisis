import type { Env } from "../env";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export type EmailSender = (message: EmailMessage) => Promise<void>;

const TEM_URL = "https://api.scaleway.com/transactional-email/v1alpha1/regions/fr-par/emails";

/** Parses `Name <address>` (or a bare address) as used in EMAIL_FROM. */
export const parseAddress = (value: string): { email: string; name?: string } => {
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(value);
  return match ? { name: match[1] || undefined, email: match[2]! } : { email: value.trim() };
};

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Spanish magic link email (user-facing copy), brand colors from the style guide. */
export const renderMagicLinkEmail = (url: string, minutes: number): Omit<EmailMessage, "to"> => {
  const href = escapeHtml(url);
  const subject = "Tu enlace de acceso a Vivienda en Crisis";
  const text = [
    "Hola:",
    "",
    "Has solicitado acceder a Vivienda en Crisis. Abre este enlace para iniciar sesión:",
    "",
    url,
    "",
    `El enlace caduca en ${minutes} minutos y solo puede usarse una vez.`,
    "Si no lo has solicitado tú, ignora este mensaje: tu cuenta sigue segura.",
    "",
    "Vivienda en Crisis · Observatorio de datos abiertos sobre vivienda",
  ].join("\n");
  const html = `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#F5E6C8;color:#1A1A1A;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5E6C8;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:3px solid #1A1A1A;">
        <tr><td style="background:#CC0000;color:#FFFFFF;padding:16px 24px;font-size:20px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;">Vivienda en Crisis</td></tr>
        <tr><td style="padding:24px;font-size:16px;line-height:1.5;">
          <h1 style="margin:0 0 16px;font-size:22px;color:#1A1A1A;">Tu enlace de acceso</h1>
          <p style="margin:0 0 24px;">Has solicitado acceder a Vivienda en Crisis. Pulsa el botón para iniciar sesión.</p>
          <p style="margin:0 0 24px;"><a href="${href}" style="display:inline-block;background:#CC0000;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:14px 24px;border:2px solid #1A1A1A;">Iniciar sesión</a></p>
          <p style="margin:0 0 8px;font-size:14px;">Si el botón no funciona, copia y pega esta dirección en tu navegador:</p>
          <p style="margin:0 0 24px;font-size:14px;word-break:break-all;"><a href="${href}" style="color:#1A1A1A;">${href}</a></p>
          <p style="margin:0;font-size:14px;">El enlace caduca en ${minutes} minutos y solo puede usarse una vez. Si no lo has solicitado tú, ignora este mensaje: tu cuenta sigue segura.</p>
        </td></tr>
        <tr><td style="background:#1A1A1A;color:#F5E6C8;padding:12px 24px;font-size:12px;">Observatorio de datos abiertos sobre vivienda en España</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  return { subject, html, text };
};

const scalewaySender =
  (env: Env & { SCW_SECRET_KEY: string; SCW_DEFAULT_PROJECT_ID: string }): EmailSender =>
  async (message) => {
    const res = await fetch(TEM_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Auth-Token": env.SCW_SECRET_KEY },
      body: JSON.stringify({
        from: parseAddress(env.EMAIL_FROM),
        to: [{ email: message.to }],
        subject: message.subject,
        text: message.text,
        html: message.html,
        project_id: env.SCW_DEFAULT_PROJECT_ID,
      }),
    });
    if (!res.ok) {
      // Never log the body we sent (it contains the sign-in link)
      throw new Error(
        `Scaleway TEM send failed: ${res.status} ${await res.text().catch(() => "")}`,
      );
    }
  };

const stdoutSender: EmailSender = async (message) => {
  console.log(`[email:dev] to=${message.to} subject="${message.subject}"\n${message.text}`);
};

let override: EmailSender | null = null;

/** Tests: capture outgoing emails instead of sending them. Pass null to restore. */
export const setEmailSender = (sender: EmailSender | null) => {
  override = sender;
};

/** Scaleway TEM when configured; otherwise (dev/test) the email is printed to stdout. */
export const getEmailSender = (env: Env): EmailSender => {
  if (override) return override;
  const { SCW_SECRET_KEY, SCW_DEFAULT_PROJECT_ID } = env;
  if (SCW_SECRET_KEY && SCW_DEFAULT_PROJECT_ID)
    return scalewaySender({ ...env, SCW_SECRET_KEY, SCW_DEFAULT_PROJECT_ID });
  if (env.NODE_ENV === "production")
    throw new Error("SCW_SECRET_KEY and SCW_DEFAULT_PROJECT_ID are required in production");
  return stdoutSender;
};
