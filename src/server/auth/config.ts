import { PrismaAdapter } from "@auth/prisma-adapter";
import { type DefaultSession, type NextAuthConfig } from "next-auth";
import type { OAuthConfig } from "next-auth/providers";

import { env } from "~/env";
import { canSendLink, emailProvider, loginMethods, withCaseInsensitiveEmail } from "~/server/auth/email";
import { applyAutoJoinForUser, claimInvite } from "~/server/autojoin";
import { db } from "~/server/db";
import { joinHackbanChannel } from "~/server/slack";

declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      isAdmin: boolean;
      canImport: boolean;
    } & DefaultSession["user"];
  }
}

// Shape of GET https://auth.hackclub.com/api/v1/me
export function adminEmails() {
  return new Set(
    env.ADMIN_EMAILS.split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

type HackClubProfile = {
  identity: {
    id: string;
    primary_email?: string;
    first_name?: string;
    last_name?: string;
    slack_id?: string;
  };
};

/** Slack display name via Cachet, or null if it's unset, uncached (202) or Cachet is slow/down. */
async function slackDisplayName(slackId: string) {
  try {
    const res = await fetch(`https://cachet.dunkirk.sh/users/${slackId}`, { signal: AbortSignal.timeout(3000) });
    if (res.status !== 200) return null;
    const name = ((await res.json()) as { displayName?: string }).displayName?.trim();
    return name === "" ? null : (name ?? null);
  } catch {
    return null;
  }
}

const hackClubProvider: OAuthConfig<HackClubProfile> = {
  id: "hackclub",
  name: "Hack Club",
  // Plain OAuth 2: the app isn't granted the `openid` scope, so there's no
  // ID token; the profile comes from the identity API instead.
  type: "oauth",
  clientId: env.AUTH_HACKCLUB_ID,
  clientSecret: env.AUTH_HACKCLUB_SECRET,
  authorization: {
    url: "https://auth.hackclub.com/oauth/authorize",
    params: { scope: env.AUTH_HACKCLUB_SCOPE },
  },
  token: "https://auth.hackclub.com/oauth/token",
  userinfo: "https://auth.hackclub.com/api/v1/me",
  checks: ["pkce", "state"],
  // Only used when the account is first created; later logins keep the stored name.
  async profile({ identity: p }: HackClubProfile) {
    const full = [p.first_name, p.last_name].filter(Boolean).join(" ");
    const slackName = p.slack_id ? await slackDisplayName(p.slack_id) : null;
    return {
      id: p.id,
      name: slackName ?? (full !== "" ? full : (p.primary_email ?? null)),
      email: p.primary_email ?? null,
      image: p.slack_id ? `https://cachet.dunkirk.sh/users/${p.slack_id}/r` : null,
    };
  },
};

const adapter = PrismaAdapter(db);

export const authConfig = {
  providers: [
    ...(loginMethods.hackClub ? [hackClubProvider] : []),
    ...(loginMethods.email ? [emailProvider] : []),
  ],
  // Only with email login on, so Hack Club Auth logins look accounts up as before.
  adapter: loginMethods.email ? withCaseInsensitiveEmail(adapter) : adapter,
  pages: { signIn: "/login", error: "/login", verifyRequest: "/login/sent" },
  events: {
    async createUser({ user }) {
      // Email accounts start without a name; use the same one an email invite shows.
      if (user.id && user.email && !user.name) {
        await db.user.update({ where: { id: user.id }, data: { name: user.email.split("@")[0] } });
      }
    },
    async signIn({ user, profile }) {
      if (user.id) {
        // Fire and forget: a slow or failing Slack API must not block login.
        const slackId = (profile as HackClubProfile | undefined)?.identity?.slack_id;
        if (slackId) void joinHackbanChannel(user.id, slackId).catch((e) => console.error("[slack]", e));
        await db.user.updateMany({
          where: { id: user.id, isGhost: true },
          data: { isGhost: false },
        });
        // Boards and workspaces they were invited to by email.
        await claimInvite(user.id, user.email);
        // Domain auto-join rules (e.g. everyone @hackclub.com joins Hack Club).
        await applyAutoJoinForUser(user.id, user.email);
        // Only ever grants: admins promoted in /admin must keep it across logins.
        // To demote a former ADMIN_EMAILS admin, drop them from the env, then use /admin.
        if (user.email && adminEmails().has(user.email.toLowerCase())) await db.user.update({ where: { id: user.id }, data: { isAdmin: true } });
      }
    },
  },
  callbacks: {
    async signIn({ account, email }) {
      if (!email?.verificationRequest || !account) return true;
      return (await canSendLink(account.providerAccountId)) || "/login?error=TooManyEmails";
    },
    session: ({ session, user }) => ({
      ...session,
      user: { ...session.user, id: user.id, isAdmin: (user as { isAdmin?: boolean }).isAdmin ?? false, canImport: (user as { canImport?: boolean }).canImport ?? false },
    }),
  },
} satisfies NextAuthConfig;
