/**
 * What's wrong with the login settings, if anything. At least one method (Hack Club Auth or email) must be complete.
 *
 * @param {{ AUTH_URL?: string, AUTH_HACKCLUB_ID?: string, AUTH_HACKCLUB_SECRET?: string, EMAIL_FROM?: string, RESEND_API_KEY?: string, SMTP_URL?: string, NODE_ENV?: string }} e
 */
export function loginProblems(e) {
  const problems = [];
  if (!!e.AUTH_HACKCLUB_ID !== !!e.AUTH_HACKCLUB_SECRET) problems.push("Set both AUTH_HACKCLUB_ID and AUTH_HACKCLUB_SECRET, or neither.");
  if (e.RESEND_API_KEY && e.SMTP_URL) problems.push("Set RESEND_API_KEY or SMTP_URL, not both.");
  const sender = !!(e.RESEND_API_KEY ?? e.SMTP_URL);
  if (sender !== !!e.EMAIL_FROM) problems.push("Email login needs EMAIL_FROM plus RESEND_API_KEY or SMTP_URL.");
  // Without it, a forged Host header could point someone's login link at another site.
  if (sender && !e.AUTH_URL && e.NODE_ENV === "production") problems.push("Email login needs AUTH_URL (your public URL) in production.");
  if (!e.AUTH_HACKCLUB_ID && !sender) problems.push("No way to log in: set up Hack Club Auth (AUTH_HACKCLUB_ID and AUTH_HACKCLUB_SECRET) or email login (EMAIL_FROM plus RESEND_API_KEY or SMTP_URL).");
  return problems;
}
