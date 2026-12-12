import { smooth } from "../scene/stone";
export const end = 6;
export const secondsPerStep = 7.6;

// The opening uses a short fade to return from today's temple to intact rock.
// Stage time stays independent of frame rate and stops while the tab is hidden.
export class Tour {
  position = 0;
  mode: "opening" | "entering" | "tour" | "finished" = "opening";
  private elapsed = 0;
  private hold = 0;
  paused = false;
  seeking = false;
  constructor(readonly reduced: boolean) {}
  // The cover shows today's temple independently of the timeline.
  get cover() {
    return this.title || (this.mode === "entering" && this.elapsed < 0.55);
  }
  begin() {
    if (!this.title) return;
    if (this.reduced) this.start();
    else this.mode = "entering";
  }
  get veil() {
    if (this.mode !== "entering") return 0;
    return (
      smooth(this.elapsed / 0.46) * (1 - smooth((this.elapsed - 0.65) / 0.65))
    );
  }
  get title() {
    return this.mode === "opening";
  }
  get moving() {
    return (
      this.mode === "tour" && !this.paused && !this.seeking && this.hold <= 0
    );
  }
  get finished() {
    return this.mode === "finished";
  }
  start(opening = false) {
    this.mode = opening ? "opening" : "tour";
    this.position = 0;
    this.elapsed = 0;
    this.paused = false;
    this.hold = 1.55;
  }
  seek(value: number) {
    this.position = Math.min(end, Math.max(0, value));
    this.mode = this.position === end ? "finished" : "tour";
    this.hold = 3;
    this.paused = this.reduced;
  }
  advance(dt: number) {
    if (this.title || this.paused || this.seeking || this.finished) return;
    if (this.mode === "entering") {
      // Present at least one fully opaque frame even on a slow GPU.
      this.elapsed = this.cover
        ? Math.min(0.55, this.elapsed + dt)
        : this.elapsed + dt;
      if (this.elapsed >= 1.3) this.start();
    } else if (this.hold > 0) this.hold -= dt;
    else {
      this.position = Math.min(end, this.position + dt / secondsPerStep);
      if (this.position === end) this.mode = "finished";
    }
  }
}
