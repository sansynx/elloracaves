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

// The orbit crosses a roof if its radius lies between the nearest and
// farthest points of that footprint. This also works for off-centre pans.
// A radius of zero tests a single eye position for a fixed close-up.
function roofHeight(center: Vector3, radius: number) {
  let height = 0;
  for (const [x, z, w, d, y] of roofs) {
    const dx = Math.abs(center.x - x),
      dz = Math.abs(center.z - z);
    const near = Math.hypot(Math.max(0, dx - w), Math.max(0, dz - d));
    const far = Math.hypot(dx + w, dz + d);
    const gap = Math.max(0, near - radius, radius - far);
    height = Math.max(height, (y + 1.45) * (1 - smooth(gap / 10)));
  }
  return height;
}

export function cutProgress(phase: number) {
  return smooth((phase - 1.63) / 0.9);
}

// Keep tilt and height independent of azimuth. The fixed detail shots
// ease into the free orbit as their caption and framing fall away.
export function orbitEye(
  eye: Vector3,
  sight: Vector3,
  aim: Vector3,
  angle: number,
  alt: number,
  range: number,
  phase: number,
  fixed = 0,
) {
  const intact = 1 - cutProgress(phase);
  const elevation = alt + Math.max(0, 0.59 - alt) * intact;
  const radius = Math.cos(elevation) * range;
  sight.copy(aim);
  sight.y += Math.max(0, 22 - aim.y) * intact;
  eye
    .set(
      Math.sin(angle) * radius,
      Math.sin(elevation) * range,
      Math.cos(angle) * radius,
    )
    .add(sight);

  const roofsAbove = roofHeight(sight, radius);
  const roof =
    fixed > 0
      ? roofsAbove + (roofHeight(eye, 0) - roofsAbove) * fixed
      : roofsAbove;
  // Before excavation, clear the entire plateau. The foreground shader
  // lowers the terrain around the lens as the courtyard is opened.
  const offset = Math.hypot(aim.x, aim.z);
  const reach = radius + offset;
  const trees = 4.5 * smooth((reach - 48) / 10);
  const landscape = 7.25 + trees + intact * (41 + 0.1 * reach);
  const stone =
    (carvingLevel(phase) + 2) * (1 - smooth((radius - 60 - offset) / 12));
  const floor = Math.max(roof, landscape, stone);
  const delta = floor - eye.y;
  eye.y += delta <= -2 ? 0 : delta >= 2 ? delta : (delta + 2) ** 2 / 8;
}
