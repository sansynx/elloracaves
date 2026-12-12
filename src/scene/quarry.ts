import * as T from "three";
import { clamp, rng, smooth } from "./stone";
import { ridge } from "./terrain";
// Both the stone envelope and the detail clipping plane use this level.
// A backwards scrub must cover sculptures and their shadows again.
export function carvingLevel(stage: number) {
  return 36 - 37.2 * smooth(stage - 3);
}

// Duplicate the rim for independent wall normals. Keep the top of the wall
// welded to the moving height field and the foot below the courtyard floor.
const layers = 12;
const stride = layers + 1;
function closedGrid(w: number, d: number) {
  const top = new T.PlaneGeometry(56, 94, w, d);
  top.rotateX(-Math.PI / 2);
  top.translate(0, 0, 1);
  const cols = w + 1;
  const rim: number[] = [];
  for (let x = 0; x < w; x++) rim.push(x);
  for (let z = 0; z < d; z++) rim.push(z * cols + w);
  for (let x = w; x > 0; x--) rim.push(d * cols + x);
  for (let z = d; z > 0; z--) rim.push(z * cols);
  const vertices = top.attributes.position;
  const base = vertices.count;
  const points = new Float32Array((base + rim.length * stride + 1) * 3);
  points.set(vertices.array);
  const indices = Array.from(top.getIndex()!.array);
  const center = base + stride * rim.length;
  points[center * 3 + 1] = -2;
  for (let i = 0; i < base; i++) {
    // Natural setbacks along the exposed western face.
    const x = vertices.getX(i),
      z = vertices.getZ(i);
    const edge = smooth((Math.abs(x) - 22) / 6);
    const setback =
      0.6 * Math.sin(0.71 * x) +
      0.36 * Math.cos(1.42 * x) +
      0.16 * Math.sin(3.4 * x);
    points[3 * i + 2] +=
      smooth((z - 31) / 17) * ((1 - edge) * setback - 6.5 * edge);
  }
  for (let i = 0; i < rim.length; i++) {
    const a = base + stride * i,
      b = base + stride * ((i + 1) % rim.length);
    const x = points[3 * rim[i]],
      z = points[3 * rim[i] + 2];
    for (let j = 0; j <= layers; j++) {
      const h = j / layers;
      const fault =
        z > 41
          ? Math.sin(Math.PI * h) *
            (0.24 * Math.sin(3 * x + 8 * h) +
              0.36 * Math.sin(25 * h + x * 0.35) +
              0.25 * Math.cos(1.2 * x + 4 * h))
          : 0;
      points.set([x, -2, z + fault], 3 * (a + j));
      if (j < layers)
        indices.push(a + j, b + j, b + j + 1, a + j, b + j + 1, a + j + 1);
    }
    indices.push(center, a + layers, b + layers);
  }
  const grid = new T.BufferGeometry();
  grid.setIndex(indices);
  const pos = new T.BufferAttribute(points, 3);
  grid.setAttribute("position", pos);
  return { grid, pos, rim, base };
}

export function excavation() {
  const { grid, pos, rim, base } = closedGrid(128, 208);
  const tone = new Float32Array(pos.count),
    profile = new Float32Array(base * 4);
  const rand = rng(48);
  for (let i = 0; i < base; i++) {
    const x = Math.abs(pos.getX(i)),
      z = pos.getZ(i),
      rock =
        ridge(pos.getX(i), z) -
        smooth((z - 42) / 7) * (2.3 + Math.sin(pos.getX(i) * 0.44)),
      rough = rand() * 0.278;
    const core = Math.max(x - 14.43, Math.abs(z + 1.21) - 29.4);
    const moat = Math.min(core, 24.9 - x, z + 42.64, 37 - z);
    const trench = smooth((moat - 1.651) / 1.61);
    const keep = clamp(1 - core * 1.75);
    let form = -0.68;
    if (x < 13.47 && z > -26.51 && z < 10.24) form = 8.17;
    if (x < 10.19 && z > -10.02 && z < 10.61) form = 17.45;
    if (x < 7.33 && z > -22.9 && z < -8)
      form =
        16.2 + Math.max(0, 13.24 - 1.25 * Math.max(x, Math.abs(z + 15.48)));
    if (x < 13.7 && z > -3.8 && z < 5.9) form = Math.max(form, 15.69);
    if (x < 5.4 && z > 8 && z < 13.92) form = 14.6;
    if (x < 13.6 && z < -8 && z > -26.6 && x > 7.33) form = 14.18;
    if (x < 5.31 && Math.abs(z - 22.43) < 5.1) form = 14.73;
    if (x < 2.36 && z > 13 && z < 36) form = Math.max(form, 7.82);
    if (Math.abs(x - 10.44) < 2.15 && Math.abs(z - 20.79) < 2.191) form = 17.21;
    if (x > 11.44 && x < 15.86 && Math.abs(z - 28.21) < 3.1) form = 5.4;
    // The gallery recesses stay filled until the carving pass reaches them.
    const gallery = (x > 22 && x < 27 && z < 33) || (z < -39.9 && z > -45.2);
    if (gallery) form = 5.65;
    if (z > 33 && z < 42.2 && x < 23.4) form = x < 7.3 ? 12.6 : 7.83;
    if (z > 37 && z < 47.5 && x > 16.98 && x < 23) form = 8.01;
    // Reserve the gate, bridges and pillars before cutting the trenches.
    // Otherwise a later stage would need to put rock back into the model.
    const height = rock + rough + 0.15;
    const reserve = gallery
      ? (form + rough + 0.45) / height
      : Math.max(keep, smooth((z - 33.61) * 2), form > 0 ? 1 : 0);
    profile.set([height, trench * (1 - reserve), reserve, form + rough], i * 4);
    tone[i] = 0.79 + rand() * 0.15;
  }
  tone.fill(0.84, base);
  grid.setAttribute(
    "originalHeight",
    new T.BufferAttribute(
      Float32Array.from(tone, (_, i) => (i < base ? profile[i * 4] : 45)),
      1,
    ),
  );
  grid.setAttribute("tone", new T.BufferAttribute(tone, 1));
  grid.boundingSphere = new T.Sphere(new T.Vector3(0, 13, 0), 66);
  return {
    geometry: grid,
    update(stage: number) {
      const open = smooth(stage),
        separate = smooth(stage - 1),
        shape = smooth(stage - 2),
        finish = carvingLevel(stage);
      for (let i = 0; i < base; i++) {
        const n = i * 4,
          h = profile[n];
        const offset = (pos.getZ(i) + 43) * 0.0029;
        const cut =
          h * (1 - smooth(open * 1.27 - offset) * profile[n + 1] * 0.69);
        const mass = cut + (h * profile[n + 2] - 0.45 - cut) * separate;
        const level = 36 - 37 * shape;
        const carved = Math.min(mass, Math.max(profile[n + 3], level));
        pos.setY(i, Math.min(carved, finish));
      }
      for (let i = 0; i < rim.length; i++) {
        const height = pos.getY(rim[i]);
        for (let j = 0; j < layers; j++)
          pos.setY(base + stride * i + j, height - ((height + 2) * j) / layers);
      }
      pos.needsUpdate = true;
      grid.computeVertexNormals();
    },
  };
}
