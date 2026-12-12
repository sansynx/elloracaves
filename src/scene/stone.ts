import * as T from "three";
export type V = [number, number, number];
export const tau = 2 * Math.PI;
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export function smooth(t: number) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}
export function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
type Frame = {
  x: number;
  y: number;
  z: number;
  s: number;
  c: number;
  k: number;
};
const identity: Frame = { x: 0, y: 0, z: 0, s: 0, c: 1, k: 1 };
// Compose a local carving on any of the four faces. Each batch is emitted as a single mesh.
export class Stone {
  private vertices: number[] = [];
  private tones: number[] = [];
  private frame = identity;
  private random = rng(1478);
  toWorld(x: number, y: number, z: number): V {
    const q = this.frame;
    return [
      q.x + q.k * (q.c * x + q.s * z),
      q.y + q.k * y,
      q.z + q.k * (-q.s * x + q.c * z),
    ];
  }
  at(x: number, y: number, z: number, a: number, k: number, draw: () => void) {
    const prev = this.frame,
      [u, v, w] = this.toWorld(x, y, z),
      s = Math.sin(a),
      c = Math.cos(a);
    this.frame = {
      x: u,
      y: v,
      z: w,
      s: s * prev.c + c * prev.s,
      c: c * prev.c - s * prev.s,
      k: prev.k * k,
    };
    draw();
    this.frame = prev;
  }
  around(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    draw: (length: number, side: number) => void,
  ) {
    for (let j = 0; j < 4; j++) {
      const a = (j * tau) / 4;
      this.at(
        x + (Math.sin(a) * w) / 2,
        y,
        z + (Math.cos(a) * d) / 2,
        a,
        1,
        () => draw(j % 2 ? d : w, j),
      );
    }
  }
  tri(a: V, b: V, c: V, t: number) {
    this.vertices.push(...a, ...b, ...c);
    this.tones.push(t, t, t);
  }
  quad(a: V, b: V, c: V, d: V, t: number) {
    this.tri(a, b, d, t);
    this.tri(b, c, d, t);
  }
  // Closed courses, ledges and tapered square plinths. Y is the lower edge.
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    t = 1,
    inset = 0,
  ) {
    const corners = (u: number, v: number, b: number) => [
      this.toWorld(x - u, b, z + v),
      this.toWorld(x + u, b, z + v),
      this.toWorld(x + u, b, z - v),
      this.toWorld(x - u, b, z - v),
    ];
    const lo = corners(w / 2, d / 2, y),
      hi = corners(w / 2 - inset, d / 2 - inset, y + h);
    t *= 0.946 + 0.107 * this.random();
    for (let j = 0; j < 4; j++) {
      const n = (j + 1) % 4;
      this.quad(lo[j], lo[n], hi[n], hi[j], t);
    }
    this.quad(hi[0], hi[1], hi[2], hi[3], t * 1.08);
    this.quad(lo[3], lo[2], lo[1], lo[0], t * 0.64);
  }
  // Revolved architectural profiles, including the bell capitals and octagonal crown.
  turn(
    x: number,
    y: number,
    z: number,
    profile: number[][],
    n = 10,
    aspect = 1,
  ) {
    let last: V[] = [];
    for (const [dy, r, t = 1] of profile) {
      const ring: V[] = [];
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) * tau) / n;
        ring.push(
          this.toWorld(
            x + r * Math.sin(a),
            y + dy,
            z + r * Math.cos(a) * aspect,
          ),
        );
      }
      if (last.length)
        for (let j = 0; j < n; j++) {
          const m = (j + 1) % n;
          if (last[j][0] !== last[m][0] || last[j][2] !== last[m][2])
            this.tri(last[j], last[m], ring[j], t);
          if (r > 0) this.tri(last[m], ring[m], ring[j], t);
        }
      last = ring;
    }
  }
  egg(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    t = 1,
    n = 7,
  ) {
    this.turn(
      x,
      y,
      z,
      [
        [-h, 0],
        [-0.63 * h, 0.78 * w, t * 0.82],
        [0.15 * h, w, t],
        [0.77 * h, 0.65 * w, t],
        [h, 0, t],
      ],
      n,
      d / w,
    );
  }
  bake(wear = 0.016) {
    const geo = new T.BufferGeometry(),
      v = new Float32Array(this.vertices);
    for (let i = 0; i < v.length; i += 3) {
      const x = v[i],
        y = v[i + 1],
        z = v[i + 2];
      v[i] += wear * (Math.sin(z * 6 + y * 2.6) + Math.cos(y * 13 + x * 1.4));
      v[i + 1] += wear * (Math.sin(x * 6 + z * 7.9) + Math.cos(z * 11 + y));
      v[i + 2] += wear * (Math.cos(x * 5 - y * 4.1) + Math.sin(z * 3 + y * 16));
    }
    geo.setAttribute("position", new T.BufferAttribute(v, 3));
    geo.setAttribute("tone", new T.Float32BufferAttribute(this.tones, 1));
    geo.computeVertexNormals();
    this.vertices = [];
    this.tones = [];
    return geo;
  }
}
