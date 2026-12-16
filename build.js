import { build } from "esbuild";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
execFileSync(
  "cargo",
  ["build", "--release", "--target", "wasm32-unknown-unknown"],
  { stdio: "inherit" },
);
const wasm = fs.readFileSync(
  "target/wasm32-unknown-unknown/release/blunder.wasm",
  "base64",
);
for (const outdir of ["dist", "app/src/main/assets"]) {
  fs.mkdirSync(outdir, { recursive: true });
  await build({
    entryPoints: ["web/main.js"],
    bundle: true,
    minify: true,
    outdir,
    target: "chrome85",
    define: { WASM: JSON.stringify(wasm) },
  });
  for (const file of ["index.html", "style.css"])
    fs.copyFileSync("web/" + file, outdir + "/" + file);
}
