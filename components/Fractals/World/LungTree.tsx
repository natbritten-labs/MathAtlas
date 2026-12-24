'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { AIRWAY_DIAMETERS, AIRWAY_LENGTHS, airwaySection } from '@/lib/fractals/data/airways';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { CanvasBox, DemoCallout, INK, Key, Legend, count, disc, drawAxes, drawCurve, fitBox, line, makePlot, useCanvas } from '../shared/kit';

const LAST = AIRWAY_DIAMETERS.length - 1;
/** Beyond this many splittings the drawing would be a solid blot, and its strokes thinner than a pixel. */
const DRAWN = 12;

interface Branch {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  generation: number;
}

/** The measured lengths and widths, laid out flat with angles of my own choosing. */
const TREE: Branch[] = (() => {
  const rand = makeRandom(8);
  const out: Branch[] = [];
  const grow = (x: number, y: number, heading: number, g: number) => {
    // Lengths are stretched for the short early branches, or the tree would overlap itself at once.
    const l = g === 0 ? 5 : 3.4 * AIRWAY_LENGTHS[g] ** 0.55;
    const [x1, y1] = [x + l * Math.cos(heading), y + l * Math.sin(heading)];
    out.push({ x0: x, y0: y, x1, y1, generation: g });
    if (g === DRAWN) return;
    const open = g === 0 ? 0.62 : 0.52;
    grow(x1, y1, heading + open * (0.75 + 0.5 * rand()), g + 1);
    grow(x1, y1, heading - open * (0.75 + 0.5 * rand()), g + 1);
  };
  grow(0, 0, -Math.PI / 2, 0);
  return out;
})();
const BOX = TREE.reduce((b, t) => ({ x0: Math.min(b.x0, t.x1), x1: Math.max(b.x1, t.x1), y0: Math.min(b.y0, t.y1), y1: Math.max(b.y1, t.y0) }), { x0: 0, x1: 0, y0: 0, y1: 0 });

/** The airways of a human lung, splitting in two again and again, against a law with one number in it. */
export function LungTree() {
  const [g, setG] = useState(6);
  const tree = useCanvas((ctx, w, h) => {
    const f = fitBox(BOX, w, h, 10);
    for (let k = 0; k <= Math.min(g, DRAWN); k++) {
      ctx.beginPath();
      for (const b of TREE) {
        if (b.generation !== k) continue;
        ctx.moveTo(f.x(b.x0), f.y(b.y0));
        ctx.lineTo(f.x(b.x1), f.y(b.y1));
      }
      ctx.strokeStyle = k === g ? INK.point : INK.shape;
      ctx.lineWidth = Math.max(0.6, AIRWAY_DIAMETERS[k] * f.unit * 0.5);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }, [g]);
  const chart = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [-0.5, 23.5], [-2, 0.5], { left: 48, right: 12, top: 26, bottom: 40 });
    drawAxes(ctx, plot, [0, 5, 10, 15, 20], [-2, -1, 0], { fmtY: (v) => ({ '-2': '0.1 mm', '-1': '1 mm', '0': '1 cm' })[String(v)] ?? '', xLabel: 'number of splittings' });
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = INK.dim;
    ctx.textAlign = 'left';
    ctx.fillText('width of one airway', 8, 15);
    drawCurve(ctx, plot, [0, LAST].map((k): [number, number] => [k, Math.log10(AIRWAY_DIAMETERS[0]) - (k * Math.LOG10E * Math.LN2) / 3]), INK.exact, 1.5, [5, 4]);
    line(ctx, plot.x(g), plot.top, plot.x(g), plot.top + plot.height, INK.pointSoft, 1.5);
    AIRWAY_DIAMETERS.forEach((d, k) => disc(ctx, plot.x(k), plot.y(Math.log10(d)), k === g ? 5.5 : 3.5, k === g ? INK.point : INK.shape));
  }, [g]);
  // The average factor per splitting so far, to set beside 2^(−1/3) = 0.79.
  const factor = g ? (AIRWAY_DIAMETERS[g] / AIRWAY_DIAMETERS[0]) ** (1 / g) : null;
  const mm = (cm: number) => `${(10 * cm).toFixed(cm < 0.1 ? 2 : 1)} mm`;
  const section = airwaySection(g);

  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <CanvasBox><canvas ref={tree} className="block h-72 w-full sm:h-80" role="img" aria-label={`A branching tree drawn to ${Math.min(g, DRAWN)} splittings`} /></CanvasBox>
        <CanvasBox className="border-t sm:border-l sm:border-t-0"><canvas ref={chart} className="block h-72 w-full sm:h-80" role="img" aria-label="Width of an airway against the number of splittings" /></CanvasBox>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.shape} dot>measured</Key>
          <Key colour={INK.point} dot>the chosen generation</Key>
          <Key colour={INK.exact} dashed>divided by the cube root of 2 each time</Key>
        </Legend>
        <LabeledSlider label="Splittings since the windpipe" value={g} min={0} max={LAST} onValueChange={setG} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(2 ** g)} label="airways side by side" />
          <DemoStat value={mm(AIRWAY_DIAMETERS[g])} label="width of each, measured" tone="amber" />
          <DemoStat value={factor ? `× ${factor.toFixed(2)}` : '—'} label="per splitting so far, on average (the rule: × 0.79)" />
          <DemoStat value={`${section < 100 ? section.toFixed(1) : count(Math.round(section))} cm²`} label="cross-section of all together" />
        </div>
        <DemoCallout>
          {g <= 6
            ? 'The first few airways narrow faster than the rule: the dots fall below the dashed line.'
            : g <= 16
              ? 'After fifteen splittings the dots are back near the dashed line. The rule gives the right overall drop, from 18 millimetres to less than 1. It does not get each step right: the real airways narrow quickly at first and slowly later.'
              : 'Here the rule fails, and for a reason. In the last airways air no longer flows but spreads by itself, and that works best in short, wide passages. The width stops shrinking, and after 23 splittings the tree ends.'}
        </DemoCallout>
        <DemoNote>Averages for an adult: E. R. Weibel, Morphometry of the Human Lung, 1963, model A. The tree is a flat sketch: its widths are in proportion, its angles and lengths are adjusted to fit, and it is drawn to {DRAWN} splittings at most.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
