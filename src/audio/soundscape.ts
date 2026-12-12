import { smooth } from "../scene/stone";

const tracks = ["breeze", "stone", "dusk"] as const;

// Continuous layers keep the reverberation tail intact when changing chapters.
export function levels(stage: number, altitude: number, speed: number) {
  const quarry = smooth(stage / 0.58) * (1 - smooth((stage - 3.88) / 0.53));
  const air = smooth((altitude - 15) / 113);
  return [
    0.125 + 0.32 * air,
    quarry * (0.81 - 0.29 * air) * speed,
    0.27 - 0.17 * quarry + 0.16 * smooth((stage - 4.4) / 1.6),
  ];
}

export class Soundscape {
  private context?: AudioContext;
  private gains: GainNode[] = [];
  private loading?: Promise<void>;
  private enabled = false;
  private previous: number[] = [];
  constructor(private button: HTMLButtonElement) {
    button.onclick = () => void this.toggle();
    document.addEventListener("visibilitychange", () => {
      if (!this.context || !this.enabled) return;
      if (document.hidden) void this.context.suspend();
      else void this.context.resume();
    });
  }
  private async load(ctx: AudioContext) {
    const buffers = await Promise.all(
      tracks.map(async (name) => {
        const result = await fetch("/assets/audio/" + name + ".mp3");
        if (!result.ok) throw Error("Missing audio layer");
        return ctx.decodeAudioData(await result.arrayBuffer());
      }),
    );
    this.gains = buffers.map((buffer) => {
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(ctx.destination);
      source.start();
      return gain;
    });
  }
  private async toggle() {
    const ctx = (this.context ??= new AudioContext());
    this.enabled = !this.enabled;
    this.button.setAttribute("aria-pressed", String(this.enabled));
    this.button.ariaLabel = this.enabled ? "Mute sound" : "Enable sound";
    this.button.title = this.button.ariaLabel;
    this.previous = [];
    if (!this.enabled) {
      await ctx.suspend();
      return;
    }
    try {
      await ctx.resume();
      await (this.loading ??= this.load(ctx));
    } catch {
      this.loading = undefined;
      this.enabled = false;
      this.button.setAttribute("aria-pressed", "false");
      this.button.ariaLabel = this.button.title = "Retry loading sound";
    }
  }
  mix(stage: number, altitude: number, active: boolean) {
    if (!this.enabled || !this.context || !this.gains.length) return;
    const weights = levels(stage, altitude, active ? 1 : 0);
    const now = this.context.currentTime;
    this.gains.forEach(({ gain }, i) => {
      const target = weights[i];
      if (
        this.previous[i] === undefined ||
        Math.abs(this.previous[i] - target) > 0.003
      ) {
        gain.setTargetAtTime(target, now, i === 1 ? 0.14 : 0.46);
        this.previous[i] = target;
      }
    });
  }
}
