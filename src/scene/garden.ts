import * as T from "three";
import { gardenHedges, type HedgeRow } from "./hedges";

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

  const rows: HedgeRow[] = [];
  ctx.globalCompositeOperation = "lighter";
  function hedge(kind: HedgeRow["kind"], ...points: Point[]) {
    const curve = new T.SplineCurve(
      points.map(([x, z]) => new T.Vector2(x, z)),
    );
    const samples = curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.14));
    rows.push({ path: samples, kind });
    ctx.beginPath();
    for (const point of samples) ctx.lineTo(point.x + 0.12, point.y - 0.19);
    // Feather the planted edge into the lawn in the mask's green channel.
    ctx.strokeStyle = "#002800";
    for (const width of [1.75, 1.45, 1.2, 1, 0.86]) {
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  hedge("lawn", [-12.2, 65], [-7, 62.5], [0, 61.4], [6, 62.8], [10.6, 66]);
  hedge("lawn", [-15, 74], [-7, 72.2], [1, 72], [8, 72.3], [13.8, 74]);
  hedge("lawn", [-19.5, 90], [-10, 88.4], [1, 88], [12, 88.6], [24.6, 91]);
  hedge("lawn", [-21.8, 101], [-11, 100], [2, 99], [13, 99.6], [22, 101]);
  for (const sign of [-1, 1]) {
    hedge(
      "entrance",
      [5.5 * sign, 46.1],
      [6.35 * sign, 51],
      [8.55 * sign, 54.4],
      [13 * sign, 55.65],
    );
  }

  const plan = new T.CanvasTexture(canvas);
  plan.flipY = false;
  plan.anisotropy = 4;
  const hedges = gardenHedges(rows);
  hedges.position.y = -0.12;
  return { plan, hedges };
}
