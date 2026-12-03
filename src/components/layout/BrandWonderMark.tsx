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
  tick: number;
};

/** Only letters that belong to FISAM / TECH */
const POOL = "FISAMTECH";
const COLUMNS_DESKTOP = 24;
const COLUMNS_MOBILE = 5;

/**
 * Twin side rails (left + right): letters drift and form anagrams from FISAM·TECH.
 * Idle paint is nearly invisible; letters only read under mouse proximity.
 * Touch / coarse pointer: canvas stays hidden (no hover reveal).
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

    // Mouse-only easter egg: without fine pointer, keep the rail fully hidden.
    if (!fine) {
      canvas.style.visibility = "hidden";
      return;
    }
    canvas.style.visibility = "";

    let glyphs: Glyph[] = [];
    let raf = 0;
    let width = 0;
    let height = 0;
    let pageHeight = 0;
    let dpr = 1;
    let columns = COLUMNS_DESKTOP;
    let narrow = false;
    let pointer = { x: -9999, y: -9999, active: false };
    let start = performance.now();

    function glyphFontSize() {
      return narrow
        ? Math.max(11, Math.min(14, width * 0.034))
        : Math.max(11, Math.min(14, width * 0.009));
    }

    function layout() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      pageHeight = Math.max(height, page!.scrollHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      narrow = width <= 800;
      columns = narrow ? COLUMNS_MOBILE : COLUMNS_DESKTOP;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const fontSize = glyphFontSize();
      const colGap = fontSize * (narrow ? 1.45 : 1.35);
      const rowGap = fontSize * (narrow ? 1.7 : 1.55);
      const padY = fontSize * 2;
      const railWidth = columns * colGap;
      const edgePad = narrow ? fontSize * 0.6 : fontSize * 1.2;
      const leftStartX = edgePad;
      const rightStartX = width - edgePad - railWidth;
      const pattern = "FISAMTECH"; // cycling home letters down each column
      // Slight phase offset between sides for variety
      const sidePhase = { left: 0.85, right: 0 };

      const next: Glyph[] = [];
      let row = 0;
      for (let y = padY; y <= pageHeight - padY; y += rowGap) {
        for (const side of ["left", "right"] as const) {
          const startX = side === "left" ? leftStartX : rightStartX;
          const phaseOff = sidePhase[side];
          for (let col = 0; col < columns; col++) {
            const idx = (row + col * 3) % pattern.length;
            const ch = pattern[idx]!;
            // Color tint: early cycle slots read as FISAM gold, later as TECH silver
            const tintWord: "FISAM" | "TECH" = idx < 5 ? "FISAM" : "TECH";
            const stagger = (row % 2) * colGap * 0.15;
            next.push({
              home: ch,
              baseX: startX + col * colGap + stagger,
              baseY: y,
              phase: (row * 0.31 + col * 0.47 + phaseOff) % (Math.PI * 2),
              word: tintWord,
              col,
              row,
              tick: (row * 5 + col * 2 + (side === "left" ? 3 : 0)) % POOL.length,
            });
          }
        }
        row += 1;
      }
      glyphs = next;
    }

    /** Anagram cycle: settle on home, then shuffle through FISAMTECH letters. */
    function displayChar(g: Glyph, t: number): string {
      const speed = 0.32 + (g.phase % 1) * 0.28;
      const local = t * speed + g.phase * 1.6;
      const cycle = local % 1;
      // Longer settle on the “real” letter, then anagram burst
      if (cycle < 0.62) return g.home;
      const scrambleIndex =
        (g.tick + Math.floor(local * POOL.length * 1.15)) % POOL.length;
      return POOL[scrambleIndex]!;
    }

    function draw(now: number) {
      const t = (now - start) / 1000;
      const scrollY = window.scrollY || 0;
      ctx!.clearRect(0, 0, width, height);

      const fontSize = glyphFontSize();
      ctx!.font = `500 ${fontSize}px "IBM Plex Sans", "Segoe UI", sans-serif`;
      ctx!.textBaseline = "middle";
      ctx!.textAlign = "center";

      const margin = 50;
      const viewTop = scrollY - margin;
      const viewBottom = scrollY + height + margin;
      const pointerDocY = pointer.y + scrollY;
      const radius = narrow ? 90 : 130;

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        if (g.baseY < viewTop || g.baseY > viewBottom) continue;

        const driftX = Math.sin(t * 0.2 + g.phase) * 0.7;
        const driftY = Math.cos(t * 0.16 + g.phase) * 0.6;

        let dx = driftX;
        let dy = driftY;
        let near = 0;

        if (!reduce && pointer.active) {
          const px = g.baseX - pointer.x;
          const py = g.baseY - pointerDocY;
          const dist = Math.hypot(px, py);
          if (dist < radius) {
            const force = (1 - dist / radius) ** 1.75;
            near = force;
            dx += (px / Math.max(dist, 1)) * force * 7;
            dy += (py / Math.max(dist, 1)) * force * 7;
          }
        }

        const ch = displayChar(g, t + near * 0.6);

        // Idle ≈ invisible; only mouse proximity brings letters into view.
        const ambient = 0.012;
        const alpha = Math.min(0.95, ambient + near * 0.88);
        if (alpha < 0.02) continue;

        if (near > 0.05) {
          ctx!.shadowColor =
            g.word === "FISAM"
              ? `rgba(229, 200, 144, ${0.2 + near * 0.45})`
              : `rgba(186, 198, 214, ${0.15 + near * 0.35})`;
          ctx!.shadowBlur = 4 + 10 * near;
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
      // No static rail — effect is mouse-reveal only.
      ctx.clearRect(0, 0, width, height);
    } else {
      raf = requestAnimationFrame(loop);
    }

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
