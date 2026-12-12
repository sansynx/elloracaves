import { type Vector3 } from "three";
import { smooth } from "./stone";
import { carvingLevel } from "./quarry";

// Conservative roof envelopes in metres. Keep the lens out of the rock at
// tight zoom and raise it gradually on approaches to the tower or gate.
const roofs = [
  [0, -15.45, 7.23, 7.25, 19.4],
  [0, -15.45, 4.96, 4.93, 24.9],
  [0, -15.45, 2.91, 2.96, 28.9],
  [0, -16.3, 12, 9.5, 12.8],
  [0, 1, 12.85, 7.82, 15.6],
  [0, 10.5, 4.88, 3.41, 14.6],
  [0, 22.4, 4.4, 4.4, 13.6],
  [0, 37, 6.5, 4.75, 12.8],
  [20, 42.32, 2.6, 4.85, 7.8],
  [-20, 42.32, 2.6, 4.85, 7.8],
  [-10.44, 20.79, 1.28, 1.28, 17.1],
  [10.44, 20.79, 1.28, 1.28, 17.1],
];
// Lower the bound only where even the surrounding vertices are cut away.
// The shader uses the same direction, with a wider falloff at each edge.
function relief(eye: Vector3, cut: Vector3) {
  const side =
    smooth((Math.abs(eye.x) - 18) / 5) *
    smooth((Math.sign(eye.x) * cut.x - 0.07) / 0.37);
  const rear = smooth((-eye.z - 33) / 8) * smooth((-cut.y - 0.01) / 0.48);
  const facing = smooth((eye.x * cut.x + eye.z * cut.y + 16) / 38);
  return Math.max(side, rear) * cut.z * facing * (1 - smooth((eye.z - 42) / 4));
}
export function clearance(camera: Vector3, phase: number, cut?: Vector3) {
  let minimum = 0;
  for (const [x, z, w, d, y] of roofs) {
    const gap = Math.hypot(
      Math.max(0, Math.abs(camera.x - x) - w),
      Math.max(0, Math.abs(camera.z - z) - d),
    );
    minimum = Math.max(minimum, (y + 1.45) * (1 - smooth(gap / 5.3)));
  }
  // Bound the full lens path, including the terrain OUTSIDE the courtyard.
  // Leave room for plateau relief, interpolation across triangles and trees.
  // The view direction is locked before applying this correction.
  const x = Math.abs(camera.x),
    z = camera.z;
  const exterior = Math.max(x - 20, -z - 37);
  const outward = Math.hypot(Math.max(0, x - 21), Math.max(0, -z - 39));
  const crest = 38 - 21 * smooth((z + 15) / 57);
  const fade = cut ? relief(camera, cut) : 0;
  const plateau =
    (crest + 7 + 0.104 * outward + 6 * smooth(outward / 18)) *
    smooth((exterior + 5) / 6) *
    (1 - smooth((z - 46) / 14)) *
    (1 - 0.887 * fade);
  const inside = Math.max(x - 29, -z - 47, z - 50);
  const rock =
    Math.min(crest, carvingLevel(phase) + 2) * (1 - smooth(inside / 6));
  const valleyTrees = 13 * smooth((z - 42) / 7) * smooth((x - 8) / 8);
  const gallery =
    7.2 *
    smooth((exterior + 2) / 3) *
    (1 - smooth((exterior - 5) / 3)) *
    (1 - smooth((z - 41) / 4));
  minimum = Math.max(minimum, plateau, rock, valleyTrees, gallery);
  const delta = minimum - camera.y;
  return delta <= -2 ? 0 : delta >= 2 ? delta : (delta + 2) ** 2 / 8;
}
