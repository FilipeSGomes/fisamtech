"use client";

import { useEffect, useRef } from "react";

type Glyph = {
  ch: string;
  baseX: number;
  baseY: number;
  phase: number;
  word: "FISAM" | "TECH";
  index: number;
};

/**
 * Side mark: only the letters of FISAM + TECH (no scramble field).
 * Slow drift; pointer lifts opacity so those letters read clearly.
 */
export function BrandWonderMark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const page = canvas?.closest<HTMLElement>(".home-page");
    if (!canvas || !page) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;

    let glyphs: Glyph[] = [];
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let pointer = { x: -9999, y: -9999, active: false };
    let start = performance.now();

    function layout() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const fontSize = Math.max(11, Math.min(14, width * 0.009));
      const letterGap = fontSize * 1.15;
      const wordGap = fontSize * 2.4;
      const right = width - fontSize * 1.6;
      const colFisam = right - fontSize * 1.1;
      const colTech = right;

      const totalLetters = 5 + 4; // FISAM + TECH
      const blockHeight = totalLetters * letterGap + wordGap;
      const startY = height / 2 - blockHeight / 2;

      const next: Glyph[] = [];
      let y = startY;
      "FISAM".split("").forEach((ch, i) => {
        next.push({
          ch,
          baseX: colFisam,
          baseY: y,
          phase: i * 0.37,
          word: "FISAM",
          index: i,
        });
        y += letterGap;
      });
      y += wordGap * 0.35;
      "TECH".split("").forEach((ch, i) => {
        next.push({
          ch,
          baseX: colTech,
          baseY: y,
          phase: 2 + i * 0.37,
          word: "TECH",
          index: i,
        });
        y += letterGap;
      });
      glyphs = next;

      void fontSize;
    }

    function draw(now: number) {
      const t = (now - start) / 1000;
      ctx!.clearRect(0, 0, width, height);

      const fontSize = Math.max(11, Math.min(14, width * 0.009));
      ctx!.font = `500 ${fontSize}px "IBM Plex Sans", "Segoe UI", sans-serif`;
      ctx!.textBaseline = "middle";
      ctx!.textAlign = "center";

      const radius = 130;

      for (const g of glyphs) {
        const driftX = Math.sin(t * 0.22 + g.phase) * 0.8;
        const driftY = Math.cos(t * 0.18 + g.phase) * 0.7;

        let dx = driftX;
        let dy = driftY;
        let near = 0;

        if (!reduce && pointer.active) {
          const px = g.baseX - pointer.x;
          const py = g.baseY - pointer.y;
          const dist = Math.hypot(px, py);
          if (dist < radius) {
            const force = (1 - dist / radius) ** 1.75;
            near = force;
            dx += (px / Math.max(dist, 1)) * force * 6;
            dy += (py / Math.max(dist, 1)) * force * 6;
          }
        }

        // Soft by default; opacity lifts under pointer so letters become clear
        const ambient = g.word === "FISAM" ? 0.16 : 0.12;
        const alpha = Math.min(0.96, ambient + near * 0.82);
        if (alpha < 0.02) continue;

        if (near > 0.05) {
          ctx!.shadowColor =
            g.word === "FISAM"
              ? `rgba(229, 200, 144, ${0.2 + near * 0.5})`
              : `rgba(186, 198, 214, ${0.15 + near * 0.35})`;
          ctx!.shadowBlur = 5 + 12 * near;
        } else {
          ctx!.shadowBlur = 0;
        }

        ctx!.fillStyle =
          g.word === "FISAM"
            ? `rgba(229, 200, 144, ${alpha})`
            : `rgba(186, 198, 214, ${alpha})`;

        // Only the real letter of FISAM / TECH — never scrambled
        ctx!.fillText(g.ch, g.baseX + dx, g.baseY + dy);
      }
      ctx!.shadowBlur = 0;
    }

    const loop = (now: number) => {
      draw(now);
      if (!reduce) raf = requestAnimationFrame(loop);
    };

    layout();
    if (reduce) {
      draw(performance.now());
    } else {
      raf = requestAnimationFrame(loop);
    }

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        layout();
        if (reduce) draw(performance.now());
      }, 80);
    };
    const onMove = (event: PointerEvent) => {
      if (!fine || event.pointerType !== "mouse") return;
      pointer = { x: event.clientX, y: event.clientY, active: true };
    };
    const onLeave = () => {
      pointer = { x: -9999, y: -9999, active: false };
    };

    window.addEventListener("resize", onResize);
    if (fine) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("mouseleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="brand-wonder-canvas"
      aria-hidden="true"
    />
  );
}
