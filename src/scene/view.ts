import { garden } from "./garden";
import { bindGestures } from "../interaction/gestures";
import { orbitEye } from "./framing";
import * as T from "three";
import {
  surface,
  finish,
  cutaway,
  carve,
  stone,
  loadMaterials,
} from "./materials/rock";
import { sky } from "./materials/sky";
import { canopy } from "./materials/foliage";
import { carvingLevel, excavation } from "./quarry";
import { hillside } from "./terrain";
import { trees } from "./vegetation";
import { temple } from "./temple";
import { smooth, type V } from "./stone";
export type Pose = { angle: number; alt: number; range: number; look: V };
export const home: Pose = {
  angle: 0.664,
  alt: 0.303,
  range: 89,
  look: [0, 12.89, -2],
};
export class Viewer {
  readonly ready = loadMaterials();
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(38, 1, 0.4, 720);
  private quarry = excavation();
  private approach = garden();
  private cut: T.Mesh;
  private aim = new T.Vector3(...home.look);
  private offset = new T.Vector3();
  private target = new T.Vector3();
  private sight = new T.Vector3();
  private angle = home.angle;
  private alt = home.alt;
  private range = home.range;
  private desired = { ...home };
  private dirty = true;
  private nativeRatio = 1;
  private slowFrames = 0;
  private scaled = false;
  private last = -1;
  private centered = false;
  private framing = 1;
  private wide = true;
  private monuments: T.Mesh;
  private reveal = new T.Plane(new T.Vector3(0, 1, 0), -36);

  constructor(canvas: HTMLCanvasElement, touch: () => void) {
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    }));
    const scene = this.scene;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    const sun = new T.DirectionalLight("#ffe7c8", 3.93);
    sun.position.set(-32, 63, 67);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -58,
      right: 58,
      bottom: -52,
      top: 52,
      near: 1,
      far: 170,
    });
    sun.shadow.normalBias = 0.044;
    sun.shadow.bias = -0.00034;
    sun.shadow.radius = 3.1;
    const bounce = new T.DirectionalLight("#f1d8bc", 0.81);
    bounce.position.set(60, 9, -14);
    scene.add(
      bounce,
      sun,
      new T.HemisphereLight("#f9e1c9", "#ce9467", 0.99),
      sky(stone),
    );
    scene.fog = new T.FogExp2("#e6c19a", 0.0021);
    const woodland = trees();
    const { plan, hedges } = this.approach;
    scene.add(hedges);
    function add(
      geometry: T.BufferGeometry,
      type: Parameters<typeof surface>[0],
    ) {
      const mesh = new T.Mesh(
        geometry,
        type === "land" ? surface(type, woodland.shadow, plan) : surface(type),
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }
    add(hillside(), "land");
    const crowns = new T.Mesh(woodland.geometry, canopy(carve));
    scene.add(crowns);
    renderer.localClippingEnabled = true;
    const monument = add(temple(), "temple");
    monument.material.clippingPlanes = [this.reveal];
    monument.material.clipShadows = true;
    this.monuments = monument;
    this.cut = add(this.quarry.geometry, "cut");
    const resize = () => {
      const w = innerWidth,
        h = innerHeight;
      this.wide = w / h > 1.09;
      this.nativeRatio = Math.min(
        devicePixelRatio,
        2,
        Math.sqrt(2350000 / (w * h)),
      );
      this.slowFrames = 0;
      this.scaled = false;
      renderer.setPixelRatio(this.nativeRatio);
      renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.dirty = true;
    };
    resize();
    window.addEventListener("resize", resize);
    bindGestures(canvas, this, touch);
  }
  center(on: boolean) {
    this.centered = on;
    this.dirty = true;
  }
  pan(dx: number, dy: number) {
    const d = this.desired;
    const units =
      (2 * d.range * Math.tan((this.camera.fov * Math.PI) / 360)) / innerHeight;
    const [x, y, z] = d.look,
      ux = -dx * units,
      uz = -dy * units * Math.sin(d.alt);
    const c = Math.cos(d.angle),
      s = Math.sin(d.angle);
    d.look = [
      T.MathUtils.clamp(x + ux * c + uz * s, -16, 16),
      T.MathUtils.clamp(y + dy * units * Math.cos(d.alt), 3, 25),
      T.MathUtils.clamp(z + uz * c - ux * s, -28, 34),
    ];
  }
  orbit(a: number, b: number) {
    this.desired.angle += a;
    this.desired.alt = T.MathUtils.clamp(this.desired.alt + b, 0.113, 1.49);
  }
  zoom(f: number) {
    // When aimed below the great hall roof, keep enough distance to see
    // its edge. Detail views at the perimeter can still zoom right in.
    const [x, y, z] = this.desired.look;
    const aboveHall =
      (1 - smooth((Math.hypot(x, z) - 4) / 8)) * (1 - smooth((y - 13) / 3));
    this.desired.range = T.MathUtils.clamp(
      this.desired.range * f,
      Math.min(this.desired.range, 12 + 10 * aboveHall),
      151,
    );
  }
  track(a: Pose, b: Pose, phase: number, arc = 0) {
    const mix = (u: number, v: number) => T.MathUtils.lerp(u, v, phase);
    this.go({
      angle: mix(a.angle, b.angle),
      alt: mix(a.alt, b.alt) + arc * 0.31,
      range: mix(a.range, b.range) + arc * 29,
      look: a.look.map(
        (v, j) => mix(v, b.look[j]) + (j === 2 ? arc * 17 : 0),
      ) as V,
    });
  }
  go(p: Pose) {
    const d = p.angle - this.angle;
    this.desired = {
      ...p,
      angle: this.angle + Math.atan2(Math.sin(d), Math.cos(d)),
    };
  }
  project(p: V) {
    return this.offset.set(...p).project(this.camera);
  }
  draw(dt: number, t: number, seeking: boolean) {
    const d = this.desired,
      step = 1 - Math.exp(-dt * 8);
    this.target.set(...d.look);
    const frameTarget = this.centered ? 0 : 1;
    const moving =
      Math.abs(this.framing - frameTarget) +
        Math.abs(this.angle - d.angle) +
        Math.abs(this.alt - d.alt) +
        Math.abs(this.range - d.range) +
        this.aim.distanceTo(this.target) >
      0.0005;
    // Reduce pixel cost during a scrub or sustained lag. A fast device
    // returns to full resolution on release, even if playback continues.
    const idle = !moving && !this.dirty && t === this.last;
    if (idle && (seeking || !this.scaled)) return false;
    if (idle) this.slowFrames = 0;
    else if (this.slowFrames < 4)
      this.slowFrames = dt > 0.046 ? this.slowFrames + 1 : 0;
    const scaleDown = seeking || this.slowFrames >= 4;
    if (scaleDown !== this.scaled) {
      this.scaled = scaleDown;
      this.renderer.setPixelRatio(this.nativeRatio * (scaleDown ? 0.72 : 1));
    }
    this.dirty = false;
    this.framing += (frameTarget - this.framing) * step;
    this.angle += (d.angle - this.angle) * step;
    // Rebase both angles together so dragging across north keeps momentum.
    const turns = Math.round(this.angle / (2 * Math.PI)) * 2 * Math.PI;
    this.angle -= turns;
    d.angle -= turns;
    this.alt += (d.alt - this.alt) * step;
    this.range += (d.range - this.range) * step;
    this.aim.lerp(this.target, step);
    if (t !== this.last) {
      const planted = smooth((smooth(t - 5) - 0.05) / 0.65);
      this.approach.hedges.visible = planted > 0;
      this.approach.hedges.scale.y = planted;
      finish(smooth(t - 4) * (1 - smooth(t - 5)));
      this.cut.visible = t < 4;
      this.monuments.visible = t > 3;
      this.reveal.constant = -carvingLevel(t);
      if (t < 4) {
        this.quarry.update(t);
        this.renderer.shadowMap.needsUpdate = true;
      } else if (this.last < 4) this.renderer.shadowMap.needsUpdate = true;
      this.last = t;
    }
    const cam = this.camera;
    cam.fov = this.wide ? 37 : Math.min(86, 45 / cam.aspect ** 0.61);
    const off = this.wide ? 0.113 * this.framing : 0;
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      -innerWidth * off,
      innerHeight *
        (this.wide ? 0.036 * (1 - this.framing) : 0.038 + 0.078 * this.framing),
      innerWidth,
      innerHeight,
    );
    orbitEye(
      cam.position,
      this.sight,
      this.aim,
      this.angle,
      this.alt,
      this.range,
      t,
      this.framing,
    );
    cutaway(cam.position, this.sight, t);
    cam.lookAt(this.sight);
    cam.updateMatrixWorld();
    this.renderer.render(this.scene, cam);
    return true;
  }
}
