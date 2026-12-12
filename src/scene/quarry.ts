import * as T from "three";
import { clamp, rng, smooth } from "./stone";
import { ridge } from "./terrain";
// This material is removed, never assembled. Each sample retains a rough
// envelope around the architecture until the last pass opens its undercuts.
export function excavation() {
  const w = 112,
    d = 192,
    grid = new T.PlaneGeometry(49.74, 85.25, w, d);
  grid.rotateX(-Math.PI / 2);
  const pos = grid.attributes.position;
  const tone = new Float32Array(pos.count),
    profile = new Float32Array(pos.count * 4);
  const rand = rng(48);
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs(pos.getX(i)),
      z = pos.getZ(i),
      rock = ridge(pos.getX(i), z),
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
    if (z > 34.121) form = x < 7.3 ? 11.9 : 7.75;
    // Reserve the gate, bridges and pillars before cutting the trenches.
    // Otherwise a later stage would need to put rock back into the model.
    const reserve = Math.max(keep, smooth((z - 33.61) * 2), form > 0 ? 1 : 0);
    profile.set(
      [rock + rough + 0.15, trench * (1 - reserve), reserve, form + rough],
      i * 4,
    );
    tone[i] = 0.76 + rand() * 0.19;
  }
  grid.setAttribute(
    "originalHeight",
    new T.BufferAttribute(
      Float32Array.from(tone, (_, i) => profile[i * 4]),
      1,
    ),
  );
  grid.setAttribute("tone", new T.BufferAttribute(tone, 1));
  grid.boundingSphere = new T.Sphere(new T.Vector3(0, 13, 0), 61);
  return {
    geometry: grid,
    update(stage: number) {
      const open = smooth(stage),
        separate = smooth(stage - 1),
        shape = smooth(stage - 2),
        finish = smooth(stage - 3);
      for (let i = 0; i < pos.count; i++) {
        const n = i * 4,
          h = profile[n];
        const offset = (pos.getZ(i) + 43) * 0.0029;
        const cut =
          h * (1 - smooth(open * 1.27 - offset) * profile[n + 1] * 0.69);
        const mass = cut + (h * profile[n + 2] - 0.45 - cut) * separate;
        const level = 36 - 37 * shape;
        const carved = Math.min(mass, Math.max(profile[n + 3], level));
        pos.setY(i, Math.min(carved, 36 - finish * 37.2));
      }
      pos.needsUpdate = true;
      grid.computeVertexNormals();
    },
  };
}
