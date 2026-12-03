"use client";

import { useEffect, useRef } from "react";

type Glyph = {
  ch: string;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  phase: number;
  word: "FISAM" | "TECH";
};

/**
 * Meta Wonder–style interactive step-and-repeat typography.
 * Tiny gold/silver letters fill the hero edge; pointer creates a tactile ripple.
 */
export function BrandWonderMark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = canvas?.closest<HTMLElement>(".hero");
    if (!canvas || !hero) return;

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
    let assembled = 0;

    const WORDS = ["FISAM", "TECH"] as const;

    function layout() {
      const box = hero!.getBoundingClientRect();
      width = Math.max(1, Math.round(box.width));
      height = Math.max(1, Math.round(box.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Tiny mono-ish tracking — denser on the right third (Wonder edge energy)
      const fontSize = Math.max(9, Math.min(12, width * 0.0088));
      const colGap = fontSize * 5.6;
      const rowGap = fontSize * 1.55;
      const startX = width * 0.52;
      const endX = width - fontSize * 1.2;
      const startY = fontSize * 2.2;
      const endY = height - fontSize * 2.2;

      const next: Glyph[] = [];
      let row = 0;
      for (let y = startY; y <= endY; y += rowGap) {
        const word = WORDS[row % 2];
        const stagger = (row % 2) * (colGap * 0.42);
        let col = 0;
        for (let x = startX + stagger; x <= endX; x += colGap) {
          // Draw each letter of the word as a micro vertical cluster? No —
          // step-and-repeat the full word horizontally as tiny caps.
          const letters = word.split("");
          const wordWidth = letters.length * fontSize * 0.72;
          let lx = x;
          if (lx + wordWidth > endX + fontSize) break;
          letters.forEach((ch, i) => {
            next.push({
              ch,
              x: lx,
              y,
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
      ctx!.font = `500 ${fontSize}px "IBM Plex Sans", "Segoe UI", sans-serif`;
      ctx!.textBaseline = "middle";
      ctx!.textAlign = "left";
    }

    function draw(now: number) {
      const t = (now - start) / 1000;
      assembled = Math.min(1, (now - start) / 1600);
      ctx!.clearRect(0, 0, width, height);

      const fontSize = Math.max(9, Math.min(12, width * 0.0088));
      ctx!.font = `500 ${fontSize}px "IBM Plex Sans", "Segoe UI", sans-serif`;

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        const reveal = Math.min(
          1,
          Math.max(0, assembled * 1.35 - (i / glyphs.length) * 0.55)
        );

        let dx = 0;
        let dy = 0;
        let glow = 0;
        if (!reduce) {
          const breatheX = Math.sin(t * 0.7 + g.phase) * 0.6;
          const breatheY = Math.cos(t * 0.55 + g.phase) * 0.45;
          dx += breatheX;
          dy += breatheY;

          if (pointer.active) {
            const px = g.baseX - pointer.x;
            const py = g.baseY - pointer.y;
            const dist = Math.hypot(px, py);
            const radius = 120;
            if (dist < radius) {
              const force = (1 - dist / radius) ** 1.6;
              // Soft magnetic push — tactile, not explosive
              dx += (px / Math.max(dist, 1)) * force * 14;
              dy += (py / Math.max(dist, 1)) * force * 14;
              glow = force;
            }
          }
        }

        const enterX = (1 - reveal) * 18;
        const alphaBase = g.word === "FISAM" ? 0.38 : 0.22;
        const alpha =
          (alphaBase + glow * 0.55) * (0.15 + reveal * 0.85);

        if (alpha < 0.02) continue;

        if (glow > 0.05) {
          ctx!.shadowColor = "rgba(229, 200, 144, 0.55)";
          ctx!.shadowBlur = 10 * glow;
        } else {
          ctx!.shadowBlur = 0;
        }

        ctx!.fillStyle =
          g.word === "FISAM"
            ? `rgba(229, 200, 144, ${alpha})`
            : `rgba(186, 198, 214, ${alpha})`;
        ctx!.fillText(g.ch, g.baseX + dx + enterX, g.baseY + dy);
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

    const onResize = () => {
      layout();
      if (reduce) draw(performance.now());
    };

    const onMove = (event: PointerEvent) => {
      if (!fine) return;
      const box = hero!.getBoundingClientRect();
      pointer = {
        x: event.clientX - box.left,
        y: event.clientY - box.top,
        active: true,
      };
    };
    const onLeave = () => {
      pointer = { x: -9999, y: -9999, active: false };
    };

    window.addEventListener("resize", onResize);
    if (fine) {
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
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
