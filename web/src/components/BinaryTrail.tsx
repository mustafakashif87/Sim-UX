import { useEffect, useRef } from "react";

const CELL_W = 14;
const CELL_H = 18;
const SIDE_RADIUS = 110; // px lit around the pointer at the window's edges
const CENTRE_RADIUS = 45; // and over the content, where people read
const CENTRE_STRENGTH = 0.35; // digits over the content are this faint
const DECAY = 0.93; // per frame: how fast the trail fades

/**
 * 1 at the window's edges, 0 where the page's content column starts (about
 * 1160px wide, centred). Narrow windows still get a 120px fade at each edge.
 * Scales both the lit circle and how strongly its digits show.
 */
export function sideWeight(x: number, width: number) {
  const margin = Math.max(120, (width - 1160) / 2);
  const t = Math.min(1, Math.max(0, 1 - Math.min(x, width - x) / margin));
  return t * t * (3 - 2 * t);
}

/**
 * Binary digits that light up behind the mouse and fade out after it, over
 * the whole window and behind the page's content (its parent must be
 * `isolate`). One fixed canvas, drawn only while some digit is still lit,
 * so at rest it costs nothing. Mouse only (no touch), off under reduced
 * motion. Dark sections paint over it, which leaves them calm.
 */
export function BinaryTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cols = 0;
    let rows = 0;
    let lit = new Float32Array(0);
    let bits = new Uint8Array(0);
    let weight = new Float32Array(0); // per column
    const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "0 0% 10%";

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = "500 12px 'IBM Plex Mono', ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      cols = Math.ceil(width / CELL_W);
      rows = Math.ceil(height / CELL_H);
      lit = new Float32Array(cols * rows);
      weight = Float32Array.from(
        { length: cols },
        (_, c) => CENTRE_STRENGTH + (1 - CENTRE_STRENGTH) * sideWeight(c * CELL_W + CELL_W / 2, width),
      );
      bits = Uint8Array.from({ length: cols * rows }, () => (Math.random() < 0.5 ? 0 : 1));
    };

    let frame = 0;
    let pointer: { x: number; y: number } | null = null;

    const draw = () => {
      frame = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let any = false;
      if (pointer) {
        const RADIUS = CENTRE_RADIUS + (SIDE_RADIUS - CENTRE_RADIUS) * sideWeight(pointer.x, cols * CELL_W);
        const c0 = Math.max(0, Math.floor((pointer.x - RADIUS) / CELL_W));
        const c1 = Math.min(cols - 1, Math.ceil((pointer.x + RADIUS) / CELL_W));
        const r0 = Math.max(0, Math.floor((pointer.y - RADIUS) / CELL_H));
        const r1 = Math.min(rows - 1, Math.ceil((pointer.y + RADIUS) / CELL_H));
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const d = Math.hypot(c * CELL_W + CELL_W / 2 - pointer.x, r * CELL_H + CELL_H / 2 - pointer.y);
            if (d < RADIUS) {
              const i = r * cols + c;
              lit[i] = Math.max(lit[i], 1 - d / RADIUS);
            }
          }
        }
        pointer = null; // light once per move; the trail then fades
      }
      for (let i = 0; i < lit.length; i++) {
        if (lit[i] < 0.02) continue;
        any = true;
        if (Math.random() < 0.06) bits[i] ^= 1; // flicker
        ctx.fillStyle = `hsl(${ink} / ${(lit[i] * weight[i % cols] * 0.55).toFixed(3)})`;
        ctx.fillText(String(bits[i]), (i % cols) * CELL_W + CELL_W / 2, Math.floor(i / cols) * CELL_H + CELL_H / 2);
        lit[i] *= DECAY;
      }
      if (any) frame = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer = { x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10" />;
}
