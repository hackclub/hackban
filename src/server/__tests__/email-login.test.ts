import assert from "node:assert/strict";
import { test } from "bun:test";

import { loginProblems } from "~/lib/login-config";
import { canSendLink, loginEmail, normalizeEmail } from "~/server/auth/email";

test("login settings need one complete method", () => {
  const hc = { AUTH_HACKCLUB_ID: "id", AUTH_HACKCLUB_SECRET: "secret" };
  const mail = { EMAIL_FROM: "a@b.co", AUTH_URL: "https://b.co" };
  const smtp = { ...mail, SMTP_URL: "smtp://localhost" };
  const cases: [Parameters<typeof loginProblems>[0], boolean][] = [
    [hc, true],
    [smtp, true],
    [{ ...mail, RESEND_API_KEY: "re" }, true],
    [{ ...hc, ...smtp }, true],
    [{}, false],
    [{ AUTH_HACKCLUB_ID: "id" }, false],
    [{ ...hc, EMAIL_FROM: "a@b.co" }, false],
    [{ ...hc, SMTP_URL: "smtp://localhost" }, false],
    [{ ...smtp, RESEND_API_KEY: "re" }, false],
    // Links are built from AUTH_URL, so production can't go without it.
    [{ ...smtp, AUTH_URL: undefined }, false],
  ];
  for (const [e, ok] of cases) assert.equal(loginProblems({ ...e, NODE_ENV: "production" }).length === 0, ok, JSON.stringify(e));
  assert.deepEqual(loginProblems({ ...smtp, AUTH_URL: undefined, NODE_ENV: "development" }), []);
});

test("only plain addresses get a link", () => {
  assert.equal(normalizeEmail(" Jane_Doe@Example.com "), "jane_doe@example.com");
  for (const bad of ["", "jane", "Jane <jane@example.com>", "a@b.co,c@d.co", "a@b.co\nbcc:c@d.co", '"a@b.co"@d.co']) {
    assert.throws(() => normalizeEmail(bad), undefined, `accepted ${JSON.stringify(bad)}`);
  }
});

test("login email escapes the link in its HTML", () => {
  const url = "https://x.co/api/auth/callback/email?token=t&email=a%40b.co";
  const m = loginEmail(url);
  assert.ok(m.text.includes(url));
  assert.ok(m.html.includes(`href="${url.replaceAll("&", "&amp;")}"`));
});

test("an address can only have a few unused links", async () => {
  const client = (live: number) => ({ verificationToken: { deleteMany: async () => ({}), count: async () => live } }) as never;
  assert.equal(await canSendLink("a@b.co", client(4)), true);
  assert.equal(await canSendLink("a@b.co", client(5)), false);
});
