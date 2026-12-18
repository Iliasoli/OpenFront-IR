import assert from "node:assert/strict";
import { test } from "node:test";
import { createGameRunner, createWorld } from "./dist/engine.mjs";

test("the bundled engine spawns, expands and replays the same world", async () => {
  assert.equal(typeof createGameRunner, "function");
  async function simulate() {
    const world = await createWorld();
    const start = world.stats();
    assert.equal(world.game.inSpawnPhase(), false);
    assert.ok(start.alive > 1);
    assert.ok(start.claimed > 0);
    for (let i = 0; i < 120; i++) assert.ok(world.step());
    const end = world.stats();
    assert.equal(end.ticks, start.ticks + 120);
    assert.ok(end.claimed > start.claimed && end.claimed <= end.land);
    return { end, tiles: world.game.tileStateBuffer().slice() };
  }
  assert.deepEqual(await simulate(), await simulate());
});

test("rejects invalid bot counts before spawning", async () => {
  await assert.rejects(createWorld({ bots: -1 }), RangeError);
});
