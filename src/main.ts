import "./style.css";
import "./ui/notes.css";
import { smooth } from "./scene/stone";
import { Viewer, home } from "./scene/view";
import { chapters, details } from "./story/chapters";
import { Tour, end } from "./story/tour";
import { Soundscape } from "./audio/soundscape";
import { icons, el } from "./ui/elements";
import { fieldNotes } from "./ui/notes";
import { timeline } from "./ui/timeline";

icons();
const canvas = el<HTMLCanvasElement>("stage");
if (
  !canvas.getContext("webgl2", {
    antialias: true,
    powerPreference: "high-performance",
  })
) {
  el("loading").textContent = "Enable WebGL 2 to explore Kailasa.";
  throw Error("WebGL 2 unavailable");
}
const tour = new Tour(matchMedia("(prefers-reduced-motion: reduce)").matches);
new Soundscape(el<HTMLButtonElement>("sound"));
const viewer = new Viewer(canvas, explore);
const notes = fieldNotes(inspect);
const progress = timeline(tour, reset);
const portrait = matchMedia("(max-aspect-ratio: 109/100)");
portrait.addEventListener("change", layout);
let manual = false,
  clean = false,
  detail = -1;
const pins = details.slice(0, 3).map((d, i) => {
  const pin = document.createElement("button");
  pin.className = "marker";
  pin.ariaLabel = d.name;
  const label = document.createElement("span");
  label.textContent = d.name;
  pin.append(label);
  pin.onclick = () => inspect(i);
  el("markers").append(pin);
  return pin;
});

function layout() {
  const outro = portrait.matches && tour.finished && !manual && detail < 0;
  document.body.classList.toggle("outro", outro);
  el("opening").inert = !tour.title && !outro;
  canvas.inert = tour.title || tour.mode === "entering";
  document.body.classList.toggle("entering", tour.mode === "entering");
  el("opening").setAttribute(
    "aria-hidden",
    String(el("opening").inert || clean),
  );
  el("veil").style.opacity = String(tour.veil);
  document.body.classList.toggle("intro", tour.title);
  document.body.classList.toggle("clean", clean);
  el("markers").hidden = !tour.finished || manual || detail >= 0 || clean;
  el("guide").hidden = !tour.finished;
  el("replay").hidden = !tour.finished || outro;
  el("detail").hidden = detail < 0;
  viewer.center(clean || (!tour.cover && detail < 0));
}
function reset() {
  lastPose = -1;
  detail = -1;
  manual = false;
  layout();
}
function explore() {
  if (tour.cover || tour.mode === "entering") return;
  // Keep the selected caption while the visitor inspects it from other angles.
  manual = true;
  layout();
}
function inspect(i: number) {
  manual = false;
  detail = i;
  el("name").textContent = details[i].name;
  el("description").textContent = details[i].body;
  layout();
  viewer.go(details[i].view);
  el("dismiss").focus({ preventScroll: true });
}
function restart(opening = false) {
  if (clean) focus();
  tour.start(opening);
  progress();
  reset();
}
function focus() {
  clean = !clean;
  const button = el("focus");
  button.ariaLabel = button.title = clean ? "Show interface" : "Hide interface";
  layout();
}
function begin() {
  tour.begin();
  layout();
}
el("opening").onclick = () => (tour.finished ? restart() : begin());
el("replay").onclick = () => restart();
el("brand").onclick = () => restart(true);
el("home").onclick = el("dismiss").onclick = reset;
el("more").onclick = () => {
  explore();
  viewer.zoom(0.8);
};
el("less").onclick = () => {
  explore();
  viewer.zoom(1.25);
};
el("focus").onclick = focus;
el("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    if (!tour.title && tour.mode !== "entering") focus();
  }
};
window.onkeydown = (e) => {
  if (document.body.inert || notes.open || e.ctrlKey || e.metaKey || e.altKey)
    return;
  if (tour.title || tour.mode === "entering") {
    if (
      tour.title &&
      !(e.target instanceof HTMLButtonElement) &&
      ["Space", "Enter"].includes(e.code)
    ) {
      e.preventDefault();
      begin();
    }
    return;
  }
  if (e.key === "Escape") {
    if (clean) focus();
    else reset();
    return;
  }
  if (e.target === el("seek") && e.code !== "Space") return;
  if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault();
    if (tour.finished) restart();
    else tour.paused = !tour.paused;
  }
  if (["+", "=", "-"].includes(e.key)) {
    explore();
    viewer.zoom(e.key === "-" ? 1.16 : 0.86);
  }
  const x = Number(e.key === "ArrowLeft") - Number(e.key === "ArrowRight");
  const y = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown");
  if (x || y) {
    explore();
    viewer.orbit(x * 0.13, y * 0.086);
  }
};
function positionPins() {
  const tools = document.querySelector(".tools")!.getBoundingClientRect();
  const top = el("brand").getBoundingClientRect().bottom + 25;
  const bottom = el("ruler").getBoundingClientRect().top - 66;
  pins.forEach((pin, i) => {
    const n = viewer.project(details[i].point);
    const x = Math.round(((n.x + 1) * innerWidth) / 2),
      y = Math.round(((1 - n.y) * innerHeight) / 2);
    pin.hidden =
      x < 26 ||
      x > innerWidth - 26 ||
      y < top ||
      y > bottom ||
      n.z > 1 ||
      (x > tools.left - 24 && y > tools.top - 23 && y < tools.bottom + 23);
    pin.classList.toggle("flip", x > innerWidth - 182);
    pin.style.transform = "translate(" + x + "px," + y + "px)";
  });
}

let last = 0,
  lastPose = -1,
  lastCover = false;
document.addEventListener("visibilitychange", () => (last = 0));
function animate(now: number) {
  const dt = last ? Math.min(0.4, (now - last) * 0.001) : 0;
  last = now;
  const mode = tour.mode;
  if (!document.hidden && !notes.open) tour.advance(dt);
  const switchScene = lastCover !== tour.cover;
  if (switchScene || mode !== tour.mode) layout();
  if (mode === "entering") el("veil").style.opacity = String(tour.veil);
  const t = tour.cover ? end : tour.position;
  if (!manual && detail < 0 && (lastPose !== t || switchScene)) {
    lastPose = t;
    if (tour.cover) viewer.go(home);
    else {
      const i = Math.floor(t);
      viewer.track(
        chapters[i].view,
        chapters[Math.min(i + 1, end)].view,
        smooth(t - i),
        // Pull back across the entrance lawns before settling over today's court.
        i === end - 1 ? Math.sin(Math.PI * smooth(t - i)) ** 2 : 0,
      );
    }
  }
  progress();
  lastCover = tour.cover;
  if (
    viewer.draw(switchScene || tour.reduced || !dt ? 1 : dt, t, tour.seeking)
  ) {
    if (!el("markers").hidden) positionPins();
    if (document.body.inert) {
      // Reveal only the fully textured frame, with the title set in its final font.
      const loading = el("loading");
      document.body.inert = false;
      loading.hidden = true;
    }
  }
  requestAnimationFrame(animate);
}
layout();
const fonts = ["500", "italic 500", "700"].map((weight) =>
  document.fonts.load(weight + ' 18px "Cormorant Garamond"'),
);
void Promise.all([viewer.ready, Promise.allSettled(fonts)]).then(() => {
  requestAnimationFrame(animate);
});
