'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { ISING_TC } from '@/lib/thermo/ising';
import { type SizeCurve, collapseGap, rescale } from '@/lib/thermo/criticality';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { clipped, grip } from '../Boltzmann/shared';
import { useRuns } from '../Ising/runs';
import { SIZE_COLOUR, UNITS } from '../Ising/shared';

/** Magnetisation curves of four sizes, slid onto one another by rescaling both axes. */

const SIZES = [8, 16, 32, 64];
const TS = Array.from({ length: 33 }, (_, i) => 2 + (0.6 * i) / 32);
const TARGET = 3000;
const MARGIN = { left: 68, right: 14, top: 14, bottom: 38 };
const A: [number, number] = [0, 2];
const B: [number, number] = [0, 0.5];
const MAP = 33;

export function CollapsePanel() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [Tc, setTc] = useState(2.27);
  const [smallest, setSmallest] = useState(true);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const { runs, tick, done, restart, samples } = useRuns(SIZES, TS, running && visible, TARGET);
  const curves = useMemo(() => {
    void tick;
    const out: SizeCurve[] = [];
    for (const L of SIZES) {
      const mine = runs.filter((r) => r.L === L);
      if (mine.every((r) => r.result)) out.push({ L, T: TS, y: mine.map((r) => r.result?.m ?? { value: NaN, error: NaN }) });
    }
    return out;
  }, [runs, tick]);
  const used = useMemo(() => (smallest ? curves : curves.filter((c) => c.L > 8)), [curves, smallest]);

  // The map of gaps is worked out a few cells at a time, over and over as the data improve.
  const map = useRef({ gaps: new Float64Array(MAP * MAP).fill(NaN), next: 0, left: 0, used: null as SizeCurve[] | null, Tc: 0 });
  const [mapTick, redrawMap] = useRedraw();
  useChunkedLoop(
    (budget) => {
      const deadline = performance.now() + budget;
      const m = map.current;
      if (used.length < 2) return true;
      if (m.used !== used || m.Tc !== Tc) {
        m.used = used;
        m.Tc = Tc;
        m.left = MAP * MAP;
      }
      if (m.left === 0) return true;
      while (m.left > 0 && performance.now() < deadline) {
        m.left--;
        const i = m.next % MAP;
        const j = Math.floor(m.next / MAP);
        m.gaps[m.next] = collapseGap(used, Tc, A[0] + ((A[1] - A[0]) * (i + 0.5)) / MAP, B[0] + ((B[1] - B[0]) * (j + 0.5)) / MAP);
        m.next = (m.next + 1) % (MAP * MAP);
      }
      redrawMap();
      return true;
    },
    visible,
    { budgetMs: 3 },
  );

  const gap = used.length >= 2 ? collapseGap(used, Tc, a, b) : NaN;
  const ref = useCanvas(
    (ctx, w, h) => {
      const scaled = curves.map((c) => ({ L: c.L, points: rescale(c, Tc, a, b) }));
      const reach = Math.min(0.14 * 64 ** a, Math.max(0.16, 0.14 * 64 ** Math.min(a, 1) * 0.45));
      const x: [number, number] = [-reach, reach];
      const top = 1.08 * 64 ** b;
      const plot = makePlot(w, h, x, [0, top], MARGIN);
      drawAxes(ctx, plot, niceTicks(x[0], x[1], w < 420 ? 4 : 6).filter((v) => v > x[0] && v < x[1]), niceTicks(0, top, 4), {
        xLabel: a === 0 ? '(T − T_c)/T' : `(T − T_c)/T × L^{${fixed(a, 2)}}`,
        yLabel: b === 0 ? '⟨|m|⟩' : `⟨|m|⟩ × L^{${fixed(b, 3)}}`,
        fmtX: (v) => fixed(v, reach < 0.5 ? 2 : reach < 3 ? 1 : 0),
        fmtY: (v) => fixed(v, top < 2 ? 1 : 0),
      });
      line(ctx, plot.x(0), plot.top, plot.x(0), plot.top + plot.height, INK.muted, 1, [2, 4]);
      clipped(ctx, plot, () => {
        for (const { L, points } of scaled) {
          const faint = L === 8 && !smallest;
          ctx.globalAlpha = faint ? 0.3 : 1;
          drawCurve(ctx, plot, points.map((p): [number, number] => [p.x, p.y]), SIZE_COLOUR[L], 1.5);
          for (const p of points) if (p.x > x[0] && p.x < x[1]) errorDot(ctx, plot, p.x, p.y, p.error, SIZE_COLOUR[L], 2.5);
        }
        ctx.globalAlpha = 1;
      });
      if (!curves.length) label(ctx, 'measuring', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [curves, a, b, Tc, smallest],
  );

  const mapRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, A, B, MARGIN);
      const cw = plot.width / MAP;
      const ch = plot.height / MAP;
      const { gaps } = map.current;
      for (let j = 0; j < MAP; j++) {
        for (let i = 0; i < MAP; i++) {
          const g = gaps[i + MAP * j];
          if (!Number.isFinite(g)) continue;
          const t = clamp(Math.log(g / 0.01) / Math.log(60), 0, 1);
          ctx.fillStyle = `rgb(${Math.round(250 - 232 * t)}, ${Math.round(204 - 180 * t)}, ${Math.round(21 + 45 * t)})`;
          ctx.fillRect(plot.left + i * cw, plot.top + plot.height - (j + 1) * ch, cw + 0.6, ch + 0.6);
        }
      }
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], [0, 0.125, 0.25, 0.375, 0.5], { xLabel: 'power for the temperature axis (drag)', yLabel: 'power for m', fmtX: (v) => fixed(v, 1), fmtY: (v) => fixed(v, 3) });
      const px = plot.x(a);
      const py = plot.y(b);
      grip(ctx, px, py, INK.accent);
      label(ctx, 'bright: the curves agree', plot.left + plot.width - 8, plot.top + 12, INK.text, 'right', SMALL);
    },
    [mapTick, a, b, curves],
  );
  const drag = useDrag((px, py) => {
    const el = mapRef.current;
    if (!el) return;
    const plot = makePlot(el.clientWidth, el.clientHeight, A, B, MARGIN);
    setA(clamp(Number(plot.xInv(px).toFixed(2)), A[0], A[1]));
    setB(clamp(Number((B[0] + ((plot.top + plot.height - py) / plot.height) * (B[1] - B[0])).toFixed(3)), B[0], B[1]));
  });

  const best = map.current.gaps.reduce((k, g, i) => (Number.isFinite(g) && !(g >= map.current.gaps[k]) ? i : k), 0);
  const bestGap = map.current.gaps[best];
  const bestA = A[0] + ((A[1] - A[0]) * ((best % MAP) + 0.5)) / MAP;
  const bestB = B[0] + ((B[1] - B[0]) * (Math.floor(best / MAP) + 0.5)) / MAP;
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[350px] w-full" role="img" aria-label="Magnetisation against temperature at four sizes, with both axes rescaled." />
        <canvas ref={mapRef} className="h-[320px] w-full cursor-crosshair touch-none md:h-[350px]" role="img" aria-label="Map of how well the curves agree, for every pair of powers. Drag the dot." {...drag} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            onClick={() => {
              setA(0);
              setB(0);
            }}
          >
            No rescaling
          </ActionButton>
          <ActionButton
            onClick={() => {
              setA(1);
              setB(0.125);
              setTc(2.27);
            }}
          >
            The exact powers: 1 and 1/8
          </ActionButton>
          <ToggleButton pressed={smallest} onPressedChange={setSmallest}>
            Compare 8 × 8 too
          </ToggleButton>
          <ActionButton onClick={() => setRunning((v) => !v)} disabled={done}>
            {done ? 'Finished' : running ? 'Pause' : 'Go on measuring'}
          </ActionButton>
          <ActionButton onClick={restart}>Measure afresh</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Multiply (T − T_c)/T by L to the power" value={a} displayValue={fixed(a, 2)} min={A[0]} max={A[1]} step={0.01} onValueChange={setA} tone="rose" />
          <LabeledSlider label="Multiply m by L to the power" value={b} displayValue={fixed(b, 3)} min={B[0]} max={B[1]} step={0.005} onValueChange={setB} tone="rose" />
          <LabeledSlider label="Critical temperature used, J/k" value={Tc} displayValue={fixed(Tc, 3)} min={2.2} max={2.34} step={0.005} onValueChange={setTc} tone="teal" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(gap) ? `${fixed(100 * gap, 1)}%` : '—'} label="typical gap between the curves where they overlap" tone="rose" />
          <DemoStat value={Number.isFinite(bestGap) ? `${fixed(100 * bestGap, 1)}%` : '—'} label="smallest gap anywhere on the map" />
          <DemoStat value={Number.isFinite(bestGap) ? `${fixed(bestA, 2)} and ${fixed(bestB, 2)}` : '—'} label={`powers there, to about ±${fixed((A[1] - A[0]) / MAP, 2)} and ±${fixed((B[1] - B[0]) / MAP, 2)}, the size of a cell`} />
          <DemoStat value="1 and 1/8" label={`exact: 1/ν and β/ν, with T_c = ${fixed(ISING_TC, 4)}`} tone="teal" />
        </div>
        <DemoCallout>
          {!Number.isFinite(gap)
            ? used.length < 2
              ? 'Measuring.'
              : 'With these powers the curves hardly overlap, so there is nothing to compare.'
            : gap < 0.03
              ? 'Four sizes, one curve. Near its critical point a lattice knows its own side only by comparison with the correlation length; measure temperature and magnetisation in the right units and every lattice is the same lattice.'
              : 'Drag the dot on the map towards the bright spot and watch the curves slide. Only one pair of powers brings them together, and the pair is a measurement: no infinite lattice was needed.'}
        </DemoCallout>
        <Legend>
          {SIZES.map((L) => (
            <Key key={L} colour={SIZE_COLOUR[L]}>
              {L} × {L}
            </Key>
          ))}
        </Legend>
        <DemoNote>
          {UNITS} Wolff’s clusters, {samples.toLocaleString('en-US')} samples of {TARGET.toLocaleString('en-US')} at each of {runs.length} settings between T = 2 and 2.6. Temperatures are measured by (T − T<sub>c</sub>)/T, the change in 1/T, which
          keeps the curves together over a wider range than (T − T<sub>c</sub>)/T<sub>c</sub>; the exponents are the same. Small lattices never agree perfectly, at any powers, because they are made of few sites. The gap is the
          root mean square of relative differences, between straight lines joining the points.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
