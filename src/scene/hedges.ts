import * as T from "three";
import { rng, smooth, tau } from "./stone";

// A tile spans two metres. Clusters of elliptical leaves give the surface
// fine detail up close and filter down to mottled greens in aerial views.
function leafTexture() {
  const canvas = document.createElement("canvas");
  const size = 256;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const random = rng(726);
  ctx.fillStyle = "#203118";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  function leaf(x: number, y: number, length: number, angle: number) {
    ctx.beginPath();
    ctx.ellipse(x, y, length, 1.8, angle, 0, tau);
    ctx.fill();
  }
  // Repeat any leaf crossing the edge, including at the four corners.
  const wrap = (x: number) => (x < 6 ? size : x > size - 6 ? -size : 0);
  for (let i = 0; i < 880; i++) {
    const x = random() * size;
    const y = random() * size;
    const hue = 74 + random() * 24;
    const light = 14 + random() * 20;
    for (let j = 0; j < 11; j++) {
      const a = random() * tau;
      const r = random() * 13;
      const u = (x + r * Math.cos(a) + size) % size;
      const v = (y + r * Math.sin(a) + size) % size;
      ctx.fillStyle = `hsl(${hue} 42% ${light + 1.3 * j}%)`;
      const length = 3 + random() * 3;
      const dx = wrap(u),
        dy = wrap(v);
      leaf(u, v, length, a);
      if (dx) leaf(u + dx, v, length, a);
      if (dy) leaf(u, v + dy, length, a);
      if (dx && dy) leaf(u + dx, v + dy, length, a);
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

// Offset from the centreline, height above the soil, and light reaching
// the leaves. The shaded skirt extends through the uneven ground.
const profile = [
  [-0.38, -0.08, 0.18],
  [-0.46, 0.17, 0.44],
  [-0.45, 0.39, 0.72],
  [-0.35, 0.51, 0.91],
  [-0.13, 0.55, 1],
  [0.13, 0.55, 1],
  [0.35, 0.51, 0.91],
  [0.45, 0.39, 0.72],
  [0.46, 0.17, 0.44],
  [0.38, -0.08, 0.18],
];

export type HedgeRow = { path: T.Vector2[]; kind: "lawn" | "entrance" };

export function hedgeGeometry(rows: HedgeRow[]) {
  const positions: number[] = [],
    uv: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const random = rng(702);
  const tangent = new T.Vector2();
  const stride = profile.length;
  // Every row uses the same cross-section. Measure it once for texture UVs.
  const across = [0];
  for (let i = 1; i < stride; i++) {
    const [x, y] = profile[i];
    const [prevX, prevY] = profile[i - 1];
    across.push(across[i - 1] + Math.hypot(x - prevX, y - prevY));
  }
  for (const { path: row, kind } of rows) {
    const entrance = kind === "entrance";
    let distance = 0;
    const phase = random() * tau;
    row.forEach((point, i) => {
      const prev = row[Math.max(0, i - 1)];
      const next = row[Math.min(row.length - 1, i + 1)];
      tangent.subVectors(next, prev).normalize();
      distance += point.distanceTo(prev);
      const end = Math.min(i, row.length - 1 - i);
      const height =
        smooth(end / 2.5) *
        ((entrance ? 1 : 0.74) + 0.085 * Math.sin(distance * 2 + phase));
      const width = (entrance ? 1.19 : 1) * (0.66 + 0.34 * smooth(end / 3));
      const light = 0.65 + 0.11 * Math.sin(phase + distance * 1.3);
      profile.forEach(([offset, y, shade], j) => {
        const index = positions.length / 3;
        const side = offset * width + (random() - 0.5) * 0.08;
        positions.push(
          point.x - tangent.y * side,
          y * height + (random() - 0.5) * 0.085 - (end === 0 ? 0.09 : 0),
          point.y + tangent.x * side,
        );
        const tone = light * shade * (0.74 + random() * 0.52);
        // Golden new growth catches light on the clipped entrance borders.
        const tips =
          smooth((y - 0.28) / 0.27) * random() * (entrance ? 1 : 0.26);
        colors.push(tone * (1 + 2.25 * tips), tone * (1 + 0.71 * tips), tone);
        uv.push(distance * 0.5, across[j] * 0.5 + phase);
        if (i && j) {
          const a = index - stride - 1;
          indices.push(a, a + 1, index, a, index, index - 1);
        }
      });
    });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function gardenHedges(rows: HedgeRow[]) {
  return new T.Mesh(
    hedgeGeometry(rows),
    new T.MeshLambertMaterial({
      map: leafTexture(),
      vertexColors: true,
    }),
  );
}
