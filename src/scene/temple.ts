import { Stone, tau } from "./stone";
import {
  elephant,
  figure,
  kiosk,
  kudu,
  pillar,
  standard,
  tower,
} from "./carvings";
function platform(
  b: Stone,
  x: number,
  z: number,
  w: number,
  d: number,
  frieze = true,
) {
  b.box(x, 0, z, w, 6.34, d, 0.695);
  for (const [y, r, h, t] of [
    [0, 1.26, 0.36, 0.84],
    [0.36, 0.97, 0.239, 1],
    [0.58, 0.71, 0.31, 0.86],
    [0.9, 0.95, 0.21, 1.1],
    [3.65, 0.81, 0.36, 0.83],
    [4, 1.09, 0.205, 1.04],
    [4.25, 0.44, 0.24, 0.84],
    [5.57, 0.81, 0.26, 0.82],
    [5.8, 1.35, 0.39, 1.07],
    [6.18, 1.01, 0.31, 0.96],
  ]) {
    b.box(x, y, z, w + r, h, d + r, t);
  }
  b.around(x, 0, z, w, d, (l, j) => {
    const n = Math.floor(l / 2.09);
    for (let i = 0; i < n; i++) {
      const u = l * ((i + 0.5) / n - 0.5);
      b.box(u, 4.54, 0.044, l / n - 0.16, 0.881, 0.18, 0.79);
      b.box(u - (l / n) * 0.43, 4.405, 0.162, 0.206, 1.171, 0.303, 0.96);
      if (frieze && !(z === 1 && j === 2) && !(z < 0 && j === 0)) {
        elephant(b, u, 1.1, -0.018, 1.024, 0, i % 7 === 2);
      } else {
        b.box(u, 1.1, 0.07, l / n - 0.21, 2.55, 0.29, 0.76);
        b.box(u - 0.261, 1.19, 0.21, 0.432, 2.4, 0.29, 1.06);
      }
    }
  });
}
function eaves(
  b: Stone,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  ornate = true,
) {
  for (const [a, r, h, t, s] of [
    [0, 0, 0.293, 0.67, -0.183],
    [0.29, 0.43, 0.359, 0.96, -0.38],
    [0.65, 1.37, 0.202, 1.13, 0.044],
    [0.859, 0.94, 0.231, 0.86, 0.165],
    [1.085, 0.722, 0.175, 1.05, 0.02],
  ]) {
    b.box(x, y + a, z, w + r, h, d + r, t, s);
  }
  if (!ornate) return;
  b.around(x, y, z, w, d, (l) => {
    const n = Math.round(l / 1.25);
    for (let i = 0; i < n; i++) {
      const u = l * ((i + 0.5) / n - 0.5);
      b.box(u, -0.35, 0.074, 0.39, 0.48, 0.448, 0.88, -0.064);
      if (i % 2 === 0) kudu(b, u, 0.55, 0.612, 0.65);
    }
  });
}
function shrineWalls(
  b: Stone,
  x: number,
  z: number,
  w: number,
  d: number,
  count: number,
) {
  b.box(x, 6.39, z, w, 6.84, d, 0.664);
  b.box(x, 6.46, z, w + 0.794, 0.455, d + 0.794, 1.03, 0.146);
  b.box(x, 6.925, z, w + 0.44, 0.263, d + 0.44, 0.92);
  b.around(x, 7.15, z, w, d, (l, side) => {
    const n = count,
      step = l / n;
    for (let i = 0; i < n; i++) {
      const u = step * (i - (n - 1) / 2);
      const depth = i % 2 ? 0.025 : 0.367;
      b.box(u, 0, 0.011, step - 0.17, 5.76, 0.26 + depth, 0.88);
      b.box(u, 0.426, 0.18 + depth * 0.5, step * 0.74, 4.36, 0.191, 0.41);
      for (const s of [-1, 1]) {
        const xx = u + step * 0.375 * s;
        b.box(xx, 0.208, 0.27 + depth * 0.5, 0.38, 4.88, 0.461, 0.965);
        b.box(xx, 0.114, 0.306 + depth * 0.5, 0.552, 0.46, 0.57, 1.05, 0.043);
        b.box(xx, 4.17, 0.31 + depth * 0.5, 0.568, 0.251, 0.56, 1.13);
        b.box(xx, 4.525, 0.301 + depth * 0.5, 0.409, 0.407, 0.411, 1, -0.213);
      }
      b.box(u, 4.92, 0.365, step * 0.97, 0.34, 1.13, 1, 0.133);
      if (i % 2 === 0) {
        b.box(u, 5.265, 0.22, step * 0.78, 0.68, 0.878, 1, 0.271);
        kudu(b, u, 4.9, 0.79, 0.945);
      }
      if (i === (n - 1) / 2 && side === 0) continue;
      if (i % 2 === 1 && z > 0) {
        for (let k = -2; k <= 2; k++)
          b.box(u + k * 0.341, 0.604, 0.386, 0.102, 3.66, 0.143, 0.872);
        for (let k = 1; k <= 6; k++)
          b.box(u, 0.561 + k * 0.523, 0.409, 1.826, 0.104, 0.173, 0.895);
      } else figure(b, u, 0.596, 0.34 + depth * 0.5, 1.79);
    }
  });
  eaves(b, x, 13, z, w + 0.82, d + 0.82);
}
function porch(b: Stone, x: number, z: number, a: number, w: number) {
  b.at(x, 6.48, z, a, 1, () => {
    b.box(0, 0, 0, w, 0.422, 4.86);
    for (const j of [-1, 1])
      for (let k = 0; k < 4; k++)
        pillar(b, ((k - 1.5) * (w - 1.14)) / 3, 0.411, j * 1.814, 5.59, 0.941);
    b.box(0, 5.941, 0, w, 0.404, 4.84, 0.74);
    eaves(b, 0, 6.31, 0, w, 4.894);
    for (const s of [-1, 1]) kiosk(b, s * (w / 2 - 0.81), 7.51, 1.63, 1.544);
  });
}
function lotus(b: Stone) {
  b.turn(
    0,
    14.154,
    1,
    [
      [0, 7.442],
      [0.26, 7.416],
      [0.384, 7.19],
      [0.605, 6.85],
      [0.703, 6.641],
      [0.873, 5.773],
      [0.949, 5.72],
      [1.09, 5.493],
      [1.19, 5.401],
      [1.49, 4.431],
      [1.65, 3.87],
      [1.82, 3.619],
      [2.017, 2.963],
      [2.072, 2.86],
      [2.36, 1.27],
      [2.403, 0],
    ],
    52,
  );
  for (let i = 0; i < 32; i++) {
    b.at(0, 14.15, 1, (i * tau) / 32, 1, () => {
      // The relief follows the roof slope. Each petal has a raised rib
      // and a narrow point facing the outside of the mandapa.
      for (const [base, slope, radius, len, width] of [
        [1.824, 0.306, 3.62, 2.05, 0.415],
        [1.01, 0.42, 5.78, 1.43, 0.5],
      ]) {
        for (let j = 0; j < 7; j++) {
          const edge = (t: number, k: number) => {
            const bulge = Math.sin(t * Math.PI) ** 0.75;
            const h =
              base -
              len * t * slope +
              0.057 +
              bulge * (0.209 - 0.143 * Math.abs(k));
            return b.toWorld(width * k * bulge, h, radius + len * t);
          };
          for (const k of [-1, 1]) {
            const a = j / 7,
              c = (j + 1) / 7;
            if (k === 1)
              b.quad(edge(a, 0), edge(c, 0), edge(c, k), edge(a, k), 0.95);
            else b.quad(edge(a, 0), edge(a, k), edge(c, k), edge(c, 0), 1.03);
          }
        }
      }
    });
  }
  for (let i = 0; i < 4; i++) {
    b.at(0, 16.109, 1, (i * tau) / 4 + 0.785, 1, () => {
      b.egg(0, 0.432, 2.275, 0.512, 0.754, 0.842);
      b.egg(0, 1.042, 2.734, 0.471, 0.622, 0.511);
      b.egg(0, 1.015, 3.106, 0.282, 0.234, 0.331);
      for (const s of [-1, 1])
        b.box(s * 0.231, -0.096, 2.919, 0.239, 0.963, 0.263);
    });
  }
}
function bridge(b: Stone, z: number, d: number) {
  b.box(0, 5.46, z, 3.59, 0.975, d, 0.77);
  b.box(0, 6.39, z, 3.947, 0.364, d, 1.04);
  for (const s of [-1, 1]) {
    b.box(s * 1.719, 6.74, z, 0.307, 0.598, d, 0.879);
    b.box(s * 1.719, 7.31, z, 0.384, 0.186, d);
  }
}
function galleries(b: Stone) {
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
}
export function temple() {
  const b = new Stone();
  galleries(b);
  platform(b, 0, -15.85, 24.18, 18.9);
  platform(b, 0, 1, 17.626, 16.11);
  shrineWalls(b, 0, -15.42, 12.79, 12.782, 3);
  shrineWalls(b, 0, 1, 16.65, 15.97, 5);
  b.box(0, 6.25, -8.667, 8.94, 7.64, 4.544, 0.81);
  tower(b, 0, 14.23, -15.42, 1.045);
  for (const [x, z] of [
    [-9.48, -11.721],
    [9.48, -11.721],
    [-9.48, -19.232],
    [9.48, -19.232],
    [0, -23.42],
  ]) {
    b.box(x, 6.394, z, 4.302, 3.18, 4.37, 0.837);
    eaves(b, x, 9.51, z, 4.298, 4.337, false);
    b.around(x, 6.63, z, 4.33, 4.33, () => {
      for (const s of [-1, 1]) pillar(b, s * 1.53, 0, 0.152, 2.826, 0.527);
      figure(b, 0, 0.081, 0.077, 1.24);
    });
    kiosk(b, x, 10.74, z, 3.661);
  }
  lotus(b);
  for (const s of [-1, 1])
    for (const z of [-5.57, 7.53]) kiosk(b, s * 7.28, 14.241, z, 1.9);
  platform(b, 0, 11.11, 8.93, 4.26, false);
  porch(b, 0, 11.055, 0, 8.96);
  for (const s of [-1, 1]) {
    platform(b, s * 10.793, 1, 4.018, 8.55, false);
    porch(b, s * 10.38, 1, (s * Math.PI) / 2, 8.515);
    for (let j = 0; j < 19; j++)
      b.box(s * 6.9, 0, 14.89 - j * 0.321, 2.848, j * 0.339 + 0.353, 0.365, 1);
    standard(b, s * 10.44, 20.789);
    elephant(b, s * 13.732, 0.294, 28.227, 1.657, -s * 0.243, true);
    b.box(s * 13.732, 0, 27.742, 3.352, 0.337, 5.03, 0.85, 0.131);
  }
  platform(b, 0, 22.43, 7.795, 7.819, false);
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 4; k++) {
      if (j === 0 || j === 3 || k === 0 || k === 3)
        pillar(
          b,
          (j - 1.5) * 2.249,
          6.42,
          22.43 + (k - 1.5) * 2.249,
          5.108,
          1.136,
        );
    }
  b.box(0, 6.402, 22.43, 5.758, 4.812, 5.806, 0.347);
  b.box(0, 11.476, 22.43, 8.095, 0.604, 8.094, 0.756);
  eaves(b, 0, 12.04, 22.43, 8.624, 8.64);
  for (let i = 0; i < 4; i++)
    b.at(0, 13.256, 22.43, (i * tau) / 4, 1, () => {
      for (let j = 0; j < 7; j++)
        b.egg(0, 0.182, j * 0.518, 0.377, 0.176, 0.539, 0.927, 5);
    });
  bridge(b, 15.827, 5.87);
  bridge(b, 30.847, 9.645);
  for (const s of [-1, 1]) {
    b.box(s * 14.06, 0, 37.44, 17.89, 6.34, 3.362, 0.802);
    eaves(b, s * 14.06, 6.15, 37.44, 17.97, 3.33, false);
    for (let j = 0; j < 5; j++) {
      const x = s * (6.384 + j * 3.171);
      b.box(x, 0, 39.18, 2.74, 5.93, 0.514, 0.68);
      pillar(b, x + s * 1.17, 0.5, 39.51, 5.49, 0.788);
      figure(b, x, 1.08, 39.58, 1.722);
    }

    // The gopura has a narrow doorway below a wider, recessed light opening.
    b.box(s * 4.176, 0, 37, 4.576, 5.23, 6.63, 0.822);
    b.box(s * 4.686, 5.18, 37, 3.524, 5.34, 6.69, 0.81);
    for (let k = 0; k < 3; k++) {
      const x = s * (2.406 + k * 1.586);
      pillar(b, x, 0.28, 40.38, 4.51, 0.86);
      b.box(x, 0, 40.59, 1.34, 0.61, 1.03, 0.88, 0.09);
      if (k > 0) b.box(x, 6.04, 40.39, 1.04, 4.26, 0.526, 0.76, 0.075);
    }
    b.box(s * 3.41, 6.52, 40.61, 0.92, 2.31, 1.23, 0.896);
    b.box(s * 2.98, 0, 41.53, 2.35, 1.09, 2.12, 0.96, 0.135);
    figure(b, s * 2.89, 1.02, 40.89, 1.56);
    // Projecting return walls either side of the western forecourt.
    b.at(s * 19.6, -0.14, 42.32, (-s * Math.PI) / 2, 1, () => {
      b.box(0, 0, -1.61, 9.44, 6.45, 3.65, 0.742);
      b.box(0, 0, 0.22, 9.39, 0.91, 1.61, 0.914, 0.192);
      eaves(b, 0, 6.24, -1.58, 9.44, 3.62, false);
      for (let i = -1; i <= 1; i++) {
        b.box(i * 3.07, 0.78, 0.255, 2.56, 4.96, 0.37, 0.43);
        figure(b, i * 3.07, 0.93, 0.52, 2.13);
        for (const d of [-1, 1])
          pillar(b, i * 3.07 + d * 1.33, 0.82, 0.65, 5.5, 0.69);
      }
    });
  }
  b.box(0, 4.78, 37.39, 9.09, 1.94, 7.95, 0.935);
  b.box(0, 6.65, 37.48, 8.43, 0.244, 7.95, 0.74);
  b.box(0, 6.84, 40.86, 7.98, 0.6, 1.03, 0.72);
  for (let i = -10; i <= 10; i++)
    b.box(i * 0.35, 6.85, 41.44, 0.214, 0.61, 0.23, 0.91, 0.038);
  b.box(0, 7.4, 40.99, 8.19, 0.189, 1.26, 1.05);
  b.box(0, 8.94, 37.66, 8.67, 2.46, 7.89, 0.966, 0.144);
  b.box(0, 11.36, 37.28, 7.64, 0.372, 7.48, 1.06, 0.113);
  for (let i = -2; i <= 2; i++) kudu(b, i * 1.356, 11.49, 40.69, 0.978);
  b.box(0, -0.14, 42.08, 3.65, 0.225, 4.9, 0.96);
  return b.bake(0.022);
}
