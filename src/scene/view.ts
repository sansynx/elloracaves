import { bindGestures } from "../interaction/gestures";
import { clearance } from "./framing";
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
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(38, 1, 0.4, 720);
  private quarry = excavation();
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
    loadMaterials(() => {
      this.dirty = true;
    });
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
    function add(
      geometry: T.BufferGeometry,
      type: Parameters<typeof surface>[0],
    ) {
      const mesh = new T.Mesh(
        geometry,
        surface(type, type === "land" ? woodland.shadow : undefined),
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
  get altitude() {
    return this.camera.position.y;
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
  draw(dt: number, t: number) {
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
    // Reduce fill cost only during sustained slow motion. Always settle on a crisp frame.
    if (!moving && !this.dirty && t === this.last) {
      this.slowFrames = 0;
      if (!this.scaled) return false;
      this.scaled = false;
      this.renderer.setPixelRatio(this.nativeRatio);
    } else if (!this.scaled) {
      this.slowFrames = dt > 0.046 ? this.slowFrames + 1 : 0;
      if (this.slowFrames >= 4) {
        this.scaled = true;
        this.renderer.setPixelRatio(this.nativeRatio * 0.72);
      }
    }
    this.dirty = false;
    this.framing += (frameTarget - this.framing) * step;
    this.angle += (d.angle - this.angle) * step;
    this.alt += (d.alt - this.alt) * step;
    this.range += (d.range - this.range) * step;
    this.aim.lerp(this.target, step);
    if (t !== this.last) {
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
    // At the back of an uncut hill, a sightline to the eventual court
    // floor crosses the rim. Tilt the orbit up until the trenches are visible.
    const slope =
      (1 - smooth((t - 1.55) / 0.92)) *
      smooth((1 - Math.cos(this.angle)) / 0.7);
    const elevation = this.alt + Math.max(0, 0.66 - this.alt) * slope;
    const r = this.range,
      c = Math.cos(elevation);
    this.sight.copy(this.aim);
    this.sight.y += Math.max(0, 25 - this.aim.y) * slope;
    cam.position
      .set(
        Math.sin(this.angle) * c * r,
        Math.sin(elevation) * r,
        Math.cos(this.angle) * c * r,
      )
      .add(this.sight);
    // Hold the cutaway fixed while raising the camera, so a correction
    // cannot pull the foreground back up through the lens.
    cutaway(cam.position, this.sight, t);
    cam.position.y += clearance(cam.position, t, carve.value);
    cam.lookAt(this.sight);
    cam.updateMatrixWorld();
    this.renderer.render(this.scene, cam);
    return true;
  }
}
