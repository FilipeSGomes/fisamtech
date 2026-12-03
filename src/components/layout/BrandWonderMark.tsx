"use client";

import { useEffect, useRef } from "react";

type Glyph = {
  home: string;
  baseX: number;
  baseY: number;
  phase: number;
  word: "FISAM" | "TECH";
  col: number;
  row: number;
  /** Index into the scramble pool — advances over time */
  tick: number;
};

const POOL = "FISAMTECH";

/**
 * Meta Wonder–style step-and-repeat: letters drift AND continuously
 * scramble/swap through FISAM·TECH glyphs — a living exchanging field.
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
              home: ch,
              baseX: lx,
              baseY: y,
              phase: (row * 0.41 + col * 0.23 + i * 0.17) % (Math.PI * 2),
              word,
              col,
              row,
              tick: (row * 3 + col + i * 2) % POOL.length,
            });
            lx += fontSize * 0.72;
          });
          col += 1;
        }
        row += 1;
      }
      glyphs = next;
    }

    /** Which character to show — home most of the time, scramble bursts in between. */
    function displayChar(g: Glyph, t: number): string {
      // Personal scramble clock — different speed per glyph
      const speed = 1.6 + (g.phase % 1) * 2.4;
      const local = t * speed + g.phase * 3.2;
      const cycle = local % 1; // 0..1 within this glyph's beat

      // ~55% of the beat: settle on home letter
      // ~45%: flicker through the pool (the “fica trocando”)
      if (cycle < 0.55) return g.home;

      const scrambleIndex =
        (g.tick + Math.floor(local * POOL.length * 1.7)) % POOL.length;
      return POOL[scrambleIndex]!;
    }

    function draw(now: number) {
      const t = (now - start) / 1000;
      const scrollY = window.scrollY || 0;
      ctx!.clearRect(0, 0, width, height);

      const fontSize = Math.max(9, Math.min(11, width * 0.0078));
      ctx!.font = `500 ${fontSize}px "IBM Plex Sans", "Segoe UI", sans-serif`;
      ctx!.textBaseline = "middle";
      ctx!.textAlign = "left";

      const flowX = Math.sin(t * 0.22) * 10;
      const flowY = Math.cos(t * 0.17) * 7;

      const margin = 80;
      const viewTop = scrollY - margin;
      const viewBottom = scrollY + height + margin;
      const pointerDocY = pointer.y + scrollY;
      const radius = 160;

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        if (g.baseY < viewTop || g.baseY > viewBottom) continue;

        const wave =
          Math.sin(t * 1.15 + g.baseX * 0.012 + g.phase) * 3.2 +
          Math.cos(t * 0.85 + g.baseY * 0.01 + g.phase) * 2.4;
        const driftX =
          flowX * 0.35 +
          Math.sin(t * 0.55 + g.phase) * 2.8 +
          Math.sin(t * 1.4 + g.row * 0.15) * 1.2;
        const driftY =
          flowY * 0.35 +
          Math.cos(t * 0.48 + g.phase) * 2.2 +
          Math.cos(t * 1.25 + g.col * 0.12) * 1.1;

        let dx = driftX + wave * 0.25;
        let dy = driftY + wave * 0.4;
        let near = 0;

        if (!reduce && pointer.active) {
          const px = g.baseX - pointer.x;
          const py = g.baseY - pointerDocY;
          const dist = Math.hypot(px, py);
          if (dist < radius) {
            const force = (1 - dist / radius) ** 1.7;
            near = force;
            dx += (px / Math.max(dist, 1)) * force * 18;
            dy += (py / Math.max(dist, 1)) * force * 18;
          }
        }

        // Near cursor: scramble faster / more often (felt as denser exchanging)
        const ch = displayChar(g, t + near * 2.5);
        const scrambling = ch !== g.home;

        const ambient = g.word === "FISAM" ? 0.2 : 0.12;
        const scrambleBoost = scrambling ? 0.08 : 0;
        const alpha = Math.min(0.95, ambient + scrambleBoost + near * 0.7);
        if (alpha < 0.03) continue;

        if (near > 0.04 || scrambling) {
          ctx!.shadowColor =
            g.word === "FISAM"
              ? "rgba(229, 200, 144, 0.55)"
              : "rgba(186, 198, 214, 0.35)";
          ctx!.shadowBlur = scrambling ? 6 + near * 10 : 14 * near;
        } else {
          ctx!.shadowBlur = 0;
        }

        ctx!.fillStyle =
          g.word === "FISAM"
            ? `rgba(229, 200, 144, ${alpha})`
            : `rgba(186, 198, 214, ${alpha})`;

        ctx!.fillText(ch, g.baseX + dx, g.baseY - scrollY + dy);
      }
      ctx!.shadowBlur = 0;
    }

    const loop = (now: number) => {
      draw(now);
      if (!reduce) raf = requestAnimationFrame(loop);
    };

    layout();
    if (reduce) {
      const scrollY = window.scrollY || 0;
      ctx.clearRect(0, 0, width, height);
      const fontSize = Math.max(9, Math.min(11, width * 0.0078));
      ctx.font = `500 ${fontSize}px "IBM Plex Sans", "Segoe UI", sans-serif`;
      ctx.textBaseline = "middle";
      for (const g of glyphs) {
        if (g.baseY < scrollY - 40 || g.baseY > scrollY + height + 40) continue;
        ctx.fillStyle =
          g.word === "FISAM"
            ? "rgba(229, 200, 144, 0.16)"
            : "rgba(186, 198, 214, 0.1)";
        ctx.fillText(g.home, g.baseX, g.baseY - scrollY);
      }
    } else {
      raf = requestAnimationFrame(loop);
    }

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(layout, 80);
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
