import { db } from "~/server/db";
import { authClient, consume, issueTokens, json, preflight, verifyPkce } from "~/server/oauth";

type Client = NonNullable<Awaited<ReturnType<typeof authClient>>>;
type Grant = (client: Client, form: URLSearchParams) => Promise<Response>;

const invalidGrant = () => json({ error: "invalid_grant" }, 400);

/**
 * One handler per grant type. `grant_type` only picks which checks run; every
 * handler spends a single-use token from our database and proves it belongs to
 * this client (and, for codes, to this PKCE verifier) before issuing anything.
 */
const GRANTS: Record<string, Grant> = {
  async authorization_code(client, form) {
    const code = await consume(db, form.get("code") ?? "", "code");
    if (code?.clientId !== client.id || !code.challenge) return invalidGrant();
    // Optional here, but if sent it must match the redirect the code was issued for.
    const redirectUri = form.get("redirect_uri");
    if (redirectUri !== null && redirectUri !== code.redirectUri) return invalidGrant();
    const verifier = form.get("code_verifier");
    if (!verifier || !verifyPkce(verifier, code.challenge)) return invalidGrant();
    return json(await issueTokens(db, client.id, code.userId, code.scope));
  },

  async refresh_token(client, form) {
    const old = await consume(db, form.get("refresh_token") ?? "", "refresh");
    if (old?.clientId !== client.id) return invalidGrant();
    return json(await issueTokens(db, client.id, old.userId, old.scope));
  },
};

export async function POST(req: Request) {
  const form = new URLSearchParams(await req.text());
  const client = await authClient(db, form, req.headers.get("authorization"));
  if (!client) return json({ error: "invalid_client" }, 401);

  const type = form.get("grant_type") ?? "";
  const grant = Object.hasOwn(GRANTS, type) ? GRANTS[type] : undefined;
  return grant ? grant(client, form) : json({ error: "unsupported_grant_type" }, 400);
}

export const OPTIONS = preflight;
