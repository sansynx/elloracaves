# Kailasa Temple at Ellora

[Explore Cave 16 in 3D](https://elloratemples.pages.dev) · Maharashtra, India

Drag the timeline backwards and the temple disappears into the hillside. Play it forwards to see how carvers could have cut trenches, isolated a mass of basalt and worked down from the roof to the courtyard.

[![Kailasa Temple on desktop with the seven stages of excavation](docs/images/desktop.webp)](https://elloratemples.pages.dev)

## Explore the site

Click or tap to begin. Drag the scene to orbit, scroll or pinch to zoom, and use the speaker to hear a quiet bansuri-style flute loop. You can drag the timeline to any point or use the arrow keys when the timeline has focus.

At **Present day**, open **Field notes** for the history, sources and six architectural close-ups. Try **Details → Western gateway** for a view from the garden path.

<p align="center">
  <img src="docs/images/phone.webp" width="31%" alt="Opening screen on a phone">
  <img src="docs/images/gardens.webp" width="31%" alt="Aerial view of the excavated courtyard and garden paths">
  <img src="docs/images/notes.webp" width="31%" alt="Field notes on the history of Ellora">
</p>

## How it works

[Three.js and TypeScript](src/scene/) generate the temple, cliffs and gardens in the browser. A [moving cut plane](src/scene/quarry.ts) reveals the architecture from the top down. [GLSL shaders](src/scene/materials/) blend basalt, plaster and weathering. The [timeline and camera positions](src/story/chapters.ts) define the seven stages.

This is an interpretation of the exterior. The carving sequence, colours, sculptures and landscaping are approximate. See [sources and asset credits](CREDITS.md).

## Run locally

Use Node.js 22.12 or newer and a browser with WebGL 2.

```sh
git clone https://github.com/sansynx/elloracaves.git
cd elloracaves
npm ci
npm run dev
```

Run `npm test` for regression tests and `npm run format:check` to check formatting. `npm run build` type-checks the code and builds the static site in `dist/`. Use `npm run preview` to serve that build locally.
