import { DestroyRef, NgZone, inject } from '@angular/core';

/**
 * Run `frame(dtSeconds)` on every animation frame until the component is
 * destroyed. Runs outside Angular's zone so canvas drawing does not trigger
 * change detection; update signals for anything the template shows.
 * Pauses automatically while the tab is hidden (requestAnimationFrame does).
 */
export function animationLoop(frame: (dt: number) => void): {
  stop: () => void;
} {
  const zone = inject(NgZone);
  const destroyRef = inject(DestroyRef);
  let id = 0,
    last = 0,
    stopped = false;
  const tick = (t: number) => {
    if (stopped) return;
    const dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
    last = t;
    frame(dt);
    id = requestAnimationFrame(tick);
  };
  zone.runOutsideAngular(() => (id = requestAnimationFrame(tick)));
  const stop = () => {
    stopped = true;
    cancelAnimationFrame(id);
  };
  destroyRef.onDestroy(stop);
  return { stop };
}

/** Size a canvas to its CSS box at device pixel ratio; returns the 2D context scaled to CSS pixels. */
export function fitCanvas(canvas: HTMLCanvasElement): {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
} {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const r = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)),
    h = Math.max(1, Math.round(r.height));
  if (
    canvas.width !== Math.round(w * dpr) ||
    canvas.height !== Math.round(h * dpr)
  ) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
