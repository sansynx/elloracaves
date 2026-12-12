import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";
import { Vector3 } from "three";

const loader = await createServer({
  appType: "custom",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => loader.close());
const { clearance } = await loader.ssrLoadModule("/src/scene/framing.ts");
const { excavation } = await loader.ssrLoadModule("/src/scene/quarry.ts");
const { hillside } = await loader.ssrLoadModule("/src/scene/terrain.ts");
const { temple } = await loader.ssrLoadModule("/src/scene/temple.ts");
const { bindGestures } = await loader.ssrLoadModule(
  "/src/interaction/gestures.ts",
);

const { Tour } = await loader.ssrLoadModule("/src/story/tour.ts");
const { levels } = await loader.ssrLoadModule("/src/audio/soundscape.ts");
test("The cut removes rock continuously and scrubs back deterministically", () => {
  const quarry = excavation();
  const points = quarry.geometry.attributes.position;
  quarry.update(0);
  const initial = points.array.slice();
  const highest = initial.slice();
  for (let step = 1; step <= 24; step++) {
    quarry.update(step / 6);
    for (let j = 1; j < initial.length; j += 3) {
      const y = points.array[j];
      assert.ok(
        y <= highest[j] + 0.0001,
        "Unexpected rise at vertex " + (j - 1) / 3 + " on step " + step,
      );
      highest[j] = y;
    }
  }
  for (let j = 1; j < initial.length; j += 3) assert.ok(points.array[j] < 0);
  quarry.update(0);
  assert.deepEqual(points.array, initial);
});
test("Stone geometry has matching vertex attributes and finite normals", () => {
  for (const geometry of [hillside(), temple()]) {
    const { position, normal, tone } = geometry.attributes;
    assert.equal(position.count % 3, 0);
    assert.equal(normal.count, position.count);
    assert.equal(tone.count, position.count);
    for (const attr of [position, normal, tone])
      assert.ok(attr.array.every(Number.isFinite));
  }
});
test("Camera clearance covers the crown, hall and pavilion and leaves distant views untouched", () => {
  for (const [z, roof] of [
    [-15.45, 28.9],
    [1, 15.6],
    [22.4, 13.6],
  ]) {
    const eye = new Vector3(0, 9, z);
    assert.ok(eye.y + clearance(eye, 6) > roof + 1);
  }
  assert.equal(clearance(new Vector3(0, 25, 85), 6), 0);
});
test("One gesture can orbit, pinch, pan and return to a single finger", () => {
  const canvas = { setPointerCapture() {} };
  const pan = [0, 0];
  let zoom = 1,
    orbits = 0,
    begins = 0;
  const actions = {
    orbit() {
      orbits++;
    },
    pan(x, y) {
      pan[0] += x;
      pan[1] += y;
    },
    zoom(scale) {
      zoom *= scale;
    },
  };
  globalThis.window = { addEventListener() {} };
  globalThis.innerWidth = 390;
  globalThis.innerHeight = 844;
  try {
    bindGestures(canvas, actions, () => begins++);
    const point = (pointerId, clientX, clientY = 200) => ({
      pointerId,
      clientX,
      clientY,
      pointerType: "touch",
    });
    canvas.onpointerdown(point(1, 90));
    canvas.onpointermove(point(1, 91));
    assert.equal(begins, 0);
    canvas.onpointermove(point(1, 100));
    canvas.onpointerdown(point(2, 200));
    canvas.onpointermove(point(2, 250, 180));
    canvas.onpointermove(point(1, 50, 180));
    assert.ok(Math.abs(zoom - 0.5) < 0.0001);
    assert.deepEqual(pan, [0, -20]);
    canvas.onpointerup(point(2, 250, 180));
    canvas.onpointermove(point(1, 65, 180));
    canvas.onpointercancel(point(1, 65, 180));
    canvas.onpointermove(point(1, 30, 180));
    assert.equal(orbits, 2);
    assert.equal(begins, 1);
  } finally {
    delete globalThis.window;
    delete globalThis.innerWidth;
    delete globalThis.innerHeight;
  }
});
test("Opening fades into all seven stages, then stays at the finished view", () => {
  const tour = new Tour(false);
  const seen = new Set();
  assert.equal(tour.title, true);
  for (let i = 0; i < 3600; i++) {
    tour.advance(1 / 60);
    if (tour.mode === "tour") seen.add(Math.round(tour.position));
    assert.ok(tour.veil >= 0 && tour.veil <= 1);
  }
  assert.deepEqual([...seen], [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(tour.finished, true);
  assert.equal(tour.title, false);
  tour.start();
  assert.equal(tour.position, 0);
  assert.equal(tour.finished, false);
});
test("Scrubbing holds a stage and reduced motion waits for explicit playback", () => {
  const tour = new Tour(true);
  tour.advance(1);
  assert.equal(tour.finished, true);
  tour.seek(3);
  for (let i = 0; i < 100; i++) tour.advance(0.1);
  assert.equal(tour.position, 3);
  tour.start();
  tour.seeking = true;
  tour.advance(8);
  assert.equal(tour.position, 0);
  tour.seeking = false;
  for (let i = 0; i < 100; i++) tour.advance(0.1);
  assert.ok(tour.position > 1);
});
test("Wind rises with altitude and chisel strikes stop when carving ends or playback stops", () => {
  assert.ok(levels(2, 110, 1)[0] > levels(2, 20, 1)[0]);
  assert.ok(levels(2, 50, 1)[1] > 0);
  assert.equal(levels(2, 50, 0)[1], 0);
  assert.equal(levels(6, 50, 1)[1], 0);
  assert.equal(levels(0, 50, 1)[1], 0);
  assert.ok(levels(6, 50, 1)[2] > levels(3, 50, 1)[2]);
});
