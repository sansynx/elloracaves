import * as T from "three";
import { rng } from "../stone";
// Periodic fractal noise. Four zoom scales share one small, mipmapped texture.
export function mineral() {
  const n = 512,
    rand = rng(63),
    data = new Uint8Array(n * n * 4);
  const tmp = new Float32Array(n * n);
  for (let c = 0; c < 3; c++) {
    tmp.fill(0);
    for (let oct = 0; oct < 8; oct++) {
      const k = 4 << oct,
        grid = Float32Array.from({ length: k * k }, () => rand() - 0.5);
      const weight = (c === 0 ? 0.604 : c === 1 ? 0.787 : 0.91) ** oct;
      for (let j = 0; j < n; j++) {
        const y = (j * k) / n,
          b = Math.floor(y),
          v = y - b,
          s = v * v * (3 - 2 * v),
          r = b * k,
          r2 = ((b + 1) % k) * k;
        for (let i = 0; i < n; i++) {
          const x = (i * k) / n,
            a = Math.floor(x),
            l = (a + 1) % k,
            u = x - a,
            t = u * u * (3 - 2 * u);
          tmp[j * n + i] +=
            weight *
            ((1 - s) * (grid[r + a] * (1 - t) + grid[r + l] * t) +
              s * (grid[r2 + a] * (1 - t) + grid[r2 + l] * t));
        }
      }
    }
    for (let i = 0; i < n * n; i++) {
      data[i * 4 + c] = Math.max(
        0,
        Math.min(255, 128 + tmp[i] * (c === 2 ? 107 : 148)),
      );
      data[i * 4 + 3] = 255;
    }
  }
  const texture = new T.DataTexture(data, n, n);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.minFilter = T.LinearMipMapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
