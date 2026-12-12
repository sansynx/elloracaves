// The loop is mastered at background level. Never scale its volume with the
// camera or the timeline, including when jumping between chapters.
export class Soundscape {
  private context?: AudioContext;
  private output?: GainNode;
  private loading?: Promise<void>;
  private enabled = false;
  private suspendTimer?: number;

  constructor(private button: HTMLButtonElement) {
    button.onclick = () => void this.toggle();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void this.context?.suspend();
      else if (this.enabled) void this.context?.resume();
    });
  }

  private async load(ctx: AudioContext) {
    const result = await fetch("/assets/audio/bansuri.mp3");
    if (!result.ok) throw Error("Unable to load flute track");
    const buffer = await ctx.decodeAudioData(await result.arrayBuffer());
    const source = ctx.createBufferSource();
    const output = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    output.gain.value = 0;
    source.connect(output).connect(ctx.destination);
    source.start();
    this.output = output;
  }

  private label(text: string) {
    this.button.setAttribute("aria-pressed", String(this.enabled));
    this.button.ariaLabel = this.button.title = text;
  }

  private async toggle() {
    clearTimeout(this.suspendTimer);
    this.enabled = !this.enabled;
    this.label(this.enabled ? "Mute sound" : "Enable sound");
    try {
      const ctx = (this.context ??= new AudioContext());
      if (!this.enabled) {
        this.output?.gain.setTargetAtTime(0, ctx.currentTime, 0.025);
        this.suspendTimer = window.setTimeout(() => void ctx.suspend(), 180);
        return;
      }
      await Promise.all([ctx.resume(), (this.loading ??= this.load(ctx))]);
      if (this.enabled)
        this.output?.gain.setTargetAtTime(1, ctx.currentTime, 0.28);
    } catch {
      this.loading = undefined;
      this.enabled = false;
      this.label("Retry loading sound");
      void this.context?.suspend();
    }
  }
}
