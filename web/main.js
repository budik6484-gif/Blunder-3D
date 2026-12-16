import { icon, playback } from "./icons.js";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
const $ = (id) => document.getElementById(id);
const rust = new WebAssembly.Instance(
  new WebAssembly.Module(Uint8Array.from(atob(WASM), (x) => x.charCodeAt(0))),
).exports;
const stage = $("stage"),
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
stage.append(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const world = new T.Scene(),
  camera = new T.PerspectiveCamera(38, 1, 0.03, 250),
  controls = new OrbitControls(camera, renderer.domElement);
controls.minDistance = 1;
controls.maxDistance = 100;
function home() {
  camera.position.set(4, 2.6, 8);
  controls.target.set(0, 0, 0);
  controls.update();
}
home();
new ResizeObserver(() => {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.zoom = Math.min(1, camera.aspect * 0.88);
  camera.updateProjectionMatrix();
  draw();
}).observe(stage);
const grid = new T.GridHelper(24, 24, 0x79849a, 0x79849a);
grid.position.y = -1.9;
grid.material.transparent = true;
grid.material.opacity = 0.19;
world.add(grid, new T.HemisphereLight(0xffffff, 0x9395d6, 1.8));
for (const [x, y, z, c, p] of [
  [4, 6, 4, 0xfff1de, 2.7],
  [-4, 3, -4, 0x9defff, 3.5],
]) {
  const light = new T.DirectionalLight(c, p);
  light.position.set(x, y, z);
  world.add(light);
}
const shapes = {
  Roket: null,
  Kubus: () => new T.BoxGeometry(1.5, 1.5, 1.5),
  Bola: () => new T.SphereGeometry(1, 32, 24),
  Torus: () => new T.TorusGeometry(0.86, 0.29, 24, 64),
  Kerucut: () => new T.ConeGeometry(0.9, 2, 32),
  Silinder: () => new T.CylinderGeometry(0.8, 0.8, 1.7, 32),
  Kristal: () => new T.OctahedronGeometry(1.2),
  Simpul: () => new T.TorusKnotGeometry(0.76, 0.26, 128, 16),
};
function make(o) {
  const group = new T.Group();
  function part(geo, color, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.38,
        metalness: 0.17,
        wireframe: wire,
      }),
    );
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }
  if (o.shape !== "Roket") part(shapes[o.shape](), o.color);
  else {
    const ivory = "#fff2d7",
      steel = "#35405b";
    const shell = new T.LatheGeometry(
      [
        [0.38, -1.2],
        [0.62, -0.65],
        [0.73, 0],
        [0.69, 0.5],
        [0.53, 1],
      ].map(([x, y]) => new T.Vector2(x, y)),
      48,
    );
    part(shell, ivory);
    part(new T.CylinderGeometry(0.01, 0.54, 0.78, 48), o.color, 0, 1.385);
    part(new T.CylinderGeometry(0.55, 0.57, 0.09, 48), steel, 0, 0.95);
    part(new T.CylinderGeometry(0.34, 0.49, 0.35, 32), steel, 0, -1.32);
    part(new T.ConeGeometry(0.32, 0.86, 24), "#ffb22f", 0, -1.85).rotation.x =
      Math.PI;
    part(new T.TorusGeometry(0.32, 0.076, 16, 48), steel, 0, 0.18, 0.696);
    part(new T.SphereGeometry(0.295, 32, 20), "#269bd5", 0, 0.18, 0.7).scale.z =
      0.48;
    part(new T.SphereGeometry(0.058), "#c5faff", -0.1, 0.29, 0.83);
    for (const sign of [-1, 1]) {
      const fin = part(
        new T.SphereGeometry(1, 24, 18),
        o.color,
        0.74 * sign,
        -0.91,
        0,
      );
      fin.scale.set(0.29, 0.83, 0.19);
      fin.rotation.z = 0.4 * sign;
    }
  }
  group.matrixAutoUpdate = false;
  world.add(group);
  return group;
}
const pose = () => [0, 0, 0, 0, 0, 0, 1, 1, 1];
function demo() {
  const p = [0, 0, 0, 0, 0, -14, 1, 1, 1];
  return [
    {
      shape: "Roket",
      color: "#ff5938",
      pose: p,
      keys: {
        0: p,
        60: [0, 0.45, 0, 0, 180, 10, 1, 1, 1],
        120: [0, 0, 0, 0, 360, -14, 1, 1, 1],
      },
    },
    {
      shape: "Kristal",
      color: "#ffbf49",
      pose: [-2, 0.7, 0, 18, 30, 10, 0.37, 0.37, 0.37],
      keys: {},
    },
    {
      shape: "Torus",
      color: "#47cbbd",
      pose: [1.94, -0.57, 0, 45, 0, 23, 0.56, 0.56, 0.56],
      keys: {},
    },
  ];
}
let objects = JSON.parse(localStorage.scene || "null") || demo(),
  index = 0,
  frame = 0,
  playing = false,
  wire = false,
  mode = 0,
  smooth = localStorage.ease === "true",
  groups = [],
  history = [],
  future = [];
const current = () => objects[index];
function snapshot() {
  return JSON.stringify(objects);
}
function remember() {
  stop();
  history.push(snapshot());
  if (history.length > 40) history.shift();
  future = [];
}
function save() {
  localStorage.scene = snapshot();
  $("undo").disabled = !history.length;
  $("redo").disabled = !future.length;
}
function undo(from, to) {
  if (!from.length) return;
  stop();
  to.push(snapshot());
  objects = JSON.parse(from.pop());
  index = Math.min(index, objects.length - 1);
  rebuild();
}
function at(o) {
  const keys = Object.keys(o.keys).map(Number);
  if (!keys.length) return o.pose;
  const a = keys.filter((k) => k <= frame).pop() ?? keys[0],
    b = keys.find((k) => k >= frame) ?? keys[keys.length - 1];
  return o.keys[a].map((v, i) =>
    rust.sample(v, o.keys[b][i], a, b, frame, smooth),
  );
}
const axes = ["X", "Y", "Z"].map((label, i) => {
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.style.color = ["#fc737d", "#64d99e", "#6ea9ff"][i];
  g.innerHTML =
    '<line stroke="currentColor" stroke-width="2"/><circle r="9" fill="currentColor"/><text text-anchor="middle" y="4" font-size="11" font-weight="700" fill="#101828">' +
    label +
    "</text>";
  $("axes").append(g);
  return g;
});
function draw() {
  const inverse = camera.quaternion.clone().invert();
  axes.forEach((g, i) => {
    const v = new T.Vector3().setComponent(i, 26).applyQuaternion(inverse);
    g.setAttribute("transform", "translate(" + v.x + " " + -v.y + ")");
    g.firstChild.setAttribute("x2", -v.x);
    g.firstChild.setAttribute("y2", v.y);
  });

  groups.forEach((g, i) => {
    const ptr = rust.model(...at(objects[i]));
    g.matrix.fromArray(new Float64Array(rust.memory.buffer, ptr, 16));
    g.matrixWorldNeedsUpdate = true;
  });
  renderer.render(world, camera);
}
controls.addEventListener("change", draw);
function rebuild() {
  for (const g of groups) {
    world.remove(g);
    for (const m of g.children) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
  groups = objects.map(make);
  save();
  panel();
  draw();
}
function button(parent, label, fn) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  $(parent).append(b);
  return b;
}
const fields = [];
for (let i = 0; i < 9; i++) {
  if (i % 3 === 0) {
    const s = document.createElement("span");
    s.textContent = ["Posisi", "Rotasi °", "Skala"][i / 3] + "   ·   X   Y   Z";
    $("props").append(s);
  }
  const f = document.createElement("input");
  f.type = "number";
  f.step = "any";
  f.setAttribute(
    "aria-label",
    ["Posisi", "Rotasi", "Skala"][Math.floor(i / 3)] + " " + "XYZ"[i % 3],
  );
  f.onfocus = stop;
  f.onchange = () => {
    if (f.value !== "" && Number.isFinite(+f.value)) {
      remember();
      const p = at(current()).slice();
      p[i] = rust.adjust(i, 0, +f.value);
      edit(p);
      save();
    }
    sync();
  };
  $("props").append(f);
  fields.push(f);
}
function sync() {
  $("time").value = frame;
  $("frame").textContent = String(frame).padStart(3, "0") + " / 120";
  const keyed = !!current().keys[frame];
  $("key").innerHTML = icon("key", keyed) + (keyed ? "Hapus key" : "Keyframe");
  $("ease").textContent = smooth ? "Halus" : "Linear";
  at(current()).forEach((v, i) => {
    if (document.activeElement !== fields[i]) fields[i].value = +v.toFixed(2);
  });
}
for (let i = 0; i <= 120; i += 12) {
  const label = document.createElement("span");
  label.style.left = i / 1.2 + "%";
  label.textContent = i;
  $("ruler").append(label);
}
function jump(direction) {
  stop();
  const keys = Object.keys(current().keys).map(Number);
  frame =
    direction > 0
      ? (keys.find((k) => k > frame) ?? 120)
      : (keys.reverse().find((k) => k < frame) ?? 0);
  sync();
  draw();
}
$("previous").onclick = () => jump(-1);
$("next").onclick = () => jump(1);
function markers() {
  $("markers").replaceChildren();
  for (const k of Object.keys(current().keys)) {
    const s = document.createElement("span");
    s.innerHTML = icon("key", true);
    s.style.left = k / 1.2 + "%";
    $("markers").append(s);
  }
}
function panel() {
  $("count").textContent = objects.length;
  $("objects").replaceChildren();
  objects.forEach((o, i) => {
    const b = button("objects", o.shape + " · " + (i + 1), () => {
      stop();
      index = i;
      panel();
    });
    const dot = document.createElement("i");
    dot.style.background = o.color;
    b.prepend(dot);
    if (index === i) {
      b.className = "active";
      $("selected").textContent = b.textContent;
    }
  });
  $("color").value = current().color;
  $("remove").disabled = objects.length === 1;
  $("copy").disabled = $("add").disabled = objects.length >= 32;
  markers();
  sync();
}
function edit(p) {
  const o = current();
  o.pose = p;
  if (Object.keys(o.keys).length) o.keys[frame] = p;
  markers();
  sync();
  draw();
}
let timer;
function stop() {
  playing = false;
  cancelAnimationFrame(timer);
  playback(false);
}
$("play").onclick = () => {
  if (playing) return stop();
  playing = true;
  playback(true);
  const start = performance.now() - (frame * 1000) / 24;
  function tick(t) {
    if (!playing) return;
    const next = Math.floor(Math.max(0, t - start) * 0.024) % 121;
    if (next !== frame) {
      frame = next;
      sync();
      draw();
    }
    timer = requestAnimationFrame(tick);
  }
  timer = requestAnimationFrame(tick);
};
$("time").oninput = (e) => {
  stop();
  frame = +e.target.value;
  sync();
  draw();
};
$("start").onclick = () => {
  stop();
  frame = 0;
  sync();
  draw();
};
$("ease").onclick = () => {
  smooth = !smooth;
  localStorage.ease = smooth;
  sync();
  draw();
};
$("key").onclick = () => {
  remember();
  const o = current(),
    p = at(o).slice();
  if (o.keys[frame]) {
    delete o.keys[frame];
    o.pose = p;
  } else o.keys[frame] = p;
  save();
  markers();
  sync();
  draw();
};
$("undo").onclick = () => undo(history, future);
$("redo").onclick = () => undo(future, history);
$("color").onchange = (e) => {
  remember();
  current().color = e.target.value;
  rebuild();
};
$("remove").onclick = () => {
  remember();
  objects.splice(index, 1);
  index = Math.max(0, index - 1);
  rebuild();
};
function append(o) {
  remember();
  index = objects.push(o) - 1;
  close();
  rebuild();
  $("objects").scrollTop = 9999;
}
$("copy").onclick = () => {
  const o = JSON.parse(JSON.stringify(current()));
  for (const p of [o.pose, ...Object.values(o.keys)])
    p[0] = rust.adjust(0, p[0], 1);
  append(o);
};
$("home").onclick = () => {
  home();
  draw();
};
$("grid").onclick = () => {
  grid.visible = !grid.visible;
  $("grid").classList.toggle("on", !grid.visible);
  draw();
};
$("wire").onclick = () => {
  wire = !wire;
  $("wire").classList.toggle("on", wire);
  rebuild();
};
$("panel").onclick = () => {
  document.querySelector("aside").hidden =
    !document.querySelector("aside").hidden;
};
const small = matchMedia("(max-width:680px)");
function layout() {
  document.querySelector("aside").hidden = small.matches;
}
layout();
small.addEventListener("change", layout);
const paths = [
  "M3 12a9 5 0 1 0 18 0 9 5 0 1 0-18 0M12 3a5 9 0 1 0 0 18 5 9 0 1 0 0-18",
  "M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3",
  "M4 10a8 8 0 1 1 1 7M3 4v7h7",
  "M3 14v7h7M14 3h7v7M21 3 3 21",
];
const modes = [
  "Orbit · Cubit untuk zoom",
  "Geser · X dan Y",
  "Putar · X dan Y",
  "Skala · Geser ke kanan",
];
function tool(i) {
  mode = i;
  controls.enabled = i === 0;
  $("hint").textContent = modes[i];
  [...$("tools").children].forEach((b, j) => b.classList.toggle("on", i === j));
}
paths.forEach((d, i) => {
  const b = button("tools", "", () => tool(i));
  b.title = modes[i];
  b.setAttribute("aria-label", modes[i]);
  b.innerHTML =
    '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="' +
    d +
    '"/></svg>';
});
tool(0);
let drag;
const canvas = renderer.domElement;
canvas.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary) {
    drag = null;
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, p: at(current()).slice(), moved: false };
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  if (mode && !drag.moved) remember();
  drag.moved = true;
  if (!mode) return;
  const p = drag.p.slice(),
    s =
      (camera.position.distanceTo(controls.target) * 0.69) /
      (stage.clientHeight * camera.zoom);
  function adjust(i, v) {
    p[i] = rust.adjust(i, p[i], v);
  }
  if (mode === 1) {
    adjust(0, dx * s);
    adjust(1, -dy * s);
  }
  if (mode === 2) {
    adjust(3, dy);
    adjust(4, dx);
  }
  if (mode === 3)
    for (let i = 6; i <= 8; i++)
      adjust(i, p[i] * (Math.exp((dx - dy) / 160) - 1));
  edit(p);
});
canvas.addEventListener("pointerup", (e) => {
  if (!drag) return;
  if (!drag.moved) {
    const r = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      {
        x: ((e.clientX - r.left) / r.width) * 2 - 1,
        y: 1 - ((e.clientY - r.top) / r.height) * 2,
      },
      camera,
    );
    const hit = ray.intersectObjects(groups, true)[0];
    if (hit) {
      index = groups.indexOf(hit.object.parent);
      panel();
    }
  }
  drag = null;
  save();
});
canvas.addEventListener("pointercancel", () => {
  drag = null;
  save();
});
function open(title) {
  stop();
  $("overlay").hidden = false;
  $("title").textContent = title;
  $("body").replaceChildren();
}
function close() {
  $("overlay").hidden = true;
}
$("close").onclick = close;
$("add").onclick = () => {
  open("Tambah objek");
  for (const shape of Object.keys(shapes))
    button("body", shape, () =>
      append({ shape, color: "#6c9bff", pose: pose(), keys: {} }),
    );
};
function valid(p) {
  return (
    Array.isArray(p) &&
    p.length === 9 &&
    p.every((v, i) => Number.isFinite(v) && rust.adjust(i, 0, v) === v)
  );
}
function replace(list) {
  if (
    !Array.isArray(list) ||
    !list.length ||
    list.length > 32 ||
    !list.every(
      (o) =>
        Object.keys(shapes).includes(o.shape) &&
        typeof o.color === "string" &&
        /^#[a-f0-9]{6}$/i.test(o.color) &&
        valid(o.pose) &&
        o.keys &&
        o.keys.constructor === Object &&
        Object.entries(o.keys).every(
          ([k, p]) =>
            String(+k) === k &&
            Number.isInteger(+k) &&
            +k >= 0 &&
            +k <= 120 &&
            valid(p),
        ),
    )
  )
    throw Error();
  remember();
  objects = list;
  index = frame = 0;
  home();
  close();
  rebuild();
}
$("project").onclick = () => {
  open("Proyek · Tersimpan otomatis");
  button("body", "Proyek baru", () =>
    replace([{ shape: "Kubus", color: "#7a9bff", pose: pose(), keys: {} }]),
  );
  button("body", "Demo roket", () => replace(demo()));
  button("body", "Ekspor JSON", () => {
    open("Tekan lama untuk menyalin");
    const a = document.createElement("textarea");
    a.value = snapshot();
    $("body").append(a);
    a.select();
  });
  button("body", "Impor JSON / MCP", () => {
    open("Tempel JSON adegan");
    const a = document.createElement("textarea");
    $("body").append(a);
    button("body", "Impor", () => {
      try {
        replace(JSON.parse(a.value));
      } catch {
        $("title").textContent = "Data adegan tidak valid";
      }
    });
    const note = document.createElement("p");
    note.textContent =
      "MCP · https://blunder-3d-mcp.vercel.app/api/mcp · Gunakan create_scene atau animation_demo.";
    $("body").append(note);
  });
};
const themes = {
  Sistem: [],
  Grafit: [],
  Terang: [
    "#e0e5ed",
    "#f8faff",
    "#e5eaf3",
    "#cdd5e2",
    "#182339",
    "#525e74",
    "#492fc7",
    "#fff",
    "#fafbff",
  ],
  Laut: [
    "#081524",
    "#102439",
    "#1b3852",
    "#244664",
    "#ecf6ff",
    "#99bad8",
    "#61d6ff",
    "#072333",
    "#214360",
  ],
  Hutan: [
    "#101d1b",
    "#192d29",
    "#25433a",
    "#355449",
    "#e7fff3",
    "#9dc4b1",
    "#83e1a6",
    "#10251b",
    "#25483c",
  ],
  Anggur: [
    "#1d1629",
    "#2b213d",
    "#403151",
    "#493964",
    "#fff2ff",
    "#c2aeda",
    "#daaeff",
    "#211035",
    "#493562",
  ],
  Senja: [
    "#261819",
    "#392728",
    "#503634",
    "#614040",
    "#fff5e8",
    "#dfbfb2",
    "#ff9d80",
    "#38160e",
    "#553832",
  ],
};
const media = matchMedia("(prefers-color-scheme: dark)");
let dark = media.matches;
for (const name in themes) $("theme").add(new Option(name, name));
$("theme").value = localStorage.theme || "Sistem";
function theme() {
  const name = $("theme").value;
  localStorage.theme = name;
  const colors =
    themes[name === "Sistem" ? (dark ? "Grafit" : "Terang") : name];
  [
    "bg",
    "bar",
    "btn",
    "line",
    "text",
    "muted",
    "accent",
    "ink",
    "stage",
  ].forEach((n, i) =>
    document.body.style.setProperty("--" + n, colors[i] || ""),
  );
}
window.setDark = (v) => {
  dark = v;
  theme();
};
media.addEventListener("change", (e) => window.setDark(e.matches));
$("theme").onchange = theme;
theme();
rebuild();
