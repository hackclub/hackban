import assert from "node:assert/strict";
import { test } from "bun:test";

import { reorder } from "~/server/api/pos";

/** Apply reorder's updates and read the ids back in pos order. */
const run = (rows: { id: string; pos: string | null }[], id: string, afterId: string | null) => {
  const pos = new Map(rows.map((r) => [r.id, r.pos]));
  const updates = reorder(rows, id, afterId);
  for (const u of updates) pos.set(u.id, u.pos);
  const order = [...pos].sort(([, a], [, b]) => (a! < b! ? -1 : 1)).map(([x]) => x);
  return { order, updates: updates.length };
};

test("unplaced boards all get keys in the new order", () => {
  const rows = ["a", "b", "c", "d"].map((id) => ({ id, pos: null }));
  assert.deepEqual(run(rows, "d", null), { order: ["d", "a", "b", "c"], updates: 4 });
  assert.deepEqual(run(rows, "a", "c").order, ["b", "c", "a", "d"]);
  assert.deepEqual(run(rows, "b", "d").order, ["a", "c", "d", "b"]);
});

test("a mix of placed and new boards keeps the shown order around the move", () => {
  const rows = [{ id: "a", pos: "a0" }, { id: "b", pos: "a1" }, { id: "new", pos: null }];
  assert.deepEqual(run(rows, "a", "new"), { order: ["b", "new", "a"], updates: 3 });
});

test("once every board is placed only the moved one changes", () => {
  const rows = [{ id: "a", pos: "a0" }, { id: "b", pos: "a1" }, { id: "c", pos: "a2" }];
  assert.deepEqual(run(rows, "c", "a"), { order: ["a", "c", "b"], updates: 1 });
  assert.deepEqual(run(rows, "a", null).order, ["a", "b", "c"]);
  // An afterId that's gone (moved away meanwhile) puts the board last.
  assert.deepEqual(run(rows, "a", "zzz").order, ["b", "c", "a"]);
});
