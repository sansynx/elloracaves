# Ellora Caves

[Explore Kailasa Temple](https://elloratemples.pages.dev) · Cave 16, Maharashtra, India

Click or tap to begin. The tour plays through seven stages of rock-cut construction, from the first trenches to the present-day courtyard. Drag the timeline to revisit any moment. Drag the scene to look around, pinch or scroll to zoom, and tap the speaker for sound. At the end, open **Field notes** for the history, six architectural close-ups and sources.

![Desktop opening with Kailasa Temple and the construction timeline](docs/images/desktop.webp)

<p align="center">
  <img src="docs/images/phone.webp" width="31%" alt="Opening on a phone">
  &nbsp;
  <img src="docs/images/notes.webp" width="31%" alt="Field notes on a phone">
</p>

## How it works

TypeScript and Three.js generate the temple, cliffs and trees. A closed rock mesh and a moving cut plane reveal the architecture and its shadows from the top down. GLSL shaders blend basalt, plaster and weathering. Web Audio fades in a quiet, original bansuri-style flute loop when you enable sound.

The model illustrates the exterior. Excavation timing, sculpture, colour and landscaping are interpretive. The [historical overview](https://en.wikipedia.org/wiki/Kailasa_Temple,_Ellora) and [site description](https://whc.unesco.org/en/list/243/) are linked in the tour.

## Run locally

Use Node.js 22.12 or newer and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

Run `npm test` for regression checks. `npm run build` type-checks the project and builds the static site in `dist/` with Vite.

[Asset credits](CREDITS.md)
