import * as T from "three";
import { rng, tau } from "./stone";
import { plateau } from "./terrain";
export function trees() {
  const rand = rng(874),
    positions: number[] = [],
    uv: number[] = [],
    anchors: number[] = [],
    shades: number[] = [];
  // Bake contact shadows once. The sun falls from the southwest, so the
  // largest patch sits north and east of the trunk. Coordinates match meadow UVs.
  const mask = document.createElement("canvas");
  mask.width = mask.height = 768;
  const ctx = mask.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 768, 768);
  ctx.translate(384, 384);
  ctx.scale(3, 3);
  function shade(x: number, z: number, r: number, strength: number) {
    const gradient = ctx.createRadialGradient(x, z, 0, x, z, r);
    gradient.addColorStop(0, "rgba(0,0,0," + strength + ")");
    gradient.addColorStop(0.56, "rgba(0,0,0," + strength * 0.63 + ")");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, z - r, r * 2, r * 2);
  }
  function tree(x: number, y: number, z: number, k: number) {
    shade(x, z, k * 1.94, 0.74);
    shade(x + 1.07 * k, z - 3.1 * k, k * 3.21, 0.68);
    const variation = rand();
    for (let j = 0; j < 3; j++) {
      for (let v = 0; v < 6; v++) {
        anchors.push(x, y, z);
        shades.push(variation);
      }
      const a = (j * tau) / 3 + rand() * 0.26;
      const dx = 2.7 * k * Math.cos(a),
        dz = 2.7 * k * Math.sin(a),
        h = 4.4 * k;
      positions.push(
        x - dx,
        y - 0.22,
        z - dz,
        x + dx,
        y - 0.22,
        z + dz,
        x + dx,
        y + h,
        z + dz,
        x - dx,
        y - 0.22,
        z - dz,
        x + dx,
        y + h,
        z + dz,
        x - dx,
        y + h,
        z - dz,
      );
      uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
      // Overlapping layers leave a continuous crown when looking straight down.
      const shift = j * 0.26;
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const px = dx * u * 0.81 - dz * v * 0.72,
          pz = dz * u * 0.81 + dx * v * 0.72;
        anchors.push(x, y, z);
        shades.push(variation);
        positions.push(x + px, y + k * (2.44 + shift + 0.42 * v), z + pz);
        uv.push(0.5 + 0.48 * u, 0.691 + v * 0.29);
      }
    }
  }

  // Keep the basalt apron clear. Scrub grows in clumps higher up the
  // escarpment, while the larger trees flank the approach to the west.
  for (let group = 0; group < 138; group++) {
    const side = rand() < 0.5 ? 1 : -1;
    const cx = group < 88 ? side * (39 + rand() * 61) : rand() * 132 - 66;
    const cz = group < 88 ? rand() * 75 - 39 : -51 - rand() * 49;
    const count = 1 + Math.floor(rand() * 6);
    for (let j = 0; j < count; j++) {
      const x = cx + (rand() - 0.5) * 10,
        z = cz + (rand() - 0.5) * 8;
      if (z > 40 || (Math.abs(x) < 36 && z > -49)) continue;
      tree(x, plateau(x, z) - 0.46, z, 0.24 + rand() ** 3 * 1.24);
    }
  }
  for (let i = 0; i < 150; i++) {
    const s = i % 2 ? 1 : -1;
    const z = 49 + rand() * 80;
    const x = s * (32 + rand() * 62);
    const besideWalk = z > 51 && z < 61;
    tree(x, -0.14, besideWalk ? z + 11 : z, 0.69 + rand() * 1.55);
  }
  for (const side of [-1, 1]) {
    tree(side * 13, -0.12, 49, 0.46);
    tree(side * 24, -0.12, 53, 1.47);
    tree(side * 28, -0.12, 49, 1.06);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("anchor", new T.Float32BufferAttribute(anchors, 3));
  geo.setAttribute("variation", new T.Float32BufferAttribute(shades, 1));
  const shadow = new T.CanvasTexture(mask);
  shadow.flipY = false;
  return { geometry: geo, shadow };
}
