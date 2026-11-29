import { test } from "bun:test";
import assert from "node:assert/strict";

import { isNewerBuild, isStaleAssetError } from "~/app/_components/version";

const mine = "2026-11-29T10:00:00.000Z";

test("isNewerBuild only flags a strictly newer server build", () => {
  assert.equal(isNewerBuild("2026-11-29T10:05:00.000Z", mine), true);
  assert.equal(isNewerBuild(mine, mine), false);
  // A fresh tab hitting an old replica mid-rollout isn't told to "update" backwards.
  assert.equal(isNewerBuild("2026-11-29T09:00:00.000Z", mine), false);
  assert.equal(isNewerBuild(null, mine), false);
  assert.equal(isNewerBuild("garbage", mine), false);
  assert.equal(isNewerBuild("2026-11-29T10:05:00.000Z", ""), false);
});

test("isStaleAssetError recognizes missing-chunk errors", () => {
  const chunk = Object.assign(new Error("Loading chunk 123 failed."), { name: "ChunkLoadError" });
  assert.equal(isStaleAssetError(chunk), true);
  assert.equal(isStaleAssetError(new Error("Loading CSS chunk app-layout failed")), true);
  assert.equal(isStaleAssetError(new TypeError("Failed to fetch dynamically imported module: /x.js")), true);
  assert.equal(isStaleAssetError(new TypeError("Cannot read properties of undefined (reading 'map')")), false);
  assert.equal(isStaleAssetError("ChunkLoadError"), false);
  assert.equal(isStaleAssetError(null), false);
});
