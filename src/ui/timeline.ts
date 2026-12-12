import { el } from "./elements";
import { chapters } from "../story/chapters";
import { end, type Tour } from "../story/tour";

export function timeline(tour: Tour, reset: () => void) {
  const seek = el<HTMLInputElement>("seek");
  const stops = chapters.map((chapter, i) => {
    const button = document.createElement("button");
    button.className = "stop";
    button.style.left = (100 * i) / end + "%";
    button.innerHTML = "<span>" + chapter.short + "</span>";
    button.onclick = () => {
      tour.seek(i);
      reset();
    };
    button.ariaLabel = chapter.short;
    el("stops").append(button);
    return button;
  });
  seek.oninput = () => {
    tour.seek(+seek.value);
    reset();
  };
  seek.onchange = () => {
    tour.seek(Math.round(+seek.value));
    reset();
  };
  // Tapping the first diamond at zero does not change the range value.
  seek.onclick = () => {
    if (tour.title) {
      tour.begin();
      reset();
    }
  };
  seek.onpointerdown = () => {
    tour.seeking = true;
  };
  window.addEventListener("pointerup", () => {
    tour.seeking = false;
  });
  window.addEventListener("pointercancel", () => {
    tour.seeking = false;
  });
  seek.onkeydown = (e) => {
    const step = (
      { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 1, ArrowDown: -1 } as Record<
        string,
        number
      >
    )[e.key];
    if (step) {
      e.preventDefault();
      tour.seek(Math.round(tour.position) + step);
      reset();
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
