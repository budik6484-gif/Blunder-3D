import { rpc } from "./api/mcp.js";
import assert from "node:assert/strict";
import test from "node:test";
const call = (method, params) => rpc({ jsonrpc: "2.0", id: 1, method, params });
test("MCP handshake and tools", () => {
  assert.equal(call("initialize").result.serverInfo.name, "blunder-3d");
  assert.equal(call("tools/list").result.tools.length, 2);
  assert.equal(
    rpc({ jsonrpc: "2.0", method: "notifications/initialized" }),
    null,
  );
});
test("animated scene and validation", () => {
  const scene = JSON.parse(
    call("tools/call", { name: "animation_demo" }).result.content[0].text,
  );
  assert.equal(scene[0].keys[120][4], 360);
  assert.equal(
    call("tools/call", {
      name: "create_scene",
      arguments: { objects: scene.map((o) => ({ shape: o.shape, x: 60 })) },
    }).error.code,
    -32602,
  );
});

import { readFileSync } from "node:fs";
test("Editor uses SVG icons without emoji", () => {
  for (const file of ["main.js", "icons.js", "index.html", "style.css"]) {
    const src = readFileSync("web/" + file, "utf8");
    assert.doesNotMatch(src, /\p{Extended_Pictographic}|[↶↷◆◇☷▦Ⅱ＋⌄⌖✕]/u);
  }
});
