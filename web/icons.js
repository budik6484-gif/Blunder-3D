const paths = {
  project: "M6 9l6 6 6-6",
  undo: "M9 4l-6 6 6 6M3 10h11a6 6 0 0 1 0 12",
  redo: "M15 4l6 6-6 6M21 10H10a6 6 0 0 0 0 12",
  panel: "M3 4h18v16H3zM15 4v16",
  home: "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
  grid: "M3 3h18v18H3zM9 3v18m6 0V3M3 9h18M3 15h18",
  wire: "M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10",
  start: "M5 5v14M19 5 9 12l10 7z",
  play: "M6 4l13 8-13 8z",
  pause: "M6 5h4v14H6zM14 5h4v14h-4z",
  add: "M12 5v14M5 12h14",
  close: "M5 5l14 14M19 5 5 19",
  key: "M12 2 22 12 12 22 2 12z",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  remove: "M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7",
  previous: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
};
export function icon(name, solid = false) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="' +
    (solid ? "currentColor" : "none") +
    '"><path d="' +
    paths[name] +
    '"/></svg>'
  );
}
export function playback(playing) {
  const b = document.getElementById("play");
  b.innerHTML = icon(playing ? "pause" : "play", true);
  b.title = playing ? "Jeda" : "Putar animasi";
  b.setAttribute("aria-label", b.title);
}
for (const id of Object.keys(paths)) {
  const b = document.getElementById(id);
  if (!b) continue;
  b.insertAdjacentHTML(id === "project" ? "beforeend" : "afterbegin", icon(id));
  if (b.title) b.setAttribute("aria-label", b.title);
}
playback(false);
