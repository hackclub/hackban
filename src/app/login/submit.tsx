"use client";

import { useFormStatus } from "react-dom";

import { Button } from "~/app/_components/ui";

/** Disabled while sending, so a slow mail server doesn't invite a second click (and a second email). */
export function SubmitEmail() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" disabled={pending} className="mt-3 h-10 w-full justify-center">
      {pending ? "Sending…" : "Email me a login link"}
    </Button>
  );
}
