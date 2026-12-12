import * as T from "three";
import { rng } from "./stone";

// A plan in metres from the western gateway. Bake the walks and contact
// shadows once, then sample them on the existing sloping valley floor.
export const gardenSize = 96;
export const gardenStart = 39;
type Point = [number, number];
export function garden() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext("2d")!;
  const pixels = canvas.width / gardenSize;
  ctx.scale(pixels, pixels);
  ctx.translate(gardenSize / 2, -gardenStart);
  ctx.fillStyle = "black";
  ctx.fillRect(-gardenSize / 2, gardenStart, gardenSize, gardenSize);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = ctx.fillStyle = "#f00";

  // A flared forecourt opens into two footpaths around the lawns.
  ctx.beginPath();
  ctx.moveTo(-4.6, 41);
  ctx.bezierCurveTo(-4.7, 53, -6.7, 55, -11.8, 60);
  ctx.bezierCurveTo(-8, 65, -5.3, 59, 0, 59);
  ctx.bezierCurveTo(5.3, 59, 9, 64, 12, 61);
  ctx.bezierCurveTo(6, 55, 5, 51, 4.6, 41);
  ctx.fill();
  ctx.lineWidth = 3.15;
  ctx.beginPath();
  ctx.moveTo(-0.3, 57);
  ctx.bezierCurveTo(-26, 64, -12, 75, -23, 91);
  ctx.bezierCurveTo(-31, 103, -13, 114, -12, 136);
  ctx.moveTo(0, 57);
  ctx.bezierCurveTo(19, 61, 12, 75, 22, 80);
  ctx.bezierCurveTo(37, 88, 17, 106, 22, 134);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-1, 55);
  ctx.bezierCurveTo(-17, 61, -21, 54, -47, 58);
  ctx.moveTo(2, 56);
  ctx.bezierCurveTo(16, 61, 28, 58, 46, 54);
  ctx.stroke();

  const shrubs: T.Vector2[] = [];
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = "#006000";
  function hedge(...points: Point[]) {
    const curve = new T.SplineCurve(
      points.map(([x, z]) => new T.Vector2(x, z)),
    );
    const samples = curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.34));
    shrubs.push(...samples);
    ctx.beginPath();
    for (const point of samples) ctx.lineTo(point.x + 0.12, point.y - 0.19);
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  hedge([-13, 65], [-7, 61.8], [0, 61], [6, 62.4], [12, 66]);
  hedge([-15.4, 74], [-7, 72.2], [1, 72], [8, 72.3], [15.1, 74]);
  hedge([-20.4, 90], [-10, 88.4], [1, 88], [12, 88.6], [24.6, 91]);
  hedge([-23.6, 101], [-11, 100], [2, 99], [13, 99.6], [22, 101]);
  for (const sign of [-1, 1]) {
    hedge(
      [5.5 * sign, 46.1],
      [6.6 * sign, 51],
      [9.3 * sign, 54.7],
      [13 * sign, 55.8],
    );
  }

  const plan = new T.CanvasTexture(canvas);
  plan.flipY = false;
  plan.anisotropy = 4;
  // Overlapping leafy crowns share one draw call. Their shadows occupy the
  // green channel of the path mask, avoiding another dynamic shadow pass.
  const hedges = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial(),
    shrubs.length,
  );
  const random = rng(702),
    seedling = new T.Object3D(),
    color = new T.Color();
  shrubs.forEach(({ x, y }, i) => {
    seedling.position.set(
      x + 0.11 * (random() - 0.5),
      0.18 + random() * 0.07,
      y + 0.14 * (random() - 0.5),
    );
    seedling.rotation.y = random() * Math.PI;
    seedling.scale.set(
      0.39 + random() * 0.15,
      0.29 + random() * 0.16,
      0.38 + random() * 0.17,
    );
    seedling.updateMatrix();
    hedges.setMatrixAt(i, seedling.matrix);
    hedges.setColorAt(
      i,
      color.setHSL(0.208 + 0.052 * random(), 0.42, 0.122 + 0.075 * random()),
    );
  });
  hedges.position.y = -0.12;
  return { plan, hedges };
}
