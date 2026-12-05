import assert from "node:assert/strict";
import { test } from "bun:test";
import { MutationObserver, QueryObserver } from "@tanstack/react-query";

import { createQueryClient } from "~/trpc/query-client";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * A board invalidation from a mutation's own onSettled is deferred while that
 * mutation still counts as in flight. It must still run once the mutation
 * finishes, even when onSettled awaits other work first (e.g. starring a board
 * awaits the workspace list refetch, and Starred boards only updated on reload).
 */
test("board invalidations from a slow onSettled run once the mutation finishes", async () => {
  const client = createQueryClient();
  let fetches = 0;
  const key = [["board", "starred"], { type: "query" }];
  const unsub = new QueryObserver(client, { queryKey: key, queryFn: async () => ++fetches }).subscribe(() => undefined);
  await sleep(5);
  assert.equal(fetches, 1);

  await new MutationObserver(client, {
    mutationFn: async () => "ok",
    onSettled: async () => {
      void client.invalidateQueries({ queryKey: key });
      await sleep(20); // like awaiting a non-board refetch
    },
  }).mutate();
  await sleep(10);
  assert.equal(fetches, 2);
  unsub();
});

test("board invalidations still wait while another mutation is in flight", async () => {
  const client = createQueryClient();
  let fetches = 0;
  const key = [["board", "get"], { input: { id: "b" }, type: "query" }];
  const unsub = new QueryObserver(client, { queryKey: key, queryFn: async () => ++fetches }).subscribe(() => undefined);
  await sleep(5);
  let release!: () => void;
  const slow = new MutationObserver(client, { mutationFn: () => new Promise<void>((r) => (release = r)) }).mutate();
  await sleep(5);
  await client.invalidateQueries({ queryKey: key });
  await sleep(10);
  assert.equal(fetches, 1, "deferred while mutating");
  release();
  await slow;
  await sleep(10);
  assert.equal(fetches, 2, "runs after the last mutation settles");
  unsub();
});
