import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";

const options = {
  bundle: true,
  target: "es2022",
  loader: { ".bin": "binary" },
  tsconfig: "../../tsconfig.base.json",
};

await build({
  ...options,
  entryPoints: ["engine.mjs"],
  outfile: "dist/engine.mjs",
  platform: "neutral",
  format: "esm",
});

// Inline the demo and map so index.html also works over file://.
const demo = await build({
  ...options,
  entryPoints: ["viewer.mjs"],
  format: "iife",
  minify: true,
  write: false,
});
const html = await readFile("index.html", "utf8");
await writeFile(
  "dist/index.html",
  html.replace("/* bundle */", () => demo.outputFiles[0].text),
);
