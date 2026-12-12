import { ArrowUpRight, ChevronDown, createElement, MoveUpRight } from "lucide";
import { chapters, details } from "../story/chapters";
import { el } from "./elements";

// Keep native touch inertia and keyboard scrolling inside the reader. Its
// custom track follows the content and handles direct thumb manipulation.
function scrollbar() {
  const view = el("pages"),
    rail = el("rail"),
    thumb = el("thumb");
  let travel = 0,
    extent = 0,
    offset = 0;
  function update() {
    extent = view.scrollHeight - view.clientHeight;
    rail.hidden = extent <= 1;
    const height = Math.max(
      36,
      (rail.clientHeight * view.clientHeight) / Math.max(1, view.scrollHeight),
    );
    travel = Math.max(0, rail.clientHeight - height);
    thumb.style.height = height + "px";
    thumb.style.transform =
      "translateY(" + (travel * view.scrollTop) / Math.max(extent, 1) + "px)";
  }
  function move(event: PointerEvent) {
    if (rail.hasPointerCapture(event.pointerId) && travel)
      view.scrollTop =
        ((event.clientY - rail.getBoundingClientRect().top - offset) * extent) /
        travel;
  }
  rail.onpointerdown = (event) => {
    offset =
      event.target === thumb
        ? event.clientY - thumb.getBoundingClientRect().top
        : thumb.offsetHeight / 2;
    rail.setPointerCapture(event.pointerId);
    move(event);
  };
  rail.onpointermove = move;
  view.onscroll = update;
  const observer = new ResizeObserver(update);
  observer.observe(view);
  view.querySelectorAll("article").forEach((item) => observer.observe(item));
  return update;
}

// Single-select accordion. Keep the panels in flow so interrupted CSS
// transitions reverse from their current size, including on rapid taps.
function chapterList(list: HTMLElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let active: HTMLButtonElement | undefined;
  function expand(button: HTMLButtonElement, open: boolean) {
    button.setAttribute("aria-expanded", String(open));
    el(button.getAttribute("aria-controls")!).inert = !open;
  }

  chapters.forEach((chapter, i) => {
    const row = document.createElement("div");
    const heading = document.createElement("h4");
    const button = document.createElement("button");
    const number = document.createElement("small");
    number.textContent = String(i + 1).padStart(2, "0");
    const arrow = createElement(ChevronDown);
    arrow.setAttribute("aria-hidden", "true");
    button.append(number, chapter.title, arrow);
    heading.append(button);

    const panel = document.createElement("div");
    panel.id = "step-" + i;
    panel.className = "chapter";
    const body = document.createElement("p");
    body.textContent = chapter.body;
    panel.append(body);
    button.setAttribute("aria-controls", panel.id);
    row.append(heading, panel);
    list.append(row);
    function reveal() {
      if (active === button && !panel.inert) {
        row.scrollIntoView({
          block: "nearest",
          behavior: reduced.matches ? "instant" : "smooth",
        });
      }
    }
    panel.ontransitionend = (event) => {
      if (event.propertyName === "grid-template-rows") reveal();
    };
    expand(button, false);
    button.onclick = () => {
      const open = active !== button;
      if (active) expand(active, false);
      if (open) expand(button, true);
      active = open ? button : undefined;
      if (open && reduced.matches) reveal();
    };
  });
}

export function fieldNotes(inspect: (i: number) => void) {
  const dialog = el<HTMLDialogElement>("notes");
  const update = scrollbar();
  const tabs = document.querySelectorAll<HTMLButtonElement>("#sections button");
  const show = (id: string) => {
    tabs.forEach((tab) =>
      tab.setAttribute("aria-pressed", String(tab.dataset.page === id)),
    );
    dialog
      .querySelectorAll("article")
      .forEach((page) => (page.hidden = page.id !== id));
    el("pages").scrollTop = 0;
    update();
  };
  dialog
    .querySelectorAll<HTMLButtonElement>("[data-page]")
    .forEach((button) => {
      button.onclick = () => show(button.dataset.page!);
    });
  el("guide").onclick = () => {
    dialog.showModal();
    show("history");
  };
  // Keep the reader modal and in its original layout until the exit has
  // finished. Native close() immediately restores focus to the page.
  async function close(place?: number) {
    if (!dialog.open || dialog.classList.contains("closing")) return;
    dialog.classList.add("closing");
    await Promise.allSettled(dialog.getAnimations().map((a) => a.finished));
    dialog.close();
    dialog.classList.remove("closing");
    if (place !== undefined) inspect(place);
  }
  dialog.oncancel = (event) => {
    event.preventDefault();
    void close();
  };
  el("close").onclick = () => void close();
  dialog.onclick = (event) => {
    if (
      event.target === dialog &&
      event.clientX < dialog.getBoundingClientRect().left
    )
      void close();
  };
  dialog.querySelectorAll("a").forEach((link) => {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(createElement(ArrowUpRight));
  });
  chapterList(el("sequence"));
  details.forEach((detail, i) => {
    const button = document.createElement("button");
    const number = document.createElement("small");
    number.textContent = String(i + 1).padStart(2, "0");
    button.append(number, detail.name, createElement(MoveUpRight));
    button.onclick = () => void close(i);
    el("places").append(button);
  });
  return dialog;
}
