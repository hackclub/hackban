import type { Adapter, AdapterUser } from "next-auth/adapters";
import type { EmailConfig } from "next-auth/providers";
import { createTransport } from "nodemailer";
import { z } from "zod";

import { env } from "~/env";
import { db } from "~/server/db";

/** Which login buttons to show. Email needs EMAIL_FROM plus Resend or SMTP (checked in env.js). */
export const loginMethods = {
  hackClub: !!env.AUTH_HACKCLUB_ID,
  email: !!(env.EMAIL_FROM && (env.RESEND_API_KEY ?? env.SMTP_URL)),
};

const LINK_MINUTES = 60;
/** Unused links one address can have at a time, so the form can't be used to flood an inbox. */
const MAX_LIVE_LINKS = 5;

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));

/** Lowercased plain address. Throws on anything else, e.g. "Name <a@b.c>", which would still get delivered. */
export const normalizeEmail = (input: string) => emailSchema.parse(input);

export function loginEmail(url: string) {
  const { host } = new URL(url);
  const href = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return {
    subject: "Log in to Hackban",
    text: `Log in to Hackban (${host}):\n${url}\n\nThis link works once and expires in ${LINK_MINUTES} minutes. If you didn't ask for it, ignore this email.\n`,
    html: `<div style="max-width:480px;margin:0 auto;padding:24px;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#172b4d">
<p style="margin:0 0 24px">Use this button to log in to Hackban at ${host}.</p>
<p style="margin:0 0 24px"><a href="${href}" style="display:inline-block;padding:10px 20px;border-radius:3px;background:#ec3750;color:#ffffff;font-weight:bold;text-decoration:none">Log in</a></p>
<p style="margin:0;font-size:14px;color:#44546f">It works once and expires in ${LINK_MINUTES} minutes. If you didn't ask for it, ignore this email.</p>
</div>`,
  };
}

export async function sendLoginEmail(to: string, url: string, cfg: { from: string; resendKey?: string; smtpUrl?: string }) {
  const message = { from: cfg.from, to, ...loginEmail(url) };
  if (cfg.resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Resend refused the login email (${res.status}): ${await res.text()}`);
    return;
  }
  const transport = createTransport({ url: cfg.smtpUrl, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 });
  try {
    await transport.sendMail(message);
  } finally {
    transport.close();
  }
}

export const emailProvider: EmailConfig = {
  id: "email",
  type: "email",
  name: "Email",
  from: env.EMAIL_FROM,
  maxAge: LINK_MINUTES * 60,
  normalizeIdentifier: normalizeEmail,
  sendVerificationRequest: ({ identifier, url }) =>
    sendLoginEmail(identifier, url, { from: env.EMAIL_FROM!, resendKey: env.RESEND_API_KEY, smtpUrl: env.SMTP_URL }),
};

/** False once an address has too many unused links. Counted in the database, so it holds across replicas. */
export async function canSendLink(email: string, client: Pick<typeof db, "verificationToken"> = db) {
  const now = new Date();
  // Links that were never opened are otherwise kept forever.
  await client.verificationToken.deleteMany({ where: { expires: { lt: now } } });
  return (await client.verificationToken.count({ where: { identifier: email } })) < MAX_LIVE_LINKS;
}

/**
 * Hack Club Auth accounts keep the email's original case, but email login lowercases it, so match either.
 * Raw SQL because Prisma's insensitive mode is ILIKE, where "_" in an address matches any character.
 */
export function withCaseInsensitiveEmail(adapter: Adapter): Adapter {
  return {
    ...adapter,
    getUserByEmail: async (email) => {
      const [row] = await db.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "User" WHERE lower("email") = lower(${email})
        ORDER BY ("email" = ${email}) DESC, "createdAt" LIMIT 1`;
      return row ? ((await db.user.findUnique({ where: { id: row.id } })) as AdapterUser | null) : null;
    },
  };
}
