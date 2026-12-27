import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

import { loginProblems } from "./lib/login-config.js";

export const env = createEnv({
  /**
   * Specify your server-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars.
   */
  server: {
    AUTH_SECRET:
      process.env.NODE_ENV === "production"
        ? z.string()
        : z.string().optional(),
    // Public origin. Required with email login, whose links would otherwise trust the Host header.
    AUTH_URL: z.string().url().optional(),
    // Login methods: Hack Club Auth, email links, or both (see loginProblems).
    AUTH_HACKCLUB_ID: z.string().optional(),
    AUTH_HACKCLUB_SECRET: z.string().optional(),
    // Email login: the sender, and one way to send (Resend or SMTP).
    EMAIL_FROM: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    SMTP_URL: z.string().regex(/^smtps?:\/\//, "Must start with smtp:// or smtps://").optional(),
    UPLOAD_DIR: z.string().default("./uploads"),
    // Comma-separated emails that are always site admins.
    ADMIN_EMAILS: z.string().default(""),
    // Must be a subset of the scopes enabled on the Hack Club Auth app.
    AUTH_HACKCLUB_SCOPE: z.string().default("email name slack_id"),
    // Bot token (channels:manage) that adds new users to #hackban. Optional.
    SLACK_BOT_TOKEN: z.string().optional(),
    // Unsplash access key: enables stock photo search for board backgrounds. Optional.
    UNSPLASH_ACCESS_KEY: z.string().optional(),
    DATABASE_URL: z.string().url(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
  },

  /**
   * Specify your client-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars. To expose them to the client, prefix them with
   * `NEXT_PUBLIC_`.
   */
  client: {
    // NEXT_PUBLIC_CLIENTVAR: z.string(),
  },

  /**
   * You can't destruct `process.env` as a regular object in the Next.js edge runtimes (e.g.
   * middlewares) or client-side so we need to destruct manually.
   */
  runtimeEnv: {
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_URL: process.env.AUTH_URL,
    AUTH_HACKCLUB_ID: process.env.AUTH_HACKCLUB_ID,
    AUTH_HACKCLUB_SECRET: process.env.AUTH_HACKCLUB_SECRET,
    EMAIL_FROM: process.env.EMAIL_FROM,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    SMTP_URL: process.env.SMTP_URL,
    UPLOAD_DIR: process.env.UPLOAD_DIR,
    ADMIN_EMAILS: process.env.ADMIN_EMAILS,
    AUTH_HACKCLUB_SCOPE: process.env.AUTH_HACKCLUB_SCOPE,
    SLACK_BOT_TOKEN: process.env.SLACK_BOT_TOKEN,
    UNSPLASH_ACCESS_KEY: process.env.UNSPLASH_ACCESS_KEY,
    DATABASE_URL: process.env.DATABASE_URL,
    NODE_ENV: process.env.NODE_ENV,
  },
  createFinalSchema: (shape) =>
    z.object(shape).superRefine((e, ctx) => {
      for (const message of loginProblems(e)) ctx.addIssue({ code: "custom", message });
    }),
  /**
   * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially
   * useful for Docker builds.
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  /**
   * Makes it so that empty strings are treated as undefined. `SOME_VAR: z.string()` and
   * `SOME_VAR=''` will throw an error.
   */
  emptyStringAsUndefined: true,
});
