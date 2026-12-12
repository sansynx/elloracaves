import { ArrowUpRight, createElement, MoveUpRight } from "lucide";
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
  el("close").onclick = () => dialog.close();
  dialog.onclick = (event) => {
    if (
      event.target === dialog &&
      event.clientX < dialog.getBoundingClientRect().left
    )
      dialog.close();
  };
  dialog.querySelectorAll("a").forEach((link) => {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(createElement(ArrowUpRight));
  });
  chapters.slice(0, -1).forEach((chapter, i) => {
    const row = document.createElement("details");
    row.innerHTML =
      "<summary><small>0" +
      (i + 1) +
      "</small>" +
      chapter.title +
      "</summary><p>" +
      chapter.body +
      "</p>";
    el("sequence").append(row);
  });
  details.forEach((detail, i) => {
    const button = document.createElement("button");
    button.innerHTML = "<small>0" + (i + 1) + "</small>" + detail.name;
    button.append(createElement(MoveUpRight));
    button.onclick = () => {
      dialog.close();
      inspect(i);
    };
    el("places").append(button);
  });
  return dialog;
}
