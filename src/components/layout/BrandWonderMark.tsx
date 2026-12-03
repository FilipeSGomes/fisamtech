"use client";

import { useEffect, useRef } from "react";

type Glyph = {
  ch: string;
  baseX: number;
  baseY: number;
  phase: number;
  word: "FISAM" | "TECH";
};

/**
 * Full-landing Wonder field: tiny FISAM/TECH letters stay invisible
 * until the pointer is near — then they bloom with a soft tactile ripple.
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
    // Touch / reduced-motion: keep dormant (no static billboard).
    if (reduce || !fine) {
      canvas.style.display = "none";
      return;
    }

    const WORDS = ["FISAM", "TECH"] as const;
    let glyphs: Glyph[] = [];
    let raf = 0;
    let width = 0;
    let height = 0;
    let pageHeight = 0;
    let dpr = 1;
    let pointer = { x: -9999, y: -9999, active: false };
    let start = performance.now();

    function layout() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      pageHeight = Math.max(height, page!.scrollHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const fontSize = Math.max(9, Math.min(11, width * 0.0078));
      const colGap = fontSize * 5.8;
      const rowGap = fontSize * 1.65;
      const padX = fontSize * 1.4;
      const padY = fontSize * 2;

      const next: Glyph[] = [];
      let row = 0;
      for (let y = padY; y <= pageHeight - padY; y += rowGap) {
        const word = WORDS[row % 2];
        const stagger = (row % 2) * (colGap * 0.4);
        let col = 0;
        for (let x = padX + stagger; x <= width - padX; x += colGap) {
          const letters = word.split("");
          const wordWidth = letters.length * fontSize * 0.72;
          let lx = x;
          if (lx + wordWidth > width - padX) break;
          letters.forEach((ch, i) => {
            next.push({
              ch,
              baseX: lx,
              baseY: y,
              phase: (row * 0.37 + col * 0.19 + i * 0.11) % (Math.PI * 2),
              word,
            });
            lx += fontSize * 0.72;
          });
          col += 1;
        }
        row += 1;
      }
      glyphs = next;
    }

    function draw(now: number) {
      const t = (now - start) / 1000;
      const scrollY = window.scrollY || 0;
      ctx!.clearRect(0, 0, width, height);

      if (!pointer.active) return;

      const fontSize = Math.max(9, Math.min(11, width * 0.0078));
      ctx!.font = `500 ${fontSize}px "IBM Plex Sans", "Segoe UI", sans-serif`;
      ctx!.textBaseline = "middle";
      ctx!.textAlign = "left";

      const radius = 150;
      const viewTop = scrollY - radius;
      const viewBottom = scrollY + height + radius;
      const pointerDocY = pointer.y + scrollY;

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        if (g.baseY < viewTop || g.baseY > viewBottom) continue;

        const px = g.baseX - pointer.x;
        const py = g.baseY - pointerDocY;
        const dist = Math.hypot(px, py);
        if (dist >= radius) continue;

        const force = (1 - dist / radius) ** 1.85;
        if (force < 0.02) continue;

        const breatheX = Math.sin(t * 0.8 + g.phase) * 0.35 * force;
        const breatheY = Math.cos(t * 0.65 + g.phase) * 0.28 * force;
        const push = 16 * force;
        const dx = (px / Math.max(dist, 1)) * push + breatheX;
        const dy = (py / Math.max(dist, 1)) * push + breatheY;

        const alpha =
          (g.word === "FISAM" ? 0.72 : 0.48) * force + force * 0.2;

        ctx!.shadowColor =
          g.word === "FISAM"
            ? "rgba(229, 200, 144, 0.65)"
            : "rgba(186, 198, 214, 0.4)";
        ctx!.shadowBlur = 12 * force;

        ctx!.fillStyle =
          g.word === "FISAM"
            ? `rgba(229, 200, 144, ${alpha})`
            : `rgba(186, 198, 214, ${alpha})`;

        ctx!.fillText(
          g.ch,
          g.baseX + dx,
          g.baseY - scrollY + dy
        );
      }
      ctx!.shadowBlur = 0;
    }

    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    layout();
    raf = requestAnimationFrame(loop);

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(layout, 80);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer = { x: event.clientX, y: event.clientY, active: true };
    };
    const onLeave = () => {
      pointer = { x: -9999, y: -9999, active: false };
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);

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
