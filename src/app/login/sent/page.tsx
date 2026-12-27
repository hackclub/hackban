import Link from "next/link";

import { LoginShell } from "../shell";

export default function LoginSentPage() {
  return (
    <LoginShell title="Check your email">
      <p className="text-sm text-[var(--color-text)]">We sent you a login link. It works once and expires in an hour.</p>
      <p className="mt-4 text-sm text-[var(--color-text-subtle)]">
        Nothing there? Check your spam folder, or{" "}
        <Link href="/login" className="underline">
          try again
        </Link>
        .
      </p>
    </LoginShell>
  );
}
