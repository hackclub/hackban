"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { Button, Icon, IconButton } from "~/app/_components/ui";
import { BUILD_TIME, isNewerBuild, isStaleAssetError } from "~/app/_components/version";

// Keeps tabs that stay open across a deploy working:
// - Every tRPC response carries the server's build time (see react.tsx), and tabs also check /api/version when
//   they come back into view and every few minutes. A newer build shows a small "Refresh" prompt.
// - Once a newer build is known, in-app links do a full page load, so the next click lands on the new version.
// - If the old code does crash (a missing chunk, or data in a shape it doesn't know), the error screens reload
//   the page on their own instead of showing Next's "client-side exception" page.

let stale = false;
const listeners = new Set<() => void>();

function markStale() {
  if (stale) return;
  stale = true;
  listeners.forEach((l) => l());
}

/** Feed a server build time seen on any response. */
export function noteServerBuild(built: string | null | undefined) {
  if (isNewerBuild(built)) markStale();
}

export const updateAvailable = () => stale;

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useUpdateAvailable() {
  return useSyncExternalStore(subscribe, updateAvailable, () => false);
}

let lastCheck = 0;
/** Ask the server which build it runs (at most every 30 seconds unless forced). */
export async function checkForUpdate(force = false) {
  if (stale || !BUILD_TIME) return stale;
  if (!force && Date.now() - lastCheck < 30_000) return stale;
  lastCheck = Date.now();
  try {
    const res = await fetch("/api/version", { cache: "no-store" });
    if (res.ok) noteServerBuild(((await res.json()) as { built?: string | null }).built);
  } catch {}
  return stale;
}

const RELOAD_KEY = "hackban:update-reload";

/** Reload once; if we already reloaded in the last minute, don't (the new build itself is broken). Returns whether it reloaded. */
export function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {}
  window.location.reload();
  return true;
}

function isInAppLink(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.("a[href]");
  if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== "_self") || a.hasAttribute("download")) return null;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin || url.pathname.startsWith("/api/")) return null;
  // Same page, different hash: let the browser scroll.
  if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) return null;
  return url;
}

/** Watches for new builds and shows the refresh prompt. Mounted once in the root layout. */
export function UpdatePrompt() {
  const available = useUpdateAvailable();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!BUILD_TIME) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void checkForUpdate();
    };
    const onOnline = () => void checkForUpdate(true);
    // Old chunks 404 after a deploy; a failed <script>/<link> load or a ChunkLoadError means this tab is stale.
    const onResourceError = (e: Event) => {
      const t = e.target as Element | null;
      const src = t instanceof HTMLScriptElement ? t.src : t instanceof HTMLLinkElement ? t.href : "";
      if (src.includes("/_next/static/")) void checkForUpdate(true);
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      if (isStaleAssetError(e.reason)) markStale();
    };
    // Once stale, in-app links do a full load, so navigating picks up the new build instead of mixing old and new code.
    const onClick = (e: MouseEvent) => {
      if (!stale) return;
      const url = isInAppLink(e);
      if (!url) return;
      e.preventDefault();
      e.stopPropagation();
      window.location.assign(url.href);
    };
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void checkForUpdate();
    }, 5 * 60_000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("error", onResourceError, true);
    window.addEventListener("unhandledrejection", onRejection);
    document.addEventListener("click", onClick, true);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("error", onResourceError, true);
      window.removeEventListener("unhandledrejection", onRejection);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  if (!available || dismissed) return null;
  return (
    <div
      role="status"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-[1000] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-modal)] py-1.5 pr-1.5 pl-4 text-sm text-[var(--color-text)] shadow-lg"
    >
      <span>Hackban has been updated.</span>
      <Button variant="primary" onClick={() => window.location.reload()}>
        Refresh
      </Button>
      <IconButton aria-label="Dismiss" title="Later" onClick={() => setDismissed(true)}>
        <Icon name="close" />
      </IconButton>
    </div>
  );
}

/** Body of error.tsx / global-error.tsx: reloads by itself when the crash came from an old build. */
export function CrashScreen({ error, reset }: { error: Error & { digest?: string }; reset?: () => void }) {
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!isStaleAssetError(error) && !updateAvailable()) await checkForUpdate(true);
      if (cancelled) return;
      if (isStaleAssetError(error) || updateAvailable()) setReloading(reloadOnce());
    })();
    return () => {
      cancelled = true;
    };
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center text-[var(--color-text)]">
      {reloading ? (
        <p className="text-sm text-[var(--color-text-subtle)]">Hackban was updated. Loading the new version…</p>
      ) : (
        <>
          <h1 className="text-lg font-semibold">Something went wrong</h1>
          <p className="max-w-sm text-sm text-[var(--color-text-subtle)]">
            Refreshing the page usually fixes it. Your boards are safe.
          </p>
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => window.location.reload()}>
              Refresh
            </Button>
            {reset && <Button onClick={reset}>Try again</Button>}
          </div>
          {error.digest && <p className="text-xs text-[var(--color-text-subtlest)]">Error {error.digest}</p>}
        </>
      )}
    </div>
  );
}
