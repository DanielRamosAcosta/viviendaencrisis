/**
 * Sends the magic link email template through Scaleway TEM to check deliverability (the link is a dummy).
 * Usage: tsx --env-file=~/.config/viviendaencrisis/scw-tem.env scripts/send-test-email.ts <email>
 */
import { z } from "zod";
import { loadEnv } from "../src/env";
import { getEmailSender, renderMagicLinkEmail } from "../src/auth/email";

const to = z.email().parse(process.argv[2]);
const env = loadEnv();
if (!env.SCW_SECRET_KEY) throw new Error("SCW_SECRET_KEY is not set");
const content = renderMagicLinkEmail(`${env.WEB_PUBLIC_URL}/login?test=1`, 10);
await getEmailSender(env)({ to, ...content, subject: `[Prueba] ${content.subject}` });
console.log(`Test email sent to ${to}`);
