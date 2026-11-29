// Build-skew helpers shared by the update prompt and the error screens. No React here so tests can import it.

/** This bundle's build time (ISO), inlined by next.config.js. Empty when unknown. */
export const BUILD_TIME = process.env.BUILD_TIME ?? "";

/** Response header every tRPC response carries with the server's build time. */
export const BUILD_HEADER = "x-hackban-build";

/**
 * True when the server runs a newer build than this tab. During a rolling deploy a fresh tab can still hit an old
 * replica, so an older (or equal) server build never counts as an update.
 */
export function isNewerBuild(server: string | null | undefined, mine: string = BUILD_TIME) {
  if (!server || !mine) return false;
  const s = Date.parse(server);
  const m = Date.parse(mine);
  return Number.isFinite(s) && Number.isFinite(m) && s > m;
}

/** Errors that mean this tab's JavaScript or CSS no longer exists on the server (it was redeployed). */
export function isStaleAssetError(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  if (name === "ChunkLoadError") return true;
  const msg = typeof message === "string" ? message : "";
  return (
    /Loading (CSS )?chunk [\w-]+ failed/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /Failed to find Server Action/i.test(msg)
  );
}
