import { createWorld } from "./dist/engine.mjs";

const ticks = Number(process.argv[2] ?? 500);
if (!Number.isSafeInteger(ticks) || ticks < 1) {
  throw new Error("Usage: npm run engine -- [positive tick count] [seed]");
}
const world = await createWorld({ seed: process.argv[3] });
console.log("After spawning", world.stats());
for (let i = 0; i < ticks; i++) {
  if (!world.step()) break;
}
console.log("Final state", world.stats());
