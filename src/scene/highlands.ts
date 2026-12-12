import { smooth, type Stone, type V } from "./stone";

// Keep the entrance gardens flat. Beyond them, rolling foothills lead to
// broken ridgelines at several depths, with a lower saddle down the valley.
function elevation(x: number, z: number) {
  const r = Math.hypot(x, z);
  const rise = smooth((r - 132) / 100);
  const upland = 1 - smooth((z + 62) / 145);
  const folds =
    12 * Math.sin(x * 0.031 + z * 0.017) +
    8 * Math.cos(z * 0.049 - x * 0.009) +
    4 * Math.sin(x * 0.084 - z * 0.066) +
    2 * Math.cos(x * 0.16 + z * 0.12);
  const foothills = 14 + 26 * upland + folds * 0.48;
  const hills =
    32 + 17 * upland + folds + 17 * Math.sin(r * 0.061 + folds * 0.05);
  const crest = 72 + 1.24 * folds + 11 * Math.cos(r * 0.07 + x * 0.021);
  return (
    -0.12 +
    rise *
      (foothills +
        (hills - foothills) * smooth((r - 206) / 68) +
        (crest - hills) * smooth((r - 300) / 90))
  );
}

// The plateau runs clockwise from one side of the gate to the other.
// Complete its perimeter with the valley floor, sharing both end vertices.
function valley(b: Stone, rim: V[]) {
  const right = rim[rim.length - 1];
  const leftEdge: V[] = [];
  let prev: V[] = [];
  const bands = 16,
    halfWidth = 26;
  for (let j = 0; j <= bands; j++) {
    const z = right[2] + ((133 - right[2]) * j) / bands;
    const row: V[] = [];
    for (let i = 0; i <= 2 * halfWidth; i++) {
      const x = right[0] * (1 - i / halfWidth);
      const y =
        -0.12 +
        smooth((Math.abs(x) - 103) / 65) *
          smooth(j / 9) *
          (5 + 2 * Math.sin(x * 0.13 + z * 0.11));
      // Tuck the first strip beneath the irregular base of the cliff.
      const overlap = j === 0 ? 1 - smooth((Math.abs(x) - 110) / 40) : 0;
      row.push([x, y, z - overlap]);
      if (i && j) b.quad(prev[i - 1], prev[i], row[i], row[i - 1], 1.71);
    }
    if (j === bands) rim.push(...row);
    else if (j) {
      rim.push(row[0]);
      leftEdge.push(row[row.length - 1]);
    }
    prev = row;
  }
  rim.push(...leftEdge.reverse());
}

export function surround(b: Stone, rim: V[]) {
  valley(b, rim);
  // Retain every edge of the detailed cliff, then resample by angle.
  // This avoids long slivers where the cliff has many more points than
  // the distant hills. The final span wraps to the first, closing the seam.
  const anchors = [0];
  let last = Math.atan2(rim[0][2], rim[0][0]);
  for (let i = 1; i < rim.length; i++) {
    const [x, , z] = rim[i];
    const angle = Math.atan2(z, x);
    if (Math.cos(angle - last) <= Math.cos(Math.PI / 100)) {
      anchors.push(i);
      last = angle;
    }
  }
  const bands = 26;
  const directions = anchors.map((i) => {
    const [x, y, z] = rim[i];
    const radius = Math.hypot(x, z);
    return (step: number): V => {
      const d = (490 - radius) * (step / bands) ** 1.3;
      const r = radius + d;
      const u = (x * r) / radius,
        v = (z * r) / radius;
      // Bury the far edge behind the last crest, inside the sky dome.
      const h = y + (elevation(u, v) - y) * smooth(d / 55);
      return [u, h - 95 * smooth((r - 418) / 55), v];
    };
  });
  let previous = directions.map((point) => point(1));
  for (let j = 0; j < anchors.length; j++) {
    const next = (j + 1) % anchors.length;
    const end = anchors[j + 1] ?? rim.length;
    for (let i = anchors[j]; i < end; i++) {
      b.tri(rim[i], rim[(i + 1) % rim.length], previous[j], 1.71);
    }
    b.tri(previous[j], rim[end % rim.length], previous[next], 1.71);
  }
  for (let step = 2; step <= bands; step++) {
    const ring = directions.map((point) => point(step));
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      b.quad(previous[i], previous[j], ring[j], ring[i], 1.71);
    }
    previous = ring;
  }
}
