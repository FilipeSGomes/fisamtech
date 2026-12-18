"use client";

import { useEffect, useRef, useState } from "react";

type Branch = { y: number; d: string; length: number; padX: number };
type Layout = { width: number; height: number; x: number; top: number; end: number; branches: Branch[] };

const BEND = 14;
// The probe sits a little below the middle of the viewport: the pulsing head
// marks "you are here", and a section's contact lights while its heading is
// still in comfortable reading view.
const PROBE = 0.62;

/**
 * Circuit trace along the home page gutter. It is born in the hero when the
 * visitor arrives, follows the scroll down the page, bends a branch into each
 * section and lights its contact pad. The pulsing head can be dragged to scrub
 * the page, and each pad jumps to its section.
 *
 * Decorative and aria-hidden: every section stays reachable by the normal
 * navigation. With prefers-reduced-motion the trace is complete and static.
 */
export function CircuitTrace() {
  const svgRef = useRef<SVGSVGElement>(null);
  const sectionsRef = useRef<HTMLElement[]>([]);
  const [layout, setLayout] = useState<Layout | null>(null);

  // Measure the page: one branch per section heading, the hero included.
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".home-page");
    if (!root) return;

    const measure = () => {
      const box = root.getBoundingClientRect();
      const sections = Array.from(root.querySelectorAll<HTMLElement>(":scope > section"));
      const shell = sections[1]?.querySelector<HTMLElement>(".shell") ?? sections[0]?.querySelector<HTMLElement>(".shell");
      if (!shell || sections.length === 0) return;

      const shellLeft = shell.getBoundingClientRect().left - box.left;
      const x = shellLeft >= 72 ? Math.round(shellLeft - 44) : Math.max(8, Math.round(shellLeft / 2));
      const padX = Math.round(shellLeft - 14);
      const withStub = padX - x >= 28;

      const branches: Branch[] = [];
      const owners: HTMLElement[] = [];
      for (const section of sections) {
        const anchor = section.querySelector<HTMLElement>(".eyebrow, h1, h2");
        if (!anchor) continue;
        const r = anchor.getBoundingClientRect();
        const y = Math.round(r.top - box.top + Math.min(r.height / 2, 28));
        if (withStub) {
          const d = `M ${x} ${y - BEND} L ${x + BEND} ${y} H ${padX}`;
          branches.push({ y, d, length: Math.SQRT2 * BEND + (padX - x - BEND), padX });
        } else {
          branches.push({ y, d: "", length: 0, padX: x });
        }
        owners.push(section);
      }
      if (branches.length === 0) return;

      sectionsRef.current = owners;
      const top = Math.max(0, branches[0].y - 56);
      const end = branches[branches.length - 1].y - (withStub ? BEND : 0);
      setLayout({ width: Math.round(box.width), height: Math.round(box.height), x, top, end, branches });
    };

    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !layout) return;

    const trunk = svg.querySelector<SVGPathElement>(".circuit-trunk-live");
    const head = svg.querySelector<SVGGElement>(".circuit-head");
    const grip = svg.querySelector<SVGCircleElement>(".circuit-grip");
    const branchPaths = Array.from(svg.querySelectorAll<SVGPathElement>(".circuit-branch-live"));
    const pads = Array.from(svg.querySelectorAll<SVGGElement>(".circuit-pad"));
    const trunkLength = Math.max(1, layout.end - layout.top);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const paint = (probe: number) => {
      const reached = Math.min(trunkLength, Math.max(0, probe - layout.top));
      trunk?.style.setProperty("stroke-dashoffset", String(trunkLength - reached));
      const y = layout.top + reached;
      head?.setAttribute("transform", `translate(${layout.x} ${y})`);
      grip?.setAttribute("cy", String(y));
      layout.branches.forEach((branch, index) => {
        const start = branch.y - (branch.length ? BEND : 0);
        const span = Math.max(40, branch.length * 0.6);
        const t = Math.min(1, Math.max(0, (probe - start) / span));
        branchPaths[index]?.style.setProperty("stroke-dashoffset", String(branch.length * (1 - t)));
        pads[index]?.classList.toggle("is-lit", t >= 1);
      });
    };

    // Pads jump to their section.
    const jump = (event: Event) => {
      const index = pads.indexOf(event.currentTarget as SVGGElement);
      const section = sectionsRef.current[index];
      if (!section) return;
      const goal = layout.branches[index].y + svg.getBoundingClientRect().top + window.scrollY - window.innerHeight * PROBE + 24;
      window.scrollTo({ top: Math.max(0, goal), behavior: reduce ? "auto" : "smooth" });
    };
    pads.forEach((pad) => pad.addEventListener("click", jump));

    if (reduce) {
      paint(Number.POSITIVE_INFINITY);
      svg.classList.add("is-static");
      return () => pads.forEach((pad) => pad.removeEventListener("click", jump));
    }

    // Born on arrival: start at the top of the trunk and flow to the visitor.
    let current = layout.top;
    let frame = 0;
    let ease = 0.05;
    const target = () => window.innerHeight * PROBE - svg.getBoundingClientRect().top;
    const tick = () => {
      const goal = target();
      current += (goal - current) * ease;
      paint(current);
      if (Math.abs(goal - current) > 0.5) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
        ease = 0.14;
      }
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    // Drag the head to scrub the page.
    let dragging = false;
    const scrubTo = (clientY: number) => {
      const localY = clientY - svg.getBoundingClientRect().top;
      const clamped = Math.min(layout.end, Math.max(layout.top, localY));
      const goal = clamped + svg.getBoundingClientRect().top + window.scrollY - window.innerHeight * PROBE;
      window.scrollTo({ top: Math.max(0, goal) });
    };
    const onDown = (event: PointerEvent) => {
      dragging = true;
      grip?.setPointerCapture(event.pointerId);
      svg.classList.add("is-dragging");
      event.preventDefault();
    };
    const onMove = (event: PointerEvent) => {
      if (dragging) scrubTo(event.clientY);
    };
    const onUp = (event: PointerEvent) => {
      dragging = false;
      if (grip?.hasPointerCapture(event.pointerId)) grip.releasePointerCapture(event.pointerId);
      svg.classList.remove("is-dragging");
    };

    paint(current);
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

  const trunkLength = Math.max(1, layout.end - layout.top);
  const trunkD = `M ${layout.x} ${layout.top} V ${layout.end}`;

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
      <path className="circuit-base" d={trunkD} />
      {layout.branches.map((branch) => branch.d && <path key={`b${branch.y}`} className="circuit-base" d={branch.d} />)}
      <path
        className="circuit-live circuit-trunk-live"
        d={trunkD}
        style={{ strokeDasharray: trunkLength, strokeDashoffset: trunkLength }}
      />
      {layout.branches.map((branch) => (
        <path
          key={`l${branch.y}`}
          className="circuit-live circuit-branch-live"
          d={branch.d || `M ${layout.x} ${branch.y}`}
          style={{ strokeDasharray: branch.length || 1, strokeDashoffset: branch.length || 1 }}
        />
      ))}
      {layout.branches.map((branch) => (
        <g key={`p${branch.y}`} className="circuit-pad">
          <circle className="circuit-pad-hit" cx={branch.padX} cy={branch.y} r={16} />
          <circle className="circuit-pad-ring" cx={branch.padX} cy={branch.y} r={4.5} />
        </g>
      ))}
      <g className="circuit-head" transform={`translate(${layout.x} ${layout.top})`}>
        <circle className="circuit-head-pulse" r={5} />
        <circle className="circuit-head-core" r={4} />
      </g>
      <circle className="circuit-grip" cx={layout.x} cy={layout.top} r={18} />
    </svg>
  );
}
