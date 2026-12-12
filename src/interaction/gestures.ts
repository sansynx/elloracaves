type Point = { x: number; y: number };
interface CameraActions {
  orbit(horizontal: number, vertical: number): void;
  zoom(scale: number): void;
  pan(dx: number, dy: number): void;
}
// Work in CSS pixels. Pointer capture keeps gestures alive when they cross
// overlay buttons. Applying span ratios avoids dependence on event frequency.
export function bindGestures(
  canvas: HTMLCanvasElement,
  camera: CameraActions,
  begin: () => void,
) {
  const fingers = new Map<number, Point>();
  let dragging = false;
  const init = () => {
    if (!dragging) {
      begin();
      dragging = true;
    }
  };
  const clear = () => {
    fingers.clear();
    dragging = false;
  };
  canvas.oncontextmenu = (event) => event.preventDefault();
  canvas.onpointerdown = (event) => {
    if (fingers.size >= 2) return;
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };
  canvas.onpointermove = (event) => {
    const p = fingers.get(event.pointerId);
    if (!p) return;
    const x = event.clientX,
      y = event.clientY,
      dx = x - p.x,
      dy = y - p.y;
    if (!dragging && dx * dx + dy * dy < 12) return;
    init();
    if (fingers.size === 2) {
      const q =
        fingers.values().next().value === p
          ? Array.from(fingers.values())[1]
          : fingers.values().next().value!;
      const oldSpan = Math.max(14, Math.hypot(q.x - p.x, q.y - p.y));
      const span = Math.max(14, Math.hypot(q.x - x, q.y - y));
      camera.zoom(oldSpan / span);
      camera.pan(dx * 0.5, dy * 0.5);
    } else if (event.shiftKey || event.buttons === 2) camera.pan(dx, dy);
    else {
      const gain =
        event.pointerType === "touch"
          ? Math.min(0.0083, 4.8 / Math.min(innerWidth, innerHeight))
          : 0.0057;
      // Absorb small vertical finger drift during a horizontal sweep.
      // Pure vertical drags retain their full travel.
      const tilt =
        Math.sign(dy) * Math.max(0, Math.abs(dy) - Math.abs(dx) * 0.08);
      camera.orbit(-dx * gain, tilt * gain * 0.64);
    }
    p.x = x;
    p.y = y;
  };
  canvas.onlostpointercapture =
    canvas.onpointerup =
    canvas.onpointercancel =
      (e) => {
        fingers.delete(e.pointerId);
        if (!fingers.size) dragging = false;
      };
  canvas.onwheel = (e) => {
    e.preventDefault();
    begin();
    camera.zoom(
      Math.exp(
        Math.max(
          -0.31,
          Math.min(0.31, e.deltaY * (e.deltaMode === 1 ? 0.044 : 0.0014)),
        ),
      ),
    );
  };
  window.addEventListener("blur", clear);
}
