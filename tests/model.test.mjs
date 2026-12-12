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
const { orbitEye } = await loader.ssrLoadModule("/src/scene/framing.ts");
const { excavation, carvingLevel } = await loader.ssrLoadModule(
  "/src/scene/quarry.ts",
);
const { hillside, plateau } = await loader.ssrLoadModule(
  "/src/scene/terrain.ts",
);
const { temple } = await loader.ssrLoadModule("/src/scene/temple.ts");
const { bindGestures } = await loader.ssrLoadModule(
  "/src/interaction/gestures.ts",
);

const { Tour, secondsPerStep } =
  await loader.ssrLoadModule("/src/story/tour.ts");
const { Soundscape } = await loader.ssrLoadModule("/src/audio/soundscape.ts");
test("The cut removes rock continuously and scrubs back deterministically", () => {
  const quarry = excavation();
  const points = quarry.geometry.attributes.position;
  quarry.update(0);
  const initial = points.array.slice();
  const highest = initial.slice();
  for (let step = 1; step <= 4 * secondsPerStep * 60; step++) {
    const stage = step / (secondsPerStep * 60);
    quarry.update(stage);
    const limit = carvingLevel(stage);
    for (let j = 1; j < initial.length; j += 3) {
      const y = points.array[j];
      if (y > highest[j] + 0.0001 || y > limit + 0.0001)
        assert.fail(
          "Unexpected surface height at vertex " +
            (j - 1) / 3 +
            " on frame " +
            step,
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
    const eye = new Vector3();
    orbitEye(eye, new Vector3(), new Vector3(0, 9, z), 0, Math.PI / 2, 3, 6);
    assert.ok(eye.y > roof + 1);
  }
  const eye = new Vector3();
  orbitEye(eye, new Vector3(), new Vector3(0, 25, 0), 0, 0, 85, 6);
  assert.deepEqual(eye, new Vector3(0, 25, 85));
});
test("One gesture can orbit, pinch, pan and return to a single finger", () => {
  const canvas = { setPointerCapture() {} };
  const pan = [0, 0];
  const tilts = [];
  let zoom = 1,
    orbits = 0,
    begins = 0;
  const actions = {
    orbit(_, tilt) {
      tilts.push(tilt);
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
    canvas.onpointermove(point(1, 165, 185));
    canvas.onpointermove(point(1, 165, 205));
    assert.equal(tilts.at(-2), 0);
    assert.ok(tilts.at(-1) > 0);
    canvas.onpointercancel(point(1, 65, 180));
    canvas.onpointermove(point(1, 30, 180));
    assert.equal(orbits, 4);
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
  tour.advance(120);
  assert.equal(tour.title, true);
  assert.equal(tour.cover, true);
  assert.equal(tour.position, 0);
  tour.begin();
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
test("Releasing a drag resumes immediately at the fractional stage", () => {
  const tour = new Tour(false);
  tour.start();
  tour.seeking = true;
  for (const point of [0, 2.54, 6, 3.96]) {
    tour.seek(point);
    tour.advance(0.3);
    assert.equal(tour.position, point);
  }
  tour.seeking = false;
  tour.advance(1 / 60);
  assert.equal(tour.position, 3.96 + 1 / (60 * secondsPerStep));
  tour.paused = true;
  tour.seek(1.35);
  tour.advance(1);
  assert.equal(tour.position, 1.35);
});

test("Scrubbing holds a stage and reduced motion waits for explicit playback", () => {
  const tour = new Tour(true);
  tour.advance(1);
  assert.equal(tour.title, true);
  tour.begin();
  assert.equal(tour.cover, false);
  assert.equal(tour.position, 0);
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
test("Sound is opt-in and reuses a single flute loop with soft fades", async (t) => {
  const requests = [],
    fades = [];
  let starts = 0;
  const source = { connect: () => output, start: () => starts++ };
  const output = {
    connect() {},
    gain: { setTargetAtTime: (value, _, tau) => fades.push([value, tau]) },
  };
  class Audio {
    resume() {}
    suspend() {}
    decodeAudioData() {}
    createBufferSource() {
      return source;
    }
    createGain() {
      return output;
    }
  }
  const button = {
    setAttribute(name, value) {
      this[name] = value;
    },
  };
  globalThis.document = { addEventListener() {} };
  globalThis.window = globalThis;
  globalThis.AudioContext = Audio;
  t.mock.method(globalThis, "fetch", async (url) => {
    requests.push(url);
    return new Response(new ArrayBuffer(8));
  });
  try {
    new Soundscape(button);
    assert.equal(requests.length, 0);
    for (const attempt of [1, 2, 3]) {
      button.onclick();
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(button["aria-pressed"], String(attempt !== 2));
    }
    assert.deepEqual(requests, ["/assets/audio/bansuri.mp3"]);
    assert.equal(starts, 1);
    assert.equal(source.loop, true);
    assert.equal(output.gain.value, 0);
    assert.deepEqual(
      fades.map(([gain]) => gain),
      [1, 0, 1],
    );
    assert.ok(fades.every(([, tau]) => tau > 0));
  } finally {
    delete globalThis.AudioContext;
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("Changing the cover for uncut rock is concealed even at low frame rates", () => {
  for (const frame of [1 / 60, 1 / 24, 0.17, 0.4]) {
    const tour = new Tour(false);
    tour.begin();
    while (tour.cover) tour.advance(frame);
    assert.equal(tour.veil, 1);
    assert.equal(tour.position, 0);
    tour.begin();
    tour.advance(0.4);
    assert.ok(!tour.cover);
    tour.start(true);
    tour.seek(1);
    assert.equal(tour.cover, false);
    assert.equal(tour.position, 1);
    assert.equal(tour.veil, 0);
  }
});

test("No open edges at the rim, front face or base when the trenches descend", () => {
  const quarry = excavation();
  const { position } = quarry.geometry.attributes;
  const index = quarry.geometry.index.array;
  for (const phase of [0, 0.57, 1.18, 2.6, 3.73]) {
    quarry.update(phase);
    // Adjacent faces can have different normals at one point. Weld by
    // position and check every edge has exactly two incident triangles.
    const ids = new Map();
    const welded = Array.from({ length: position.count }, (_, i) => {
      const key = [position.getX(i), position.getY(i), position.getZ(i)].join(
        ",",
      );
      if (!ids.has(key)) ids.set(key, ids.size);
      return ids.get(key);
    });
    const edges = new Map();
    for (let i = 0; i < index.length; i++) {
      const a = welded[index[i]],
        b = welded[index[i % 3 === 2 ? i - 2 : i + 1]];
      const key = Math.min(a, b) * position.count + Math.max(a, b);
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
    for (const n of edges.values()) assert.equal(n, 2);
  }
});

test("Low orbits stay above the intact plateau around the entire rim", () => {
  const eye = new Vector3(),
    sight = new Vector3();
  for (const stage of [0, 0.57, 1.18, 1.6]) {
    for (const [x, z] of [
      [0, 0],
      [-16, -28],
      [16, 34],
    ]) {
      const aim = new Vector3(x, 3, z);
      for (const range of [12, 28, 43, 70, 98, 120, 151]) {
        for (let degree = 0; degree < 360; degree++) {
          orbitEye(
            eye,
            sight,
            aim,
            (degree * Math.PI) / 180,
            0.113,
            range,
            stage,
          );
          if (eye.z <= 44) assert.ok(eye.y > plateau(eye.x, eye.z) + 0.4);
        }
      }
    }
  }
});
test("Three full turns each way preserve height, target and zoom at the side cliffs", () => {
  const eye = new Vector3(),
    sight = new Vector3();
  for (const stage of [0, 1.18, 2, 3, 3.7, 4, 5, 6]) {
    for (const aim of [
      new Vector3(0, 10.5, 6),
      new Vector3(-16, 3, -28),
      new Vector3(16, 25, 34),
    ]) {
      for (const [range, tilt] of [
        [116, 0.113],
        [93, 0.113],
        [46, 0.113],
        [30, 0.113],
        [22, 0.45],
        [12, 1.25],
        [21, 1.49],
        [151, 1.49],
      ]) {
        orbitEye(eye, sight, aim, 0, tilt, range, stage);
        const y = eye.y,
          target = sight.clone(),
          distance = eye.distanceTo(sight);
        for (let degree = -1080; degree <= 1080; degree++) {
          orbitEye(
            eye,
            sight,
            aim,
            (degree * Math.PI) / 180,
            tilt,
            range,
            stage,
          );
          assert.equal(eye.y, y);
          assert.ok(sight.equals(target));
          assert.ok(Math.abs(distance - eye.distanceTo(sight)) < 1e-8);
        }
      }
    }
  }
});

test("Each hedge is a continuous strip with no triangles spanning the paths", async () => {
  const { hedgeGeometry } = await loader.ssrLoadModule("/src/scene/hedges.ts");
  const { Vector2 } = await import("three");
  const row = (kind, z) => ({
    kind,
    path: Array.from(
      { length: 31 },
      (_, i) => new Vector2(i * 0.14, z + Math.sin(i / 12)),
    ),
  });
  const geometry = hedgeGeometry([row("entrance", 48), row("lawn", 72)]);
  const { position, normal, uv, color } = geometry.attributes;
  for (const attribute of [position, normal, uv, color]) {
    assert.equal(attribute.count, position.count);
    assert.ok(attribute.array.every(Number.isFinite));
  }
  // Join the triangles by their shared vertices. Only the two planted
  // rows should remain, with all vertices connected within each row.
  const parent = Array.from({ length: position.count }, (_, i) => i);
  function root(i) {
    while (i !== parent[i]) i = parent[i];
    return i;
  }
  const indices = geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2];
    parent[root(b)] = root(a);
    parent[root(c)] = root(a);
  }
  assert.equal(new Set(parent.map(root)).size, 2);
  assert.notEqual(root(0), root(position.count - 1));
});

test("Terrain covers the valley and both side views all the way to the outer ridges", () => {
  // Project the actual triangles onto a metre grid. Camera cutaways only
  // change height, so missing cells expose the sky at any timeline stage.
  const geometry = hillside();
  const { position } = geometry.attributes;
  const radius = 440,
    width = radius * 2 + 1;
  const ground = new Uint8Array(width * width);
  for (let i = 0; i < position.count; i += 3) {
    const ax = position.getX(i),
      az = position.getZ(i);
    const bx = position.getX(i + 1),
      bz = position.getZ(i + 1);
    const cx = position.getX(i + 2),
      cz = position.getZ(i + 2);
    const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    if (!area) continue;
    const minX = Math.max(-radius, Math.ceil(Math.min(ax, bx, cx)));
    const maxX = Math.min(radius, Math.floor(Math.max(ax, bx, cx)));
    const minZ = Math.max(-radius, Math.ceil(Math.min(az, bz, cz)));
    const maxZ = Math.min(radius, Math.floor(Math.max(az, bz, cz)));
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / area;
        const v = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / area;
        if (u >= 0 && v >= 0 && u + v <= 1)
          ground[(z + radius) * width + x + radius] = 1;
      }
    }
  }
  for (let z = -radius; z <= radius; z++) {
    for (let x = -radius; x <= radius; x++) {
      const d = x * x + z * z;
      if (
        d >= 60 ** 2 &&
        d <= radius ** 2 &&
        !ground[(z + radius) * width + x + radius]
      )
        assert.fail(`Terrain gap at x=${x}, z=${z}`);
    }
  }
});
