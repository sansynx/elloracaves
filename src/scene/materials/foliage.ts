import { cutawayGLSL } from "./cutaway";
import * as T from "three";
import { rng } from "../stone";
// Alpha-tested crossed foliage keeps distant crowns detailed without modelling each leaf.
export function canopy(carve: { value: T.Vector3 }) {
  const cvs = document.createElement("canvas"),
    n = 384;
  cvs.width = cvs.height = n;
  const ctx = cvs.getContext("2d")!,
    rand = rng(747);

  // Draw the woody skeleton first, then overlapping shaded leaf clusters.
  const sprays: { x: number; y: number; r: number }[] = [];
  function limb(
    x: number,
    y: number,
    angle: number,
    length: number,
    depth: number,
  ) {
    const dx = Math.sin(angle) * length,
      dy = -Math.cos(angle) * length;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + dx * 0.37 + rand() * 5,
      y + dy * 0.64,
      x + dx,
      y + dy,
    );
    ctx.strokeStyle = depth < 4 ? "#594631" : "#403227";
    ctx.lineWidth = 0.35 + depth ** 2 * 0.155;
    ctx.stroke();
    if (depth <= 3) sprays.push({ x: x + dx, y: y + dy, r: 13 + rand() * 21 });
    if (depth > 1)
      for (const direction of [-1, 1]) {
        limb(
          x + dx,
          y + dy,
          angle * 0.69 + direction * (rand() * 0.89 + 0.22),
          length * (0.58 + rand() * 0.33),
          depth - 1,
        );
      }
  }
  limb(n / 2, n, 0.019, 89, 7);
  sprays.sort((a, b) => b.y - a.y);
  for (const { x, y, r } of sprays) {
    const base = 8 + rand() * 9 + (n - y) * 0.025;
    for (let j = 0; j < 235; j++) {
      const a = rand() * 2 * Math.PI;
      const d = r * Math.sqrt(rand());
      const u = d * Math.cos(a),
        v = d * Math.sin(a) * 0.83;
      const light = base + rand() * 8 + 10 * (0.6 - u / r - v / r) + j * 0.028;
      ctx.fillStyle = "hsl(" + (65 + rand() * 23) + " 34% " + light + "%)";
      ctx.beginPath();
      ctx.ellipse(
        x + u,
        y + v,
        rand() * 3.5 + 1,
        rand() * 1.65 + 0.6,
        a,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  const tex = new T.CanvasTexture(cvs);
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({
    map: tex,
    side: T.DoubleSide,
    alphaTest: 0.42,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.carve = carve;
    s.vertexShader =
      cutawayGLSL +
      "attribute vec3 anchor; attribute float variation; varying float tint; varying float fade; varying float shade;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      tint=variation;
      vec3 branch=position-anchor;
      shade=clamp(.38+.28*branch.y-.105*branch.x+.141*branch.z,.35,1.73);
      fade=cutAmount(anchor);
      transformed.y-=fade*(anchor.y*.934+.28);
    `,
      );
    s.fragmentShader =
      "varying float tint; varying float fade; varying float shade;\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `
     #include <map_fragment>
     diffuseColor.rgb*=shade*mix(vec3(.55,.62,.61),vec3(1.21,1.04,.92),tint);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.42,.88,.67),smoothstep(.86,1.,tint));
     diffuseColor.a*=1.-smoothstep(.21,.72,fade);
    `,
      );
  };
  return mat;
}
