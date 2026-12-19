'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { criticalAngle, trace, type Surface, type Vec } from '@/lib/waves/rays';
import { CanvasBox, DEG, INK, Key, Legend, fmt, label, polyline, useCanvas } from '../shared/kit';

/**
 * A light guide in cross-section: a core of higher index inside a cladding of lower index. Rays are
 * traced from the left face. Below the acceptance angle every bounce is a total reflection; above
 * it, or when the fibre is bent too tightly, light leaks into the cladding.
 */

const LENGTH = 13; // in core widths
const HALF = 0.5;

/** The walls of the core: straight, or concentric arcs turning downwards with curvature k. */
function coreSurfaces(k: number, n1: number, n2: number): { surfaces: Surface[]; point: (s: number, off: number) => Vec } {
  if (k < 1e-4) {
    return {
      // Front is to the right of a → b, so the core is behind both walls.
      surfaces: [
        { kind: 'segment', a: [LENGTH, HALF], b: [0, HALF], front: n2, back: n1 },
        { kind: 'segment', a: [0, -HALF], b: [LENGTH, -HALF], front: n2, back: n1 },
        { kind: 'segment', a: [LENGTH, -HALF], b: [LENGTH, HALF], front: n1, back: n1, absorber: true },
      ],
      point: (s, off) => [s, off],
    };
  }
  const R = 1 / k;
  const centre: Vec = [0, -R];
  const sweep = LENGTH / R;
  const point = (s: number, off: number): Vec => [(R + off) * Math.sin(s / R), -R + (R + off) * Math.cos(s / R)];
  const start = Math.PI / 2 - sweep;
  return {
    surfaces: [
      { kind: 'arc', centre, radius: R + HALF, start, sweep, front: n2, back: n1 },
      { kind: 'arc', centre, radius: R - HALF, start, sweep, front: n1, back: n2 },
      { kind: 'segment', a: point(LENGTH, -HALF), b: point(LENGTH, HALF), front: n1, back: n1, absorber: true },
    ],
    point,
  };
}

export function FibreDemo() {
  const [entry, setEntry] = useState(20);
  const [core, setCore] = useState(1.5);
  const [cladding, setCladding] = useState(1.42);
  const [bend, setBend] = useState(0);
  const n2 = Math.min(cladding, core - 0.002);

  const { surfaces, point } = useMemo(() => coreSurfaces(bend, core, n2), [bend, core, n2]);
  const shoot = (airDegrees: number) => {
    const inside = Math.asin(Math.sin(airDegrees * DEG) / core);
    const r = trace([0.001, 0], [Math.cos(inside), Math.sin(inside)], surfaces, { maxEvents: 120, escapeLength: 3 });
    const leak = r.events.findIndex((e) => e.kind === 'refract');
    return { r, leak, guided: leak < 0 && r.events[r.events.length - 1]?.kind === 'absorb', bounces: r.events.filter((e) => e.kind === 'total').length };
  };
  const main = useMemo(() => shoot(entry), [entry, surfaces, core]); // eslint-disable-line react-hooks/exhaustive-deps
  // Share of a uniform fan of rays, −80° to 80°, that reaches the far end.
  const passed = useMemo(() => {
    let ok = 0;
    for (let a = -80; a <= 80; a += 2) if (shoot(a).guided) ok++;
    return ok / 81;
  }, [surfaces, core]); // eslint-disable-line react-hooks/exhaustive-deps

  const NA = Math.sqrt(Math.max(0, core * core - n2 * n2));
  const accept = Math.asin(Math.min(1, NA)) / DEG;
  const crit = criticalAngle(core, n2);

  const ref = useCanvas(
    (ctx, width, height) => {
      const outline: Vec[] = [];
      for (let j = 0; j <= 80; j++) outline.push(point((LENGTH * j) / 80, HALF));
      for (let j = 80; j >= 0; j--) outline.push(point((LENGTH * j) / 80, -HALF));
      const clad: Vec[] = [];
      for (let j = 0; j <= 80; j++) clad.push(point((LENGTH * j) / 80, 1.3 * HALF + 0.35));
      for (let j = 80; j >= 0; j--) clad.push(point((LENGTH * j) / 80, -1.3 * HALF - 0.35));
      const lo = [Math.min(-2.4, ...clad.map((p) => p[0])), Math.min(-1.8, ...clad.map((p) => p[1]))];
      const hi = [Math.max(...clad.map((p) => p[0])) + 0.4, Math.max(1.8, ...clad.map((p) => p[1]))];
      const u = Math.min((width - 16) / (hi[0] - lo[0]), (height - 40) / (hi[1] - lo[1]));
      const X = (x: number) => (width - u * (hi[0] - lo[0])) / 2 + (x - lo[0]) * u;
      const Y = (y: number) => (height + u * (hi[1] - lo[1])) / 2 - (y - lo[1]) * u;
      const fill = (pts: Vec[], colour: string) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
        ctx.closePath();
        ctx.fill();
      };
      fill(clad, 'rgba(148, 163, 184, 0.22)');
      fill(outline, 'rgba(125, 211, 252, 0.28)');
      const a = entry * DEG;
      const path: [number, number][] = [[X(-2.2 * Math.cos(a)), Y(-2.2 * Math.sin(a))], ...main.r.points.slice(0, main.leak < 0 ? undefined : main.leak + 3).map(([x, y]) => [X(x), Y(y)] as [number, number])];
      const lost = main.leak >= 0;
      polyline(ctx, lost ? path.slice(0, main.leak + 3) : path, INK.measured, 2);
      if (lost) polyline(ctx, path.slice(main.leak + 2, main.leak + 4), INK.drive, 2, [5, 4]);
      label(ctx, `core, n = ${fmt(core, 3)}`, 10, 14, INK.other);
      label(ctx, `cladding, n = ${fmt(n2, 3)}`, width - 10, 14, INK.matter, 'right');
    },
    [main, point, entry],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[260px] w-full sm:h-[340px]" role="img" aria-label={`A ray entering an optical fibre at ${entry} degrees, ${main.guided ? `guided to the end after ${main.bounces} reflections` : 'leaking out'}`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Angle of the ray in air" value={entry} displayValue={`${entry}°`} min={-60} max={60} step={1} onValueChange={setEntry} />
        <LabeledSlider label="Index of the core" value={core} displayValue={fmt(core, 3)} min={1.4} max={1.8} step={0.005} onValueChange={setCore} />
        <LabeledSlider label="Index of the cladding" value={n2} displayValue={fmt(n2, 3)} min={1} max={1.795} step={0.005} onValueChange={setCladding} />
        <LabeledSlider
          label="Bend"
          value={bend}
          displayValue={bend < 1e-4 ? 'straight' : `radius ${fmt(1 / bend, 0)} core widths`}
          min={0}
          max={0.12}
          step={0.002}
          onValueChange={setBend}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(crit / DEG, 1)}°`} label="critical angle at the core wall" tone="teal" />
          <DemoStat value={`±${fmt(accept, 1)}°`} label="accepted in a straight fibre" tone="teal" />
          <DemoStat value={main.guided ? main.bounces : 'lost'} label="reflections on the way" tone="amber" />
          <DemoStat value={`${fmt(passed * 100, 0)}%`} label="of rays from −80° to 80° get through" />
        </div>
        <DemoCallout>
          {main.guided ? (
            main.bounces > 0 ? (
              <>Every one of the {main.bounces} bounces is a total reflection, so nothing is lost at the wall. The ray reaches the far end with all its light.</>
            ) : (
              <>This ray goes straight down the middle and never touches the wall.</>
            )
          ) : bend > 0.001 && Math.abs(entry) < accept ? (
            <>In a straight fibre this ray would be trapped. The bend makes it meet the outer wall more squarely, below the critical angle of {fmt(crit / DEG, 1)}°, and it leaks. Fibre installers keep bends gentle for this reason.</>
          ) : (
            <>The ray meets the wall at less than the critical angle, so part of its light escapes at every bounce. Only rays within ±{fmt(accept, 1)}° of the axis are trapped.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>trapped ray</Key>
          <Key colour={INK.drive} dashed>
            light leaking out
          </Key>
        </Legend>
        <DemoNote>
          Rays in one plane, traced surface by surface. A real telecoms fibre has a core about 9 µm wide whose index is only about a third of a per cent above the cladding, so thin that light travels in it as a single wave pattern
          and rays are only a rough guide.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
