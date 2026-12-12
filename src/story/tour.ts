import { smooth } from "../scene/stone";
export const end = 6;
export const secondsPerStep = 7.6;

// The opening uses a short fade to return from today's temple to intact rock.
// Stage time stays independent of frame rate and stops while the tab is hidden.
export class Tour {
  position = end;
  mode: "opening" | "tour" | "finished" = "opening";
  private elapsed = 0;
  private hold = 0;
  paused = false;
  seeking = false;
  constructor(readonly reduced: boolean) {
    if (reduced) this.mode = "finished";
  }
  get veil() {
    if (this.mode !== "opening") return 0;
    return (
      smooth((this.elapsed - 4.1) / 0.78) *
      (1 - smooth((this.elapsed - 4.91) / 0.86))
    );
  }
  get title() {
    return this.mode === "opening" && this.elapsed < 4.12;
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
    this.position = opening ? end : 0;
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
    if (this.paused || this.seeking || this.finished) return;
    if (this.mode === "opening") {
      this.elapsed += dt;
      if (this.elapsed >= 4.89) this.position = 0;
      if (this.elapsed >= 5.8) this.start();
    } else if (this.hold > 0) this.hold -= dt;
    else {
      this.position = Math.min(end, this.position + dt / secondsPerStep);
      if (this.position === end) this.mode = "finished";
    }
  }
}
