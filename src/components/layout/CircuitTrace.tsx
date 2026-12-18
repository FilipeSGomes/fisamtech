"use client";

import { useEffect, useRef, useState } from "react";

type Pt = [number, number];
type Spur = { d: string; root: number; length: number; ring: Pt };
type Contact = { d: string; root: number; length: number; pad: Pt };
type Layout = {
  width: number;
  height: number;
  main: Pt[];
  cum: number[];
  total: number;
  bundle: Pt[][];
  spurs: Spur[];
  contacts: Contact[];
};

// The probe sits a little below the middle of the viewport: the pulsing head
// marks "you are here", and a contact lights while its heading is in view.
const PROBE = 0.62;
const BEND = 14;
// Where each crossing reaches across the page, as a share of its width.
const REACH = [0.64, 0.46, 0.8, 0.55, 0.72, 0.4, 0.68];

const toD = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

/** Parallel copy of a polyline with mitred corners (45° and 90° turns only). */
function offset(pts: Pt[], d: number): Pt[] {
  const normals = pts.slice(1).map(([x, y], i) => {
    const [px, py] = pts[i];
    const len = Math.hypot(x - px, y - py) || 1;
    return [-(y - py) / len, (x - px) / len] as Pt;
  });
  return pts.map(([x, y], i) => {
    const a = normals[Math.max(0, i - 1)];
    const b = normals[Math.min(normals.length - 1, i)];
    const dot = a[0] * b[0] + a[1] * b[1];
    const k = d / (1 + dot);
    return [x + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k] as Pt;
  });
}

function lengths(pts: Pt[]) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return cum;
}

function pointAt(pts: Pt[], cum: number[], len: number): Pt {
  if (len <= 0) return pts[0];
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] >= len) {
      const t = (len - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    }
  }
  return pts[pts.length - 1];
}

/** Length along the route where it first comes down to the given height. */
function lengthAtY(pts: Pt[], cum: number[], y: number) {
  for (let i = 1; i < pts.length; i++) {
    const [, y0] = pts[i - 1];
    const [, y1] = pts[i];
    if (y1 > y0 && y >= y0 && y <= y1) return cum[i - 1] + (cum[i] - cum[i - 1]) * ((y - y0) / (y1 - y0));
  }
  return y < pts[0][1] ? 0 : cum[cum.length - 1];
}

/**
 * Circuit bundle in the spirit of the FISAM mark: traces break at 45°, switch
 * lanes in the gutter and cross the page in the empty band between sections,
 * stepping up and back down, ending spurs in ring terminals. It is born in
 * the hero on arrival and the current follows the visitor's scroll; the
 * pulsing head marks where they are, can be dragged to scrub the page, and
 * each contact pad jumps to its section.
 *
 * Decorative and aria-hidden: every section stays reachable by the normal
 * navigation. With prefers-reduced-motion the circuit is complete and static.
 */
export function CircuitTrace() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".home-page");
    if (!root) return;

    const measure = () => {
      const box = root.getBoundingClientRect();
      const W = box.width;
      const sections = Array.from(root.querySelectorAll<HTMLElement>(":scope > section"));
      const shell = sections[1]?.querySelector<HTMLElement>(".shell") ?? sections[0]?.querySelector<HTMLElement>(".shell");
      if (!shell || sections.length === 0) return;
      const rel = (r: DOMRect) => ({ top: r.top - box.top, bottom: r.bottom - box.top });

      const shellBox = shell.getBoundingClientRect();
      const shellLeft = shellBox.left - box.left;
      const shellRight = shellBox.right - box.left;
      const gutterL = Math.max(8, shellLeft * 0.2);
      const gutterR = shellLeft - 20;
      const wide = gutterR - gutterL >= 40;
      // Gutter positions are worked out for the left side and mirrored when
      // the bundle runs down the right side.
      const xm = wide ? Math.round(gutterL + (gutterR - gutterL) * 0.3) : Math.max(8, Math.round(shellLeft * 0.45));
      const lane = wide ? Math.round(Math.min(gutterR, xm + 34)) : xm;
      const padX = Math.round(shellLeft - 14);
      const withStub = padX - xm >= 28;
      const spread = wide ? 6 : 3.5;

      type Side = "L" | "R";
      let side: Side = "L";
      const mirror = (v: number, on: Side = side) => (on === "L" ? v : shellLeft + shellRight - v);

      const main: Pt[] = [];
      const spurs: { pts: Pt[]; at: Pt }[] = [];
      const roots: { at: Pt; knee: Pt; pad: Pt }[] = [];
      let lx = xm; // position in left-side terms
      let cy = 0;
      const put = (x: number, y: number) => {
        main.push([x, y]);
        cy = y;
      };
      const push = (v: number, y: number) => {
        put(mirror(v), y);
        lx = v;
      };

      // Down the gutter, breaking from lane to lane on long runs; always
      // arrives on the main lane.
      const down = (y: number) => {
        const jog = Math.abs(lane - xm);
        let step = 0;
        while (jog >= 14 && y - cy > 300) {
          const turn = cy + 120 + ((step * 53) % 90);
          const other = lx === xm ? lane : xm;
          push(lx, turn);
          push(other, turn + jog);
          step += 1;
        }
        if (lx !== xm) {
          if (y - cy >= jog) {
            push(lx, y - jog);
            push(xm, y);
            return;
          }
          push(xm, cy + jog);
        }
        if (y > cy) push(xm, y);
      };

      // Out across the page and back to the same side.
      const loop = (index: number, y1: number, y2: number) => {
        const h = (y2 - y1) / 2;
        const d = Math.min(BEND, h);
        const reach = Math.round(Math.min(W - h - 64, Math.max(xm + 140, W * REACH[index % REACH.length])));
        down(y1 - d);
        push(xm + d, y1);
        if (reach - xm > 280) {
          // Step up and back down along the way.
          const bx = Math.round(xm + (reach - xm) * 0.34);
          push(bx, y1);
          push(bx + 14, y1 - 14);
          push(bx + 42, y1 - 14);
          const top: Pt = [mirror(bx + 42), y1 - 14];
          spurs.push({ pts: [top, [top[0], top[1] - 22]], at: top });
          push(bx + 70, y1 - 14);
          push(bx + 84, y1);
        }
        push(reach, y1);
        push(reach + h, y1 + h);
        const tip: Pt = [mirror(reach + h), y1 + h];
        const tipEnd = mirror(Math.min(W - 10, reach + h + 40));
        spurs.push({ pts: [tip, [tipEnd, tip[1]]], at: tip });
        push(reach, y2);
        push(xm + d, y2);
        push(xm, y2 + d);
      };

      // Across the page to the other side, and stay there.
      const transfer = (index: number, y1: number, y2: number) => {
        const to: Side = side === "L" ? "R" : "L";
        const d = Math.min(BEND, (y2 - y1) / 2);
        down(y1 - d);
        const xa = mirror(xm);
        const xb = mirror(xm, to);
        const dir = Math.sign(xb - xa);
        const span = Math.abs(xb - xa);
        const drop = y2 - y1;
        put(xa + dir * d, y1);
        if (span > 520) {
          const bx = xa + dir * Math.round(span * 0.2);
          put(bx, y1);
          put(bx + dir * 14, y1 - 14);
          const top: Pt = [bx + dir * 42, y1 - 14];
          put(top[0], top[1]);
          spurs.push({ pts: [top, [top[0], top[1] - 22]], at: top });
          put(bx + dir * 70, y1 - 14);
          put(bx + dir * 84, y1);
        }
        const knee = Math.round(xa + dir * span * (index % 2 ? 0.52 : 0.6));
        put(knee, y1);
        spurs.push({ pts: [[knee, y1], [knee + dir * 44, y1]], at: [knee, y1] });
        put(knee + dir * drop, y2);
        put(xb - dir * d, y2);
        put(xb, y2 + d);
        side = to;
        lx = xm;
      };

      // Where the bundle can cross: the empty band above each heading.
      const anchors = sections.map((section, index) => {
        const anchor = section.querySelector<HTMLElement>(".eyebrow, h1, h2");
        if (!anchor) return null;
        const a = rel(anchor.getBoundingClientRect());
        const ay = Math.round(a.top + Math.min((a.bottom - a.top) / 2, 28));
        let band: [number, number] | null = null;
        if (index > 0) {
          const prevShells = Array.from(sections[index - 1].querySelectorAll<HTMLElement>(":scope > .shell"));
          const prevBottom = prevShells.length
            ? Math.max(...prevShells.map((el) => rel(el.getBoundingClientRect()).bottom))
            : rel(sections[index - 1].getBoundingClientRect()).bottom - 40;
          const b0 = prevBottom + 22;
          const b1 = a.top - 26;
          if (b1 - b0 >= 70 && W >= 320) band = [Math.round(b0 + (b1 - b0) * 0.28), Math.round(b0 + (b1 - b0) * 0.78)];
        }
        return { ay, band };
      });
      const crossings = anchors.filter((a) => a?.band).length;

      // Path across the page: out and back, over to the right, out and back
      // from there, over again… and always closing on the left side.
      let crossing = 0;
      anchors.forEach((anchor, index) => {
        if (!anchor) return;
        if (main.length === 0) {
          push(xm, Math.max(0, anchor.ay - 64));
        } else if (anchor.band) {
          crossing += 1;
          const [y1, y2] = anchor.band;
          const last = crossing === crossings;
          if (last ? side === "R" : crossing % 2 === 0) transfer(index, y1, y2);
          else loop(index, y1, y2);
        }

        const rootY = anchor.ay - (withStub ? BEND : 0);
        down(rootY);
        const at: Pt = [mirror(xm), rootY];
        const pad: Pt = withStub ? [mirror(padX), anchor.ay] : [mirror(xm), anchor.ay];
        roots.push({ at, knee: [mirror(xm + BEND), anchor.ay], pad });
      });
      if (main.length < 2) return;

      const cum = lengths(main);
      const total = cum[cum.length - 1];
      const lengthOf = (p: Pt) => {
        for (let i = main.length - 1; i >= 0; i--) if (main[i][0] === p[0] && main[i][1] === p[1]) return cum[i];
        return lengthAtY(main, cum, p[1]);
      };

      setLayout({
        width: Math.round(W),
        height: Math.round(box.height),
        main,
        cum,
        total,
        bundle: [offset(main, -spread), offset(main, spread)],
        spurs: spurs.map(({ pts, at }) => ({
          d: toD(pts),
          root: lengthOf(at),
          length: Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]),
          ring: pts[1],
        })),
        contacts: roots.map(({ at, knee, pad }) => {
          const pts: Pt[] = withStub ? [at, knee, pad] : [at, pad];
          const cumC = lengths(pts);
          return { d: toD(pts), root: lengthOf(at), length: cumC[cumC.length - 1] || 1, pad };
        }),
      });
    };

    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !layout) return;

    const q = <T extends Element>(sel: string) => Array.from(svg.querySelectorAll<T>(sel));
    const live = q<SVGPathElement>(".circuit-live-main");
    const lagging = q<SVGPathElement>(".circuit-live-bundle");
    const spurPaths = q<SVGPathElement>(".circuit-spur-live");
    const rings = q<SVGCircleElement>(".circuit-ring");
    const contactPaths = q<SVGPathElement>(".circuit-contact-live");
    const pads = q<SVGGElement>(".circuit-pad");
    const head = svg.querySelector<SVGGElement>(".circuit-head");
    const grip = svg.querySelector<SVGCircleElement>(".circuit-grip");
    const { main, cum, total } = layout;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const paint = (drawn: number) => {
      const len = Math.max(0, Math.min(total, drawn));
      live.forEach((path) => path.style.setProperty("stroke-dashoffset", String(total - len)));
      const lag = Math.max(0, len - 36) / total;
      lagging.forEach((path) => path.style.setProperty("stroke-dashoffset", String(1000 * (1 - lag))));
      layout.spurs.forEach((spur, i) => {
        const t = Math.min(1, Math.max(0, (len - spur.root) / (spur.length * 1.4)));
        spurPaths[i]?.style.setProperty("stroke-dashoffset", String(spur.length * (1 - t)));
        rings[i]?.classList.toggle("is-lit", t >= 1);
      });
      layout.contacts.forEach((contact, i) => {
        const t = Math.min(1, Math.max(0, (len - contact.root) / (contact.length * 1.2)));
        contactPaths[i]?.style.setProperty("stroke-dashoffset", String(contact.length * (1 - t)));
        pads[i]?.classList.toggle("is-lit", t >= 1);
      });
      const [hx, hy] = pointAt(main, cum, len);
      head?.setAttribute("transform", `translate(${hx.toFixed(1)} ${hy.toFixed(1)})`);
      grip?.setAttribute("cx", hx.toFixed(1));
      grip?.setAttribute("cy", hy.toFixed(1));
    };

    const scrollFor = (localY: number) =>
      Math.max(0, localY + svg.getBoundingClientRect().top + window.scrollY - window.innerHeight * PROBE);

    const jump = (event: Event) => {
      const index = pads.indexOf(event.currentTarget as SVGGElement);
      const contact = layout.contacts[index];
      if (contact) window.scrollTo({ top: scrollFor(contact.pad[1] + 24), behavior: reduce ? "auto" : "smooth" });
    };
    pads.forEach((pad) => pad.addEventListener("click", jump));

    if (reduce) {
      paint(total);
      svg.classList.add("is-static");
      return () => pads.forEach((pad) => pad.removeEventListener("click", jump));
    }

    // Born on arrival, then the current chases the visitor: eased when close,
    // racing at a capped speed across the long crossings.
    let drawn = 0;
    let frame = 0;
    let last = 0;
    const target = () => lengthAtY(main, cum, window.innerHeight * PROBE - svg.getBoundingClientRect().top);
    const tick = (now: number) => {
      const dt = last ? Math.min(48, now - last) : 16;
      last = now;
      const diff = target() - drawn;
      const cap = 2.6 * dt;
      drawn += Math.max(-cap, Math.min(cap, diff * 0.12 + Math.sign(diff) * 0.6));
      paint(drawn);
      if (Math.abs(target() - drawn) > 0.6) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
        last = 0;
      }
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    let dragging = false;
    const onDown = (event: PointerEvent) => {
      dragging = true;
      grip?.setPointerCapture(event.pointerId);
      svg.classList.add("is-dragging");
      event.preventDefault();
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      const localY = event.clientY - svg.getBoundingClientRect().top;
      const lastY = main[main.length - 1][1];
      window.scrollTo({ top: scrollFor(Math.min(lastY, Math.max(main[0][1], localY))) });
    };
    const onUp = (event: PointerEvent) => {
      dragging = false;
      if (grip?.hasPointerCapture(event.pointerId)) grip.releasePointerCapture(event.pointerId);
      svg.classList.remove("is-dragging");
    };

    paint(0);
    const birth = window.setTimeout(wake, 380);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    grip?.addEventListener("pointerdown", onDown);
    grip?.addEventListener("pointermove", onMove);
    grip?.addEventListener("pointerup", onUp);
    grip?.addEventListener("pointercancel", onUp);
    return () => {
      window.clearTimeout(birth);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      grip?.removeEventListener("pointerdown", onDown);
      grip?.removeEventListener("pointermove", onMove);
      grip?.removeEventListener("pointerup", onUp);
      grip?.removeEventListener("pointercancel", onUp);
      pads.forEach((pad) => pad.removeEventListener("click", jump));
    };
  }, [layout]);

  if (!layout) return <svg ref={svgRef} className="circuit-trace" aria-hidden="true" focusable="false" />;

  const mainD = toD(layout.main);
  const bundleD = layout.bundle.map(toD);

  return (
    <svg
      ref={svgRef}
      className="circuit-trace"
      aria-hidden="true"
      focusable="false"
      width={layout.width}
      height={layout.height}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
    >
      <defs>
        <mask id="circuit-lit" maskUnits="userSpaceOnUse" x="0" y="0" width={layout.width} height={layout.height}>
          <path
            className="circuit-live-main circuit-mask"
            d={mainD}
            style={{ strokeDasharray: layout.total, strokeDashoffset: layout.total }}
          />
        </mask>
      </defs>

      {/* Etched board: the full route, faint. */}
      <path className="circuit-base" d={mainD} />
      {bundleD.map((d, i) => (
        <path key={`bb${i}`} className="circuit-base circuit-base--thin" d={d} />
      ))}
      {layout.spurs.map((spur, i) => (
        <path key={`sb${i}`} className="circuit-base circuit-base--thin" d={spur.d} />
      ))}
      {layout.contacts.map((c, i) => (
        <path key={`cb${i}`} className="circuit-base" d={c.d} />
      ))}

      {/* Energised: drawn as the visitor scrolls. */}
      <path
        className="circuit-glow circuit-live-main"
        d={mainD}
        style={{ strokeDasharray: layout.total, strokeDashoffset: layout.total }}
      />
      {bundleD.map((d, i) => (
        <path
          key={`bl${i}`}
          className="circuit-live circuit-live--thin circuit-live-bundle"
          d={d}
          pathLength={1000}
          style={{ strokeDasharray: 1000, strokeDashoffset: 1000 }}
        />
      ))}
      <path
        className="circuit-live circuit-live-main"
        d={mainD}
        style={{ strokeDasharray: layout.total, strokeDashoffset: layout.total }}
      />
      {layout.spurs.map((spur, i) => (
        <path
          key={`sl${i}`}
          className="circuit-live circuit-live--thin circuit-spur-live"
          d={spur.d}
          style={{ strokeDasharray: spur.length, strokeDashoffset: spur.length }}
        />
      ))}
      {layout.contacts.map((c, i) => (
        <path
          key={`cl${i}`}
          className="circuit-live circuit-contact-live"
          d={c.d}
          style={{ strokeDasharray: c.length, strokeDashoffset: c.length }}
        />
      ))}

      {/* Sparks running along the energised part. */}
      <g mask="url(#circuit-lit)">
        <path className="circuit-spark" d={mainD} pathLength={1000} />
        <path className="circuit-spark circuit-spark--late" d={mainD} pathLength={1000} />
      </g>

      {layout.spurs.map((spur, i) => (
        <circle key={`r${i}`} className="circuit-ring" cx={spur.ring[0]} cy={spur.ring[1]} r={3.5} />
      ))}
      {layout.contacts.map((c, i) => (
        <g key={`p${i}`} className="circuit-pad">
          <circle className="circuit-pad-hit" cx={c.pad[0]} cy={c.pad[1]} r={16} />
          <circle className="circuit-pad-ring" cx={c.pad[0]} cy={c.pad[1]} r={4.5} />
        </g>
      ))}
      <g className="circuit-head" transform={`translate(${layout.main[0][0]} ${layout.main[0][1]})`}>
        <circle className="circuit-head-pulse" r={5} />
        <circle className="circuit-head-core" r={4} />
      </g>
      <circle className="circuit-grip" cx={layout.main[0][0]} cy={layout.main[0][1]} r={18} />
    </svg>
  );
}
