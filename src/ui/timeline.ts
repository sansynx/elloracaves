import { el } from "./elements";
import { chapters } from "../story/chapters";
import { end, type Tour } from "../story/tour";

export function timeline(tour: Tour, reset: () => void) {
  const seek = el<HTMLInputElement>("seek");
  seek.max = String(end);
  function select(value: number) {
    const restoreView = !tour.seeking || tour.mode !== "tour";
    tour.seek(value);
    if (restoreView || tour.finished) reset();
  }
  const stops = chapters.map((chapter, i) => {
    const button = document.createElement("button");
    button.className = "stop";
    button.style.left = (100 * i) / end + "%";
    const label = document.createElement("span");
    label.textContent = chapter.short;
    button.append(label);
    button.onclick = () => select(i);
    button.ariaLabel = chapter.short;
    el("stops").append(button);
    return button;
  });
  // Keep the native range for keyboard and assistive technology. A drag
  // owns playback until release, even outside the timeline or on cancellation.
  seek.oninput = () => select(seek.valueAsNumber);
  let pointer: number | undefined;
  seek.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = event.pointerId;
    tour.seeking = true;
    tour.seek(seek.valueAsNumber);
    reset();
  };
  function release(event?: PointerEvent) {
    if (event && event.pointerId !== pointer) return;
    pointer = undefined;
    tour.seeking = false;
  }
  window.addEventListener("pointerup", release, true);
  window.addEventListener("pointercancel", release, true);
  window.addEventListener("blur", () => release());
  seek.onkeydown = (e) => {
    const step = (
      { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 1, ArrowDown: -1 } as Record<
        string,
        number
      >
    )[e.key];
    if (step) {
      e.preventDefault();
      select(Math.round(tour.position) + step);
    }
  };
  let last = -1;
  return () => {
    if (last === tour.position) return;
    const index = Math.round(tour.position);
    el("ruler").style.setProperty("--pos", (tour.position * 100) / end + "%");
    seek.value = String(tour.position);
    if (last < 0 || Math.round(last) !== index) {
      seek.setAttribute("aria-valuetext", chapters[index].short);
      stops.forEach((button, i) => {
        button.classList.toggle("current", i === index);
        button.classList.toggle("done", i <= index);
        button.setAttribute("aria-pressed", String(i === index));
      });
    }
    last = tour.position;
  };
}
