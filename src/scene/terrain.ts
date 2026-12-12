import { Stone, rng, smooth, type V } from "./stone";
import { pillar } from "./carvings";

// West is +Z. Sweep a single open profile around the court, including both
// rear bends. Shared samples prevent gaps between the rock and the plateau.
export function ridge(x: number, z: number) {
  return (
    33.8 -
    21 * smooth((z + 15) / 57) +
    0.67 * Math.sin(0.245 * x + 0.13 * z) +
    0.38 * Math.cos(0.78 * z + x * 0.51) +
    0.123 * Math.sin(x * 2 + z * 1.13)
  );
}
export function plateau(x: number, z: number) {
  const d = Math.max(
    0,
    Math.hypot(Math.max(0, Math.abs(x) - 18), Math.max(0, -z - 36)) - 5,
  );
  return (
    ridge(x, z) +
    smooth(d / 20) *
      (2.3 * Math.sin(0.11 * x + 0.21 * z) +
        1.16 * Math.sin(0.32 * x - 0.13 * z) +
        0.09 * d)
  );
}
interface Rim {
  x: number;
  z: number;
  nx: number;
  nz: number;
}
function outline() {
  const rim: Rim[] = [];
  function add(x: number, z: number, nx: number, nz: number) {
    rim.push({ x, z, nx, nz });
  }
  for (let i = 0; i < 192; i++) add(-23, 41 - (77 * i) / 192, -1, 0);
  for (let i = 0; i < 26; i++) {
    const a = (Math.PI * i) / 52;
    add(
      -18 - 5 * Math.cos(a),
      -36 - 5 * Math.sin(a),
      -Math.cos(a),
      -Math.sin(a),
    );
  }
  for (let i = 0; i < 90; i++) add(-18 + (36 * i) / 90, -41, 0, -1);
  for (let i = 0; i < 26; i++) {
    const a = (Math.PI * i) / 52;
    add(18 + 5 * Math.sin(a), -36 - 5 * Math.cos(a), Math.sin(a), -Math.cos(a));
  }
  for (let i = 0; i <= 192; i++) add(23, -36 + (77 * i) / 192, 1, 0);
  return rim;
}
export function hillside() {
  const b = new Stone(),
    rand = rng(192),
    rim = outline();
  b.box(0, -0.65, -1.23, 55, 0.6, 84.6, 0.97);
  let prev: V[] = [];
  const layers = 32;
  for (let k = 0; k < rim.length; k++) {
    const { x, z, nx, nz } = rim[k];
    // The cliff steps forward on both sides of the western entrance.
    const point = (y: number, d: number): V => {
      const px = x + nx * d;
      const apron = smooth((z - 34) / 7) * smooth(d / 8);
      const offset =
        2.5 +
        1.75 * Math.sin(px * 0.38) +
        1.2 * Math.cos(px * 0.81) +
        0.36 * Math.sin(px * 1.69);
      return [px, y, z + nz * d + apron * offset * 0.66];
    };
    const u = k * 0.4;
    const shift =
      0.31 * Math.sin(u * 0.44) + 0.19 * Math.sin(u * 1.63) + 0.19 * rand();
    const upper = ridge(x, z);
    const row: V[] = [
      point(-0.22, 3.59),
      point(4.97, 3.59),
      point(5.2, shift * 0.56 - 0.26),
    ];
    for (let j = 0; j <= layers; j++) {
      const h = j / layers;
      const y = 5.37 + (upper - 5.37) * h;
      const level = y + 0.26 * Math.sin(0.53 * u) + 0.12 * Math.sin(u * 0.143);
      const ledge =
        0.136 * Math.tanh(3.1 * Math.sin(level * 1.36 + Math.sin(0.16 * u))) +
        0.21 * Math.sin(level * 0.61 + 0.159 * u);
      const fracture = 0.086 * Math.sin(0.86 * y + 2.1 * u) + rand() * 0.14;
      const taper = smooth((h - 0.79) / 0.21);
      const d = shift + ledge + fracture + 0.62 * h + 0.88 * taper;
      row.push(point(y, d));
    }
    for (let i = 0; i < 30; i++) {
      const d = 3.36 + i * 1.15 + i * i * 0.115;
      const [px, , pz] = point(0, d);
      row.push(point(plateau(px, pz), d));
    }
    if (k)
      for (let j = 1; j < row.length; j++) {
        const tone =
          j === 1
            ? 0.22
            : j === 2
              ? 0.44
              : j <= layers + 3
                ? 0.81 + 0.134 * rand()
                : 1.71;
        b.quad(prev[j - 1], row[j - 1], row[j], prev[j], tone);
      }
    if (k === 0 || k === rim.length - 1) {
      for (let j = 1; j < row.length; j++) {
        const a = row[j - 1],
          c = row[j];
        const face = (v: V, h: number): V => {
          const [px, py, pz] = v;
          const y = py - (py + 0.22) * h;
          const recess =
            Math.sin(h * Math.PI) *
            (0.68 * Math.sin(px * 1.37) +
              0.28 * Math.sin(y * 3.5) +
              0.47 * Math.cos(px * 0.62 + y * 0.4));
          return [px, y, pz + recess * 0.36];
        };
        for (let step = 0; step < 12; step++) {
          const h = step / 12,
            next = (step + 1) / 12;
          b.quad(face(a, h), face(c, h), face(c, next), face(a, next), 0.76);
        }
      }
    }
    prev = row;
  }
  function gallery(
    x: number,
    z: number,
    angle: number,
    n: number,
    span: number,
  ) {
    for (let j = 0; j <= n; j++) {
      const u = (j / n - 0.5) * span;
      b.at(
        x + Math.cos(angle) * u,
        0,
        z - Math.sin(angle) * u,
        angle,
        1,
        () => {
          pillar(b, 0, 0.27, 0, 4.7, 0.985);
          b.box(0, 0.01, -1.44, span / n + 0.065, 0.34, 4.21, 0.85);
          b.box(0, 4.784, -0.456, span / n + 0.078, 0.744, 2.17, 0.76);
          if (j % 4 === 0) b.box(0, 0, -1.78, 1.44, 5.03, 3.73, 0.51);
        },
      );
    }
  }
  for (const s of [-1, 1]) gallery(s * 23.18, 2.5, (-s * Math.PI) / 2, 21, 74);
  gallery(0, -41.14, 0, 10, 35);
  // A low, irregular horizon across the open side of the court. Keep the
  // approach level near the gate and raise only the distant valley floor.
  b.box(0, -2.24, 87, 730, 2.12, 92, 1.753);
  let previous: V[] = [];
  for (let band = 0; band <= 32; band++) {
    const z = 133 + band * 7;
    const row: V[] = [];
    for (let i = 0; i <= 104; i++) {
      const x = (i - 52) * 7;
      const height =
        smooth(band / 14) *
        (14 +
          Math.sin(x * 0.059 + z * 0.015) * 6 +
          Math.cos(z * 0.105 + x * 0.04) * 4 +
          Math.sin(x * 0.15 + z * 0.08) * 1.51);
      row.push([x, height - 0.12, z]);
      if (band && i)
        b.quad(previous[i - 1], row[i - 1], row[i], previous[i], 1.71);
    }
    previous = row;
  }

  return b.bake(0.016);
}
