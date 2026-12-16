const shapes = [
  "Kubus",
  "Bola",
  "Torus",
  "Kerucut",
  "Silinder",
  "Kristal",
  "Simpul",
];
const tools = [
  {
    name: "create_scene",
    description:
      "Create an importable Blunder 3D scene. Positions in world units, rotation around Y in degrees over 5 seconds. Paste the result into Proyek > Impor.",
    inputSchema: {
      type: "object",
      required: ["objects"],
      additionalProperties: false,
      properties: {
        objects: {
          type: "array",
          minItems: 1,
          maxItems: 32,
          items: {
            type: "object",
            additionalProperties: false,
            required: ["shape"],
            properties: {
              shape: { type: "string", enum: shapes },
              color: { type: "string", pattern: "^#[0-9a-fA-F]{6}$" },
              x: { type: "number", minimum: -50, maximum: 50 },
              y: { type: "number", minimum: -50, maximum: 50 },
              z: { type: "number", minimum: -50, maximum: 50 },
              spin: { type: "number", minimum: -3600, maximum: 3600 },
            },
          },
        },
      },
    },
  },
  {
    name: "animation_demo",
    description: "Generate an animated three-object example for Blunder 3D.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
];
export function rpc(msg) {
  const { id, method, params } = msg || {};
  const error = (code, message) => ({
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code, message },
  });
  if (msg?.jsonrpc !== "2.0" || typeof method !== "string")
    return error(-32600, "Invalid request");
  if (id === undefined) return null;
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  switch (method) {
    case "initialize":
      return ok({
        protocolVersion: ["2025-03-26", "2025-06-18", "2025-11-25"].includes(
          params?.protocolVersion,
        )
          ? params.protocolVersion
          : "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "blunder-3d", version: "0.1.0" },
      });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools });
    case "tools/call": {
      const objs =
        params?.name === "animation_demo"
          ? [
              { shape: "Simpul", spin: 360 },
              { shape: "Kubus", x: 2, spin: -180, color: "#ffa642" },
              { shape: "Kristal", x: -2, spin: 720, color: "#aa77ff" },
            ]
          : params?.name === "create_scene"
            ? params.arguments?.objects
            : null;
      if (!Array.isArray(objs) || !objs.length || objs.length > 32)
        return error(-32602, "Expected 1–32 objects");
      const scene = [];
      for (const obj of objs) {
        const {
          shape,
          x = 0,
          y = 0,
          z = 0,
          color = "#38bfad",
          spin = 0,
        } = obj || {};
        if (
          !shapes.includes(shape) ||
          typeof color !== "string" ||
          !/^#[a-f0-9]{6}$/i.test(color) ||
          ![x, y, z].every((v) => Number.isFinite(v) && Math.abs(v) <= 50) ||
          !Number.isFinite(spin) ||
          Math.abs(spin) > 3600
        )
          return error(-32602, "Invalid object");
        const pose = [x, y, z, 0, 0, 0, 1, 1, 1];
        scene.push({
          shape,
          color,
          pose,
          keys: spin ? { 0: pose, 120: [x, y, z, 0, spin, 0, 1, 1, 1] } : {},
        });
      }
      return ok({ content: [{ type: "text", text: JSON.stringify(scene) }] });
    }
    default:
      return error(-32601, "Method not found");
  }
}
export default function handler(req, res) {
  res.setHeader("Allow", "POST");
  if (req.method !== "POST") return res.status(405).end();
  if (
    req.headers.origin &&
    req.headers.origin !== "https://" + req.headers.host
  )
    return res.status(403).end();
  if (!req.headers["content-type"]?.startsWith("application/json"))
    return res.status(415).end();
  const result = rpc(req.body);
  return result ? res.status(200).json(result) : res.status(202).end();
}
