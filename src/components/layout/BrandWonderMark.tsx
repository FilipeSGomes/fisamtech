"use client";

import { useEffect, useRef } from "react";

type Glyph = {
  /** Settled brand letter for layout word glyphs; filler home ignored while off. */
  home: string;
  /** Current painted character (fillers / assembling may scramble). */
  char: string;
  baseX: number;
  baseY: number;
  phase: number;
  word: "FISAM" | "TECH";
  /** True = layout FISAM/TECH spelling letter in a fixed column. */
  isWord: boolean;
  /** Filler blink period in seconds at ambient (1×) speed. */
  blinkPeriod: number;
  blinkPhase: number;
  /** 0..1 occupancy bias — lower means more often off. */
  onDuty: number;
  sizeScale: number;
  /** Side rail this glyph belongs to. */
  side: "left" | "right";
  /** Column index within that rail. */
  col: number;
  /** Vertical row index used at layout time. */
  row: number;
};

/** Scramble/filler pool — monospaced-ish glyphs, not a dense anagram cycle. */
const FILLER_POOL = "FISAMTECH01<>/·+*=|#";
const WORD_FISAM = "FISAM";
const WORD_TECH = "TECH";
/** Local constellation: FISAM + gap + TECH under the pointer. */
const CONSTELLATION = [...WORD_FISAM.split(""), "", ...WORD_TECH.split("")] as const;
const COLUMNS_DESKTOP = 24;
const COLUMNS_MOBILE = 5;
/** Dwell before assemble restarts when the pointer relocates. */
const MOVE_RESTART_PX = 42;
const ASSEMBLE_MS = 780;
const HOLD_ALPHA = 0.94;

function pickFiller(seed: number): string {
  const i = Math.abs(Math.floor(seed)) % FILLER_POOL.length;
  return FILLER_POOL[i]!;
}

/**
 * Twin side rails (left + right): Meta Wonder–style sparse letter rain.
 * Wherever the pointer stops, a local FISAM TECH constellation assembles
 * (scramble → settle) then holds while the cursor stays nearby.
 * Idle ≈ invisible; touch / coarse pointer: canvas stays hidden.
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
    let leftStartX = 0;
    let rightStartX = 0;
    let railWidth = 0;
    let pointer = { x: -9999, y: -9999, active: false };
    let start = performance.now();

    /** Anchor where the current assemble/settle run is centered (doc space). */
    let settleAnchor = { x: -9999, y: -9999, side: "left" as "left" | "right" };
    let assembleStartedAt = 0;
    /** Glyph index → constellation slot (letter or gap). */
    let constellation = new Map<number, { target: string; tint: "FISAM" | "TECH" }>();

    function glyphFontSize() {
      return narrow
        ? Math.max(10, Math.min(13, width * 0.032))
        : Math.max(10, Math.min(13, width * 0.0085));
    }

    /** Deterministic pseudo-random in [0,1) from integer keys. */
    function hash01(a: number, b: number, c = 0): number {
      let n = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
      n = (n ^ (n >>> 13)) * 1274126177;
      n = n ^ (n >>> 16);
      return ((n >>> 0) % 10000) / 10000;
    }

    function nearestSide(clientX: number): "left" | "right" {
      const leftC = leftStartX + railWidth * 0.5;
      const rightC = rightStartX + railWidth * 0.5;
      return Math.abs(clientX - leftC) <= Math.abs(clientX - rightC)
        ? "left"
        : "right";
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
      const colGap = fontSize * (narrow ? 1.55 : 1.5);
      const rowGap = fontSize * (narrow ? 2.6 : 2.85);
      const padY = fontSize * 2.5;
      railWidth = columns * colGap;
      const edgePad = narrow ? fontSize * 0.55 : fontSize * 1.1;
      leftStartX = edgePad;
      rightStartX = width - edgePad - railWidth;

      const fisamCols = narrow ? [1] : [3, 11, 19];
      const techCols = narrow ? [3] : [7, 15, 22];
      const wordCols = new Set([...fisamCols, ...techCols]);
      const letterStride = narrow ? 2 : 3;
      const blockGapRows = narrow ? 10 : 14;

      const next: Glyph[] = [];
      let row = 0;

      for (let y = padY; y <= pageHeight - padY; y += rowGap) {
        for (const side of ["left", "right"] as const) {
          const startX = side === "left" ? leftStartX : rightStartX;
          const sideSeed = side === "left" ? 17 : 41;

          for (let col = 0; col < columns; col++) {
            const stagger = (row % 2) * colGap * 0.12;
            const x = startX + col * colGap + stagger;
            const phase = (row * 0.31 + col * 0.47 + sideSeed * 0.07) % (Math.PI * 2);

            if (wordCols.has(col)) {
              const isFisam = fisamCols.includes(col);
              const word = isFisam ? WORD_FISAM : WORD_TECH;
              const tint: "FISAM" | "TECH" = isFisam ? "FISAM" : "TECH";
              const blockLen = word.length * letterStride + blockGapRows;
              const local = row % blockLen;
              const letterIndex = Math.floor(local / letterStride);
              const inLetterSlot = local % letterStride === 0 && letterIndex < word.length;

              if (inLetterSlot) {
                const ch = word[letterIndex]!;
                next.push({
                  home: ch,
                  char: ch,
                  baseX: x,
                  baseY: y,
                  phase,
                  word: tint,
                  isWord: true,
                  blinkPeriod: 0,
                  blinkPhase: 0,
                  onDuty: 1,
                  sizeScale: 1.12,
                  side,
                  col,
                  row,
                });
                continue;
              }
              continue;
            }

            const dens = hash01(row, col, sideSeed);
            if (dens > 0.18) continue;

            const blinkPeriod = 0.55 + hash01(col, row, sideSeed + 3) * 1.6;
            const blinkPhase = hash01(row + 2, col + 5, sideSeed) * Math.PI * 2;
            const onDuty = 0.22 + hash01(col + 1, row + 7, sideSeed) * 0.28;
            const seedChar = hash01(row, col + 9, sideSeed) * FILLER_POOL.length;
            const ch = pickFiller(seedChar);
            const tint: "FISAM" | "TECH" =
              hash01(col, row, sideSeed + 11) < 0.55 ? "FISAM" : "TECH";

            next.push({
              home: ch,
              char: ch,
              baseX: x,
              baseY: y,
              phase,
              word: tint,
              isWord: false,
              blinkPeriod,
              blinkPhase,
              onDuty,
              sizeScale: 0.88 + hash01(row, col, 99) * 0.18,
              side,
              col,
              row,
            });
          }
        }
        row += 1;
      }
      glyphs = next;
      constellation.clear();
    }

    /**
     * Pick a short vertical strip on the nearest rail and map glyphs onto
     * FISAM + TECH so the brand is readable under the pointer.
     */
    function rebuildConstellation(anchorX: number, anchorDocY: number, side: "left" | "right") {
      constellation.clear();

      const slots = CONSTELLATION.length;
      const band = narrow ? 160 : 210;

      // Rank side glyphs near the pointer: prefer close X, then close Y.
      const ranked: { g: Glyph; idx: number; score: number }[] = [];
      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i]!;
        if (g.side !== side) continue;
        const dy = Math.abs(g.baseY - anchorDocY);
        if (dy > band) continue;
        const dx = Math.abs(g.baseX - anchorX);
        ranked.push({ g, idx: i, score: dy * 1.15 + dx * 0.55 });
      }
      if (ranked.length === 0) return;
      ranked.sort((a, b) => a.score - b.score);

      // Prefer one column when it has enough nearby cells; else blend nearest by Y.
      const colCounts = new Map<number, number>();
      for (const r of ranked.slice(0, Math.min(28, ranked.length))) {
        colCounts.set(r.g.col, (colCounts.get(r.g.col) ?? 0) + 1);
      }
      let denseCol = ranked[0]!.g.col;
      let denseN = 0;
      for (const [col, n] of colCounts) {
        if (n > denseN) {
          denseN = n;
          denseCol = col;
        }
      }

      let pool =
        denseN >= Math.max(6, slots - 2)
          ? ranked.filter((r) => r.g.col === denseCol)
          : ranked.slice(0, Math.max(slots * 2, 16));

      // Vertical strip centered on pointer Y (local cluster only)
      pool = pool.slice().sort((a, b) => a.g.baseY - b.g.baseY);
      let mid = 0;
      let midDy = Infinity;
      for (let i = 0; i < pool.length; i++) {
        const dy = Math.abs(pool[i]!.g.baseY - anchorDocY);
        if (dy < midDy) {
          midDy = dy;
          mid = i;
        }
      }
      let from = Math.max(0, mid - Math.floor(slots / 2));
      if (from + slots > pool.length) from = Math.max(0, pool.length - slots);
      const strip = pool.slice(from, from + slots);

      // Avoid assigning the same glyph twice if pool was short
      const used = new Set<number>();
      for (let i = 0; i < strip.length && i < slots; i++) {
        const target = CONSTELLATION[i]!;
        if (!target) continue; // visual gap between FISAM and TECH
        const { idx } = strip[i]!;
        if (used.has(idx)) continue;
        used.add(idx);
        const tint: "FISAM" | "TECH" = i < WORD_FISAM.length ? "FISAM" : "TECH";
        constellation.set(idx, { target, tint });
      }
    }

    function ensureSettle(pointerDocY: number, now: number) {
      if (!pointer.active) {
        constellation.clear();
        settleAnchor = { x: -9999, y: -9999, side: "left" };
        return;
      }

      const side = nearestSide(pointer.x);
      const railX =
        side === "left"
          ? leftStartX + railWidth * 0.45
          : rightStartX + railWidth * 0.55;

      const moved =
        Math.hypot(pointer.x - settleAnchor.x, pointerDocY - settleAnchor.y) >
        MOVE_RESTART_PX;
      const sideChanged = settleAnchor.side !== side;
      const empty = constellation.size === 0;

      if (empty || moved || sideChanged) {
        settleAnchor = { x: pointer.x, y: pointerDocY, side };
        assembleStartedAt = now;
        rebuildConstellation(railX, pointerDocY, side);
      }
    }

    /** 0 = scrambling, 1 = fully settled on brand letters. */
    function assembleProgress(now: number): number {
      if (!pointer.active || constellation.size === 0) return 0;
      if (reduce) return 1;
      return Math.min(1, Math.max(0, (now - assembleStartedAt) / ASSEMBLE_MS));
    }

    /**
     * Local speed scale: ambient = 1; near pointer / constellation → slower.
     */
    function proximityForce(
      g: Glyph,
      pointerDocY: number,
      radius: number,
      inConstellation: boolean,
    ): number {
      if (reduce || !pointer.active) return 0;
      if (inConstellation) {
        // Soft falloff from settle anchor so the whole strip stays lit together
        const dy = Math.abs(g.baseY - settleAnchor.y);
        const strip = radius * 1.15;
        if (dy >= strip) return 0.55;
        return 0.55 + 0.45 * (1 - dy / strip);
      }
      // Snap reveal toward nearest rail so stopping anywhere still lights the field
      const side = nearestSide(pointer.x);
      const railX =
        side === "left"
          ? leftStartX + railWidth * 0.5
          : rightStartX + railWidth * 0.5;
      const revealX = (pointer.x + railX * 2) / 3;
      const px = g.baseX - revealX;
      const py = g.baseY - pointerDocY;
      const dist = Math.hypot(px, py);
      if (dist >= radius) return 0;
      return (1 - dist / radius) ** 1.65;
    }

    function speedFromNear(near: number): number {
      return 1 - near * 0.78;
    }

    function fillerVisible(g: Glyph, t: number, speed: number): boolean {
      if (g.isWord) return true;
      const local = t * speed + g.blinkPhase;
      const cycle = ((local / g.blinkPeriod) % 1 + 1) % 1;
      return cycle < g.onDuty;
    }

    function draw(now: number) {
      const t = (now - start) / 1000;
      const scrollY = window.scrollY || 0;
      ctx!.clearRect(0, 0, width, height);

      const baseFont = glyphFontSize();
      ctx!.textBaseline = "middle";
      ctx!.textAlign = "center";

      const margin = 80;
      const viewTop = scrollY - margin;
      const viewBottom = scrollY + height + margin;
      const pointerDocY = pointer.y + scrollY;
      const radius = narrow ? 110 : 155;

      ensureSettle(pointerDocY, now);
      const progress = assembleProgress(now);
      const settled = progress >= 1;

      // Filler blink + scramble toward constellation targets
      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i]!;
        if (g.baseY < viewTop || g.baseY > viewBottom) continue;

        const slot = constellation.get(i);
        if (slot) {
          if (settled || reduce) {
            g.char = slot.target;
          } else {
            // Scramble fast early, then lock onto the brand letter
            const lockChance = progress * progress;
            const tick = Math.floor(t * (18 - progress * 14));
            if (hash01(i, tick, (assembleStartedAt * 0.001) | 0) < lockChance) {
              g.char = slot.target;
            } else if (tick !== Math.floor((t - 1 / 60) * (18 - progress * 14))) {
              g.char = pickFiller((t * 120 + g.phase * 50 + i * 7) | 0);
            }
          }
          continue;
        }

        if (g.isWord) {
          g.char = g.home;
          continue;
        }

        const near = proximityForce(g, pointerDocY, radius, false);
        const speed = speedFromNear(near);
        const on = fillerVisible(g, t, speed);
        const prevOn = fillerVisible(g, t - 1 / 60, speed);
        if (on && !prevOn) {
          g.char = pickFiller((t * 97 + g.phase * 40 + g.baseX + g.baseY) | 0);
        }
      }

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i]!;
        if (g.baseY < viewTop || g.baseY > viewBottom) continue;

        const slot = constellation.get(i);
        const inConstellation = Boolean(slot);
        const near = proximityForce(g, pointerDocY, radius, inConstellation);
        const speed = inConstellation && settled ? 0.12 : speedFromNear(near);

        const driftAmp = inConstellation ? (settled ? 0.08 : 0.28 * (1 - progress)) : 0.55 * speed;
        const dx = Math.sin(t * 0.18 * speed + g.phase) * driftAmp;
        const dy = Math.cos(t * 0.14 * speed + g.phase) * driftAmp * 0.85;

        if (!inConstellation) {
          const lit = fillerVisible(g, t, speed);
          if (!lit) continue;
        }

        const tint = slot?.tint ?? g.word;
        let alpha: number;
        if (inConstellation) {
          // Assemble: rise from sparse → hold bright while pointer stays
          const rise = 0.2 + progress * 0.78;
          alpha = Math.min(HOLD_ALPHA, rise);
          if (!settled && g.char !== slot!.target) {
            alpha *= 0.55 + progress * 0.35;
          }
        } else {
          const ambient = g.isWord ? 0.016 : 0.01;
          const nearBoost = g.isWord ? 0.72 : 0.55;
          alpha = Math.min(0.88, ambient + near * nearBoost);
          if (!g.isWord) {
            const local = t * speed + g.blinkPhase;
            const cycle = ((local / g.blinkPeriod) % 1 + 1) % 1;
            const edge =
              Math.min(cycle, g.onDuty - cycle) / Math.max(g.onDuty * 0.35, 0.04);
            alpha *= Math.min(1, Math.max(0.15, edge));
          }
        }
        if (alpha < 0.02) continue;

        const isBrand = inConstellation || g.isWord;
        const fontSize = baseFont * (inConstellation ? 1.18 : g.sizeScale);
        ctx!.font = `${isBrand ? 500 : 400} ${fontSize}px "IBM Plex Mono", "IBM Plex Sans", "Segoe UI", monospace`;

        if (near > 0.06 || inConstellation) {
          const glow = inConstellation ? 0.22 + progress * 0.45 : 0.14 + near * 0.28;
          ctx!.shadowColor =
            tint === "FISAM"
              ? `rgba(229, 200, 144, ${glow})`
              : `rgba(186, 198, 214, ${glow * 0.9})`;
          ctx!.shadowBlur = (isBrand ? 6 : 3) + (isBrand ? 14 : 7) * (inConstellation ? progress : near);
        } else {
          ctx!.shadowBlur = 0;
        }

        const a = inConstellation ? alpha : g.isWord ? alpha : alpha * 0.78;
        ctx!.fillStyle =
          tint === "FISAM"
            ? `rgba(229, 200, 144, ${a})`
            : `rgba(186, 198, 214, ${a})`;

        const ch = inConstellation ? g.char : g.isWord ? g.home : g.char;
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
      constellation.clear();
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
