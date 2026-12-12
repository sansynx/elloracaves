import { type Vector3 } from "three";
import { smooth } from "./stone";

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
export function clearance(camera: Vector3, phase: number) {
  let minimum = 0;
  for (const [x, z, w, d, y] of roofs) {
    const gap = Math.hypot(
      Math.max(0, Math.abs(camera.x - x) - w),
      Math.max(0, Math.abs(camera.z - z) - d),
    );
    minimum = Math.max(minimum, (y + 1.45) * (1 - smooth(gap / 5.3)));
  }
  if (phase < 4) {
    const within = Math.max(Math.abs(camera.x) - 23, Math.abs(camera.z) - 41);
    const crest = 36 - 20 * smooth((camera.z + 15) / 57);
    minimum = Math.max(
      minimum,
      (1 - smooth(within / 9)) * crest * (1 - smooth((phase - 2.3) / 1.7)),
    );
  }
  const delta = minimum - camera.y;
  return delta <= -2 ? 0 : delta >= 2 ? delta : (delta + 2) ** 2 / 8;
}
