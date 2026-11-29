"use client";

import "~/styles/globals.css";

import { themeScript } from "~/app/_components/theme";
import { CrashScreen } from "~/app/_components/updates";

// Replaces the root layout when the layout itself crashes, so it brings its own <html> and theme.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <CrashScreen error={error} />
      </body>
    </html>
  );
}
