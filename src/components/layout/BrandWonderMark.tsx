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
  /** Column index within that rail (0..23 desktop). */
  col: number;
  /** Vertical row index used at layout time. */
  row: number;
};

/** Scramble/filler pool — monospaced-ish glyphs; brief assemble flicker only. */
const FILLER_POOL = "FISAMTECH01<>/·+*=|#";
const WORD_FISAM = "FISAM";
const WORD_TECH = "TECH";
const COLUMNS_DESKTOP = 24;
const COLUMNS_MOBILE = 5;
/** How many of the fixed columns light up under the pointer at once. */
const REVEAL_COLUMNS = 9;
/** Dwell before assemble restarts when the pointer relocates. */
const MOVE_RESTART_PX = 42;
/** Slow assemble — letters form over a few seconds, not a flash. */
const ASSEMBLE_MS = 1700;
const HOLD_ALPHA = 0.94;
/** Scramble tick Hz at assemble start → end (slows as letters lock). */
const SCRAMBLE_HZ_START = 5;
const SCRAMBLE_HZ_END = 1.6;
/** Ambient drift angular rates (rad/s scale via sin/cos of t * rate). */
const DRIFT_RATE_X = 0.055;
const DRIFT_RATE_Y = 0.042;
/** Filler blink period range at ambient 1× speed (seconds). */
const BLINK_PERIOD_MIN = 2.2;
const BLINK_PERIOD_SPAN = 3.8;
const BLINK_PERIOD_FALLBACK = 2.8;
/** Residual drift when brand letters are locked. */
const SETTLED_SPEED = 0.08;

function pickFiller(seed: number): string {
  const i = Math.abs(Math.floor(seed)) % FILLER_POOL.length;
  return FILLER_POOL[i]!;
}

/**
 * Twin side rails (left + right): fixed 24-column grid per side.
 * Glyph baseX/baseY never follow the mouse. When the pointer is active,
 * only a contiguous window of 9 fixed columns nearest to pointer.x
 * become visible; brand letters settle on a fresh random compact
 * cluster of (col, row) cells inside that window each assemble.
 * Idle ≈ invisible; touch / coarse pointer: canvas stays hidden.
 */

type RelSlot = {
  /** Column offset within the reveal window (0..span-1). */
  dc: number;
  /** Row offset from the constellation base row. */
  r: number;
  letter: string;
  tint: "FISAM" | "TECH";
};

const BRAND_LETTERS: ReadonlyArray<{ letter: string; tint: "FISAM" | "TECH" }> = [
  ...[...WORD_FISAM].map((letter) => ({ letter, tint: "FISAM" as const })),
  ...[...WORD_TECH].map((letter) => ({ letter, tint: "TECH" as const })),
];

/** Fallback zig-zag if random sampling fails (should be rare). */
const FALLBACK_SLOTS: ReadonlyArray<RelSlot> = [
  { dc: 2, r: 0, letter: "F", tint: "FISAM" },
  { dc: 4, r: 1, letter: "I", tint: "FISAM" },
  { dc: 6, r: 1, letter: "S", tint: "FISAM" },
  { dc: 5, r: 2, letter: "A", tint: "FISAM" },
  { dc: 3, r: 3, letter: "M", tint: "FISAM" },
  { dc: 2, r: 4, letter: "T", tint: "TECH" },
  { dc: 6, r: 5, letter: "E", tint: "TECH" },
  { dc: 3, r: 5, letter: "C", tint: "TECH" },
  { dc: 5, r: 6, letter: "H", tint: "TECH" },
];

/** Seeded [0,1) RNG so one assemble picks a coherent layout (retries share seed). */
function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Random compact cluster inside the reveal window.
 * Letters land on distinct cells within a ~4–6 col × ~5–7 row box,
 * staggered (not a single horizontal line), snapped to the glyph grid.
 */
function generateRandomSlots(span: number, seed: number): RelSlot[] {
  const rng = mulberry32(seed);
  const need = BRAND_LETTERS.length;
  const maxColSpan = Math.min(6, span);
  const minColSpan = Math.min(4, maxColSpan);

  for (let attempt = 0; attempt < 48; attempt++) {
    const colSpan =
      minColSpan +
      Math.floor(rng() * (maxColSpan - minColSpan + 1));
    const rowSpan = 5 + Math.floor(rng() * 3); // 5..7
    const originC = Math.floor(rng() * Math.max(1, span - colSpan + 1));

    const cells: Array<{ dc: number; r: number }> = [];
    for (let r = 0; r < rowSpan; r++) {
      for (let dc = originC; dc < originC + colSpan; dc++) {
        cells.push({ dc, r });
      }
    }
    if (cells.length < need) continue;

    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = cells[i]!;
      cells[i] = cells[j]!;
      cells[j] = tmp;
    }

    const picked = cells.slice(0, need);
    const rowsUsed = new Set(picked.map((p) => p.r));
    const colsUsed = new Set(picked.map((p) => p.dc));
    if (rowsUsed.size < 4) continue;
    if (colsUsed.size < Math.min(3, colSpan)) continue;

    let maxPerRow = 0;
    for (const row of rowsUsed) {
      let n = 0;
      for (const p of picked) if (p.r === row) n += 1;
      if (n > maxPerRow) maxPerRow = n;
    }
    // Keep staggered feel — reject near-flat rows.
    if (maxPerRow > 3) continue;

    // Shuffle which brand letter lands on which picked cell.
    const order = BRAND_LETTERS.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = order[i]!;
      order[i] = order[j]!;
      order[j] = tmp;
    }

    return picked.map((cell, i) => {
      const brand = BRAND_LETTERS[order[i]!]!;
      return {
        dc: cell.dc,
        r: cell.r,
        letter: brand.letter,
        tint: brand.tint,
      };
    });
  }

  // Clamp fallback dc into the live span.
  return FALLBACK_SLOTS.map((s) => ({
    ...s,
    dc: Math.min(s.dc, Math.max(0, span - 1)),
  }));
}

function patternRowSpan(slots: ReadonlyArray<RelSlot>): number {
  if (slots.length === 0) return 7;
  return Math.max(...slots.map((s) => s.r)) + 1;
}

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
    let colGap = 12;
    let rowGap = 28;
    let leftStartX = 0;
    let rightStartX = 0;
    let railWidth = 0;
    let pointer = { x: -9999, y: -9999, active: false };
    let start = performance.now();

    /** Anchor where the current assemble/settle run is centered (doc space). */
    let settleAnchor = { x: -9999, y: -9999, side: "left" as "left" | "right" };
    /** Reveal window used when the current constellation was built. */
    let settleWindow = { lo: -1, hi: -1 };
    let assembleStartedAt = 0;
    /**
     * Relative (dc, r) layout for the current assemble. Held until the
     * constellation relocates (pointer move / side change), then re-rolled.
     */
    let settlePattern: RelSlot[] | null = null;
    /** Glyph index → brand letter locked to that fixed grid cell. */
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

    /** Fixed column index nearest to clientX on a given rail (clamped). */
    function nearestCol(clientX: number, side: "left" | "right"): number {
      const startX = side === "left" ? leftStartX : rightStartX;
      const raw = Math.round((clientX - startX) / Math.max(colGap, 1));
      return Math.max(0, Math.min(columns - 1, raw));
    }

    /**
     * Contiguous window of REVEAL_COLUMNS fixed columns centered on
     * the column nearest the pointer, clamped to the rail.
     */
    function revealWindow(centerCol: number): { lo: number; hi: number } {
      const span = Math.min(REVEAL_COLUMNS, columns);
      let lo = centerCol - Math.floor(span / 2);
      let hi = lo + span - 1;
      if (lo < 0) {
        hi -= lo;
        lo = 0;
      }
      if (hi >= columns) {
        lo -= hi - (columns - 1);
        hi = columns - 1;
      }
      lo = Math.max(0, lo);
      return { lo, hi };
    }

    function inReveal(
      g: Glyph,
      side: "left" | "right",
      lo: number,
      hi: number,
    ): boolean {
      return g.side === side && g.col >= lo && g.col <= hi;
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
      colGap = fontSize * (narrow ? 1.55 : 1.5);
      rowGap = fontSize * (narrow ? 2.6 : 2.85);
      const padY = fontSize * 2.5;
      railWidth = columns * colGap;
      const edgePad = narrow ? fontSize * 0.55 : fontSize * 1.1;
      leftStartX = edgePad;
      rightStartX = width - edgePad - railWidth;

      const next: Glyph[] = [];
      let row = 0;

      // Full grid per rail so settle can always claim consecutive L→R columns.
      // Ambient sparsity comes from low onDuty blink, not missing cells.
      for (let y = padY; y <= pageHeight - padY; y += rowGap) {
        for (const side of ["left", "right"] as const) {
          const startX = side === "left" ? leftStartX : rightStartX;
          const sideSeed = side === "left" ? 17 : 41;

          for (let col = 0; col < columns; col++) {
            const stagger = (row % 2) * colGap * 0.12;
            const x = startX + col * colGap + stagger;
            const phase = (row * 0.31 + col * 0.47 + sideSeed * 0.07) % (Math.PI * 2);
            const blinkPeriod =
              BLINK_PERIOD_MIN +
              hash01(col, row, sideSeed + 3) * BLINK_PERIOD_SPAN;
            const blinkPhase = hash01(row + 2, col + 5, sideSeed) * Math.PI * 2;
            // Sparse ambient blink — most cells stay off until revealed.
            const onDuty = 0.14 + hash01(col + 1, row + 7, sideSeed) * 0.2;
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
      settlePattern = null;
    }

    /**
     * Map brand letters onto the current random (dc, r) pattern inside
     * the revealed window — each letter a distinct fixed glyph cell.
     */
    function rebuildConstellation(
      anchorDocY: number,
      side: "left" | "right",
      lo: number,
      hi: number,
    ) {
      constellation.clear();

      const span = hi - lo + 1;
      if (span < 1 || !settlePattern || settlePattern.length === 0) return;

      const rowSpan = patternRowSpan(settlePattern);

      // Tall enough to hold the cluster (~5–7 rows) around the pointer.
      const band = Math.max(
        narrow ? 280 : 420,
        rowSpan * rowGap * 0.55,
      );

      const at = new Map<string, number>();
      const rowY = new Map<number, number>();
      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i]!;
        if (g.side !== side) continue;
        if (g.col < lo || g.col > hi) continue;
        const dy = Math.abs(g.baseY - anchorDocY);
        if (dy > band + rowGap) continue;
        at.set(`${g.row}:${g.col}`, i);
        if (!rowY.has(g.row)) rowY.set(g.row, g.baseY);
      }
      if (rowY.size === 0) return;

      const sortedRows = [...rowY.keys()].sort((a, b) => a - b);
      const rowSet = new Set(sortedRows);
      const midOff = (rowSpan - 1) * 0.5;

      // Prefer a base row that can host the full cluster and whose
      // vertical midpoint sits nearest the pointer.
      let baseRow = sortedRows[0]!;
      let best = Infinity;
      for (const row of sortedRows) {
        let covered = 0;
        for (let r = 0; r < rowSpan; r++) {
          if (rowSet.has(row + r)) covered += 1;
        }
        if (covered < rowSpan - 1) continue;
        const midY = (rowY.get(row) ?? 0) + midOff * rowGap;
        const score = Math.abs(midY - anchorDocY);
        if (score < best) {
          best = score;
          baseRow = row;
        }
      }
      // Fallback: nearest available row if the band is truncated at edges.
      if (best === Infinity) {
        for (const row of sortedRows) {
          const midY = (rowY.get(row) ?? 0) + midOff * rowGap;
          const score = Math.abs(midY - anchorDocY);
          if (score < best) {
            best = score;
            baseRow = row;
          }
        }
      }

      for (const slot of settlePattern) {
        const col = lo + slot.dc;
        if (col < lo || col > hi) continue;
        const idx = at.get(`${baseRow + slot.r}:${col}`);
        if (idx == null) continue;
        constellation.set(idx, { target: slot.letter, tint: slot.tint });
      }
    }

    function rollSettlePattern(span: number, now: number) {
      // Fresh seed per assemble: clock ⊕ pointer so relocates differ.
      const seed =
        (Math.floor(now * 1000) ^
          (Math.floor(pointer.x * 97) * 668265263) ^
          (Math.floor(settleAnchor.y * 53) * 374761393) ^
          ((Math.random() * 0x100000000) | 0)) >>>
        0;
      settlePattern = generateRandomSlots(Math.max(1, span), seed);
    }

    function ensureSettle(
      pointerDocY: number,
      now: number,
      side: "left" | "right",
      lo: number,
      hi: number,
    ) {
      if (!pointer.active) {
        constellation.clear();
        settlePattern = null;
        settleAnchor = { x: -9999, y: -9999, side: "left" };
        settleWindow = { lo: -1, hi: -1 };
        return;
      }

      const moved =
        Math.hypot(pointer.x - settleAnchor.x, pointerDocY - settleAnchor.y) >
        MOVE_RESTART_PX;
      const sideChanged = settleAnchor.side !== side;
      const windowChanged =
        settleWindow.lo !== lo || settleWindow.hi !== hi;
      const empty = constellation.size === 0 || !settlePattern;

      if (empty || moved || sideChanged) {
        settleAnchor = { x: pointer.x, y: pointerDocY, side };
        settleWindow = { lo, hi };
        assembleStartedAt = now;
        rollSettlePattern(hi - lo + 1, now);
        rebuildConstellation(pointerDocY, side, lo, hi);
      } else if (windowChanged) {
        // Re-map the held random slots into the new 9-col window without
        // restarting the assemble flicker or re-rolling positions.
        settleAnchor = { x: pointer.x, y: pointerDocY, side };
        settleWindow = { lo, hi };
        rebuildConstellation(pointerDocY, side, lo, hi);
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
     * Only glyphs inside the revealed column window get proximity.
     */
    function proximityForce(
      g: Glyph,
      pointerDocY: number,
      radius: number,
      inConstellation: boolean,
      revealed: boolean,
    ): number {
      if (reduce || !pointer.active || !revealed) return 0;
      if (inConstellation) {
        const dy = Math.abs(g.baseY - settleAnchor.y);
        const strip = radius * 1.15;
        if (dy >= strip) return 0.55;
        return 0.55 + 0.45 * (1 - dy / strip);
      }
      const py = g.baseY - pointerDocY;
      const dist = Math.abs(py);
      if (dist >= radius) return 0;
      return (1 - dist / radius) ** 1.65;
    }

    function speedFromNear(near: number): number {
      return 1 - near * 0.78;
    }

    function fillerVisible(g: Glyph, t: number, speed: number): boolean {
      // Brand letters only stay solid once they are constellation slots.
      const period = g.blinkPeriod > 0 ? g.blinkPeriod : BLINK_PERIOD_FALLBACK;
      const local = t * speed + g.blinkPhase;
      const cycle = ((local / period) % 1 + 1) % 1;
      return cycle < g.onDuty;
    }

    function draw(now: number) {
      const t = (now - start) / 1000;
      const scrollY = window.scrollY || 0;
      ctx!.clearRect(0, 0, width, height);

      // Idle without mouse: leave the field blank (nearly invisible)
      if (!pointer.active) {
        constellation.clear();
        settlePattern = null;
        return;
      }

      const baseFont = glyphFontSize();
      ctx!.textBaseline = "middle";
      ctx!.textAlign = "center";

      const margin = 80;
      const viewTop = scrollY - margin;
      const viewBottom = scrollY + height + margin;
      const pointerDocY = pointer.y + scrollY;
      const radius = narrow ? 110 : 155;

      const side = nearestSide(pointer.x);
      const centerCol = nearestCol(pointer.x, side);
      const { lo, hi } = revealWindow(centerCol);

      ensureSettle(pointerDocY, now, side, lo, hi);
      const progress = assembleProgress(now);
      const settled = progress >= 1;

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i]!;
        if (g.baseY < viewTop || g.baseY > viewBottom) continue;

        const revealed = inReveal(g, side, lo, hi);
        const slot = constellation.get(i);

        if (slot) {
          if (settled || reduce) {
            g.char = slot.target;
          } else {
            const lockChance = progress * progress;
            const scrambleHz =
              SCRAMBLE_HZ_START +
              (SCRAMBLE_HZ_END - SCRAMBLE_HZ_START) * progress;
            const tick = Math.floor(t * scrambleHz);
            if (hash01(i, tick, (assembleStartedAt * 0.001) | 0) < lockChance) {
              g.char = slot.target;
            } else if (
              tick !== Math.floor((t - 1 / 60) * scrambleHz)
            ) {
              g.char = pickFiller((t * 40 + g.phase * 50 + i * 7) | 0);
            }
          }
          continue;
        }

        if (!revealed) continue;

        // Layout word seeds blink as fillers outside constellation —
        // never paint vertical home letters as a fake brand anagram.
        const near = proximityForce(g, pointerDocY, radius, false, true);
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

        const revealed = inReveal(g, side, lo, hi);
        const slot = constellation.get(i);
        const inConstellation = Boolean(slot);

        // Outside the fixed 9-col window: skip (other 15 cols stay dark)
        if (!revealed && !inConstellation) continue;

        const near = proximityForce(
          g,
          pointerDocY,
          radius,
          inConstellation,
          revealed || inConstellation,
        );
        const speed =
          inConstellation && settled ? SETTLED_SPEED : speedFromNear(near);

        const driftAmp = inConstellation
          ? settled
            ? 0.08
            : 0.28 * (1 - progress)
          : 0.55 * speed;
        const dx = Math.sin(t * DRIFT_RATE_X * speed + g.phase) * driftAmp;
        const dy =
          Math.cos(t * DRIFT_RATE_Y * speed + g.phase) * driftAmp * 0.85;

        if (!inConstellation) {
          const lit = fillerVisible(g, t, speed);
          if (!lit) continue;
        }

        const tint = slot?.tint ?? g.word;
        let alpha: number;
        if (inConstellation) {
          const rise = 0.2 + progress * 0.78;
          alpha = Math.min(HOLD_ALPHA, rise);
          if (!settled && g.char !== slot!.target) {
            alpha *= 0.55 + progress * 0.35;
          }
        } else {
          const ambient = 0.01;
          const nearBoost = 0.55;
          alpha = Math.min(0.88, ambient + near * nearBoost);
          const period =
            g.blinkPeriod > 0 ? g.blinkPeriod : BLINK_PERIOD_FALLBACK;
          const local = t * speed + g.blinkPhase;
          const cycle = ((local / period) % 1 + 1) % 1;
          const edge =
            Math.min(cycle, g.onDuty - cycle) / Math.max(g.onDuty * 0.35, 0.04);
          alpha *= Math.min(1, Math.max(0.15, edge));
        }
        if (alpha < 0.02) continue;

        const isBrand = inConstellation;
        const fontSize = baseFont * (inConstellation ? 1.18 : g.sizeScale);
        ctx!.font = `${isBrand ? 500 : 400} ${fontSize}px "IBM Plex Mono", "IBM Plex Sans", "Segoe UI", monospace`;

        if (near > 0.06 || inConstellation) {
          const glow = inConstellation ? 0.22 + progress * 0.45 : 0.14 + near * 0.28;
          ctx!.shadowColor =
            tint === "FISAM"
              ? `rgba(229, 200, 144, ${glow})`
              : `rgba(186, 198, 214, ${glow * 0.9})`;
          ctx!.shadowBlur =
            (isBrand ? 6 : 3) +
            (isBrand ? 14 : 7) * (inConstellation ? progress : near);
        } else {
          ctx!.shadowBlur = 0;
        }

        const a = inConstellation ? alpha : alpha * 0.78;
        ctx!.fillStyle =
          tint === "FISAM"
            ? `rgba(229, 200, 144, ${a})`
            : `rgba(186, 198, 214, ${a})`;

        const ch = g.char;
        // Positions stay on the fixed grid — never recenter on pointer.x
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
      settlePattern = null;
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
