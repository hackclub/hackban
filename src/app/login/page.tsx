import { redirect } from "next/navigation";

import { auth, signIn } from "~/server/auth";
import { loginMethods, normalizeEmail } from "~/server/auth/email";

import { LoginShell } from "./shell";
import { SubmitEmail } from "./submit";

// Codes from Auth.js, plus our own (InvalidEmail, EmailSignin, TooManyEmails).
const ERRORS: Record<string, string> = {
  InvalidEmail: "That doesn't look like an email address.",
  EmailSignin: "We couldn't send the email. Try again in a minute.",
  TooManyEmails: "We've already sent you several links. Use the newest one, or try again in an hour.",
  Verification: "That link was already used or has expired. Get a new one below.",
  OAuthAccountNotLinked: "There's already an account with that email. Log in the way you did before.",
};

async function sendLink(callbackUrl: string, form: FormData) {
  "use server";
  const back = (error: string) => `/login?${new URLSearchParams({ error, callbackUrl })}`;
  const input = form.get("email");
  let email: string;
  try {
    email = normalizeEmail(typeof input === "string" ? input : "");
  } catch {
    redirect(back("InvalidEmail"));
  }
  let to: string;
  try {
    to = (await signIn("email", { email, redirectTo: callbackUrl, redirect: false })) as string;
    const error = new URL(to, "http://localhost").searchParams.get("error");
    // Auth.js logs why sending failed and reports it as "Configuration".
    if (error) to = back(error === "TooManyEmails" ? error : "EmailSignin");
  } catch (e) {
    console.error("[login] sending a link failed:", e);
    to = back("EmailSignin");
  }
  redirect(to);
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const session = await auth();
  const { callbackUrl: raw, error } = await searchParams;
  // Same-origin paths only ("//x" and "/\x" are other hosts to a browser).
  const callbackUrl = raw && /^\/(?![/\\])/.test(raw) ? raw : "/";
  if (session?.user) redirect(callbackUrl);
  return (
    <LoginShell title="Log in to continue">
      {error && (
        <p role="alert" className="mb-4 text-sm text-[var(--color-danger)]">
          {ERRORS[error] ?? "Something went wrong logging you in. Try again."}
        </p>
      )}
      {loginMethods.hackClub && (
        <form
          action={async () => {
            "use server";
            await signIn("hackclub", { redirectTo: callbackUrl });
          }}
        >
          <button className="flex h-10 w-full items-center justify-center gap-2 rounded-[3px] bg-[#ec3750] font-semibold text-white shadow-[0_1px_1px_#091e4240] transition-colors hover:bg-[#d62a42]">
            Continue with Hack Club
          </button>
        </form>
      )}
      {loginMethods.hackClub && loginMethods.email && <p className="my-4 text-xs text-[var(--color-text-subtlest)]">or</p>}
      {loginMethods.email && (
        <form action={sendLink.bind(null, callbackUrl)} className="text-left">
          <label htmlFor="email" className="mb-1 block text-xs font-bold text-[var(--color-text-subtle)]">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="w-full rounded-[3px] border-0 bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)] shadow-[inset_0_0_0_1px_var(--color-border)] outline-none transition-shadow focus:shadow-[inset_0_0_0_2px_var(--color-focus)]"
          />
          <SubmitEmail />
        </form>
      )}
    </LoginShell>
  );
}
