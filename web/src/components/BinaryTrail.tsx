import { useEffect, useRef } from "react";

const CELL_W = 14;
const CELL_H = 18;
const RADIUS = 110; // px around the pointer that lights up
const DECAY = 0.93; // per frame: how fast the trail fades

/**
 * Binary digits that light up behind the mouse and fade out after it: a
 * trail over its parent (which must be `relative`). One canvas, drawn only
 * while some digit is still lit, so at rest it costs nothing. Mouse only
 * (no touch), and off under reduced motion.
 */
export function BinaryTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cols = 0;
    let rows = 0;
    let lit = new Float32Array(0);
    let bits = new Uint8Array(0);
    const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "0 0% 10%";

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = host.getBoundingClientRect();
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
      bits = Uint8Array.from({ length: cols * rows }, () => (Math.random() < 0.5 ? 0 : 1));
    };

    let frame = 0;
    let pointer: { x: number; y: number } | null = null;

    const draw = () => {
      frame = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let any = false;
      if (pointer) {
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
        ctx.fillStyle = `hsl(${ink} / ${(lit[i] * 0.55).toFixed(3)})`;
        ctx.fillText(String(bits[i]), (i % cols) * CELL_W + CELL_W / 2, Math.floor(i / cols) * CELL_H + CELL_H / 2);
        lit[i] *= DECAY;
      }
      if (any) frame = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const box = host.getBoundingClientRect();
      pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
      if (!frame) frame = requestAnimationFrame(draw);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    host.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      host.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />;
}
