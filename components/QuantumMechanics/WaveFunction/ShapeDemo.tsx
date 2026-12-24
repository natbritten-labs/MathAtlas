'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { chiSquare, cumulative, draw, makeRandom } from '@/lib/quantum-mechanics/random';
import { CanvasBox, DemoCallout, INK, Key, Legend, PlayButtons, drawArea, drawAxes, drawCurve, fmt, line, makePlot, tick, useCanvas, useRedraw, useSimLoop } from '../shared/kit';
import { Handles, through, useOverlay } from '../shared/Handles';

/** Shape ψ with nine grips, then let detections land one at a time. */

const HALF = 4;
const BINS = 48;
const FINE = 480;
const AT = Array.from({ length: 9 }, (_, i) => -HALF + (i + 0.5) * ((2 * HALF) / 9));
type Preset = 'waves' | 'hump' | 'two' | 'own';
const PRESETS: Record<Exclude<Preset, 'own'>, number[]> = {
  waves: [0.1, 0.45, 0.85, 0.35, -0.55, -0.95, -0.3, 0.35, 0.15],
  hump: [0, 0.05, 0.3, 0.8, 1, 0.8, 0.3, 0.05, 0],
  two: [0.1, 0.7, 0.95, 0.3, 0, 0.3, 0.95, 0.7, 0.1],
};

const plotOf = (w: number, h: number) => makePlot(w, h * 0.5, [-HALF, HALF], [-1.25, 1.25], { left: 44, right: 14, top: 12, bottom: 8 });

export function ShapeDemo() {
  const [preset, setPreset] = useState<Preset>('waves');
  const [shape, setShape] = useState(PRESETS.waves);
  const [running, setRunning] = useState(false);
  const [box, width, height] = useOverlay();
  const [tickNow, redraw] = useRedraw();
  const rand = useRef(makeRandom(11));
  const counts = useRef<{ key: number[]; bins: Float64Array; total: number; last: number | null } | null>(null);

  const { psi, chance, binned } = useMemo(() => {
    const f = through(AT, shape);
    const edge = (x: number) => Math.min(1, (HALF - Math.abs(x)) / 0.3);
    const raw = Float64Array.from({ length: FINE }, (_, i) => {
      const x = -HALF + ((i + 0.5) * 2 * HALF) / FINE;
      return f(x) * edge(x);
    });
    const h = (2 * HALF) / FINE;
    const n = raw.reduce((s, v) => s + v * v, 0) * h;
    const ok = n > 1e-6;
    const amp = ok ? raw.map((v) => v / Math.sqrt(n)) : raw;
    const b = new Float64Array(BINS);
    for (let i = 0; i < FINE; i++) b[Math.floor((i * BINS) / FINE)] += amp[i] ** 2 * h;
    return { psi: amp, chance: ok ? cumulative(amp.map((v) => v * v)) : null, binned: b };
  }, [shape]);

  const fresh = () => ({ key: shape, bins: new Float64Array(BINS), total: 0, last: null });
  const detect = (many: number) => {
    const c = counts.current!;
    if (!chance) return;
    for (let k = 0; k < many; k++) {
      const i = draw(chance, rand.current);
      const b = Math.floor((i * BINS) / FINE);
      c.bins[b]++;
      c.total++;
      c.last = b;
    }
  };
  if (!counts.current || counts.current.key !== shape) {
    counts.current = fresh();
    detect(60);
  }
  const c = counts.current;

  useSimLoop(
    () => {
      if (c.total < 100_000) detect(c.total < 300 ? 1 : c.total < 3000 ? 8 : 60);
      else setRunning(false);
      redraw();
    },
    running,
    box,
  );

  const top = Math.max(...binned) * (BINS / (2 * HALF));
  const { z } = chiSquare(c.bins, binned);

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = plotOf(w, h);
      drawAxes(ctx, p, [-4, -2, 0, 2, 4], [0], { yLabel: 'ψ', fmtX: () => '', fmtY: tick });
      const peak = Math.max(1e-9, ...psi.map(Math.abs));
      // Drawn at the height of the grips; only the shape of ψ matters, its size is set by normalising.
      const f = through(AT, shape);
      const scale = chance ? Math.max(...psi.map((v, i) => Math.abs(f(-HALF + ((i + 0.5) * 2 * HALF) / FINE)))) / peak : 1;
      drawCurve(ctx, p, Array.from(psi, (v, i) => [-HALF + ((i + 0.5) * 2 * HALF) / FINE, v * scale]), INK.re, 2.2);
      ctx.save();
      ctx.translate(0, h * 0.5);
      const q = makePlot(w, h * 0.5, [-HALF, HALF], [0, Math.max(0.1, top * 1.35)], { left: 44, right: 14, top: 8, bottom: 40 });
      drawAxes(ctx, q, [-4, -2, 0, 2, 4], [], { xLabel: 'place found (nm)', yLabel: 'how often', fmtX: tick });
      const bw = (2 * HALF) / BINS;
      for (let i = 0; i < BINS; i++) {
        const v = c.total ? c.bins[i] / c.total / bw : 0;
        ctx.fillStyle = i === c.last ? INK.prob : INK.probSoft;
        const y = Math.max(q.top, q.y(v));
        ctx.fillRect(q.x(-HALF + i * bw) + 0.5, y, q.width / BINS - 1, q.y(0) - y);
      }
      if (chance) {
        const pts = Array.from(psi, (v, i) => [-HALF + ((i + 0.5) * 2 * HALF) / FINE, v * v] as [number, number]);
        drawArea(ctx, q, pts, 0, 'rgba(226, 232, 240, 0.05)');
        drawCurve(ctx, q, pts, INK.exact, 1.6, [5, 4]);
      }
      line(ctx, q.left, q.y(0), q.left + q.width, q.y(0), INK.axis);
      ctx.restore();
    },
    [tickNow, shape],
  );

  const pick = (p: Preset) => {
    setPreset(p);
    if (p !== 'own') setShape(PRESETS[p]);
  };

  return (
    <DemoFrame>
      <CanvasBox>
        <div ref={box} className="relative h-[400px] w-full">
          <canvas ref={ref} className="h-full w-full" role="img" aria-label={`A wave function shaped by nine grips, and a histogram of ${c.total} detections`} />
          {width > 0 && (
            <Handles
              plot={plotOf(width, height)}
              at={AT}
              values={shape}
              min={-1.2}
              max={1.2}
              step={0.05}
              colour={INK.re}
              name={(i) => `Height of ψ at ${fmt(AT[i], 1)} nanometres`}
              onChange={(i, v) => {
                setPreset('own');
                setShape(shape.map((s, k) => (k === i ? v : s)));
              }}
            />
          )}
        </div>
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Starting shape"
          options={[
            { value: 'waves', label: 'Up and down' },
            { value: 'hump', label: 'One hump' },
            { value: 'two', label: 'Two humps' },
            { value: 'own', label: 'Your own', disabled: preset !== 'own' },
          ]}
          value={preset}
          onValueChange={pick}
        />
        <PlayButtons
          running={running}
          onToggle={() => setRunning(!running)}
          onReset={() => {
            counts.current = fresh();
            setRunning(false);
            redraw();
          }}
          resetLabel="Clear the counts"
        >
          <ActionButton onClick={() => { detect(1); redraw(); }}>Detect one</ActionButton>
          <ActionButton onClick={() => { detect(1000); redraw(); }}>1,000 more</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={c.total.toLocaleString('en-US')} label="electrons detected, each prepared in this same state" />
          <DemoStat value={c.last === null ? '—' : `${fmt(-HALF + (c.last + 0.5) * ((2 * HALF) / BINS), 1)} nm`} label="where the latest one was found" />
        </div>
        <DemoCallout>
          {!chance ? (
            <>With ψ flat at zero there is no electron to find. Lift at least one grip.</>
          ) : c.total < 200 ? (
            <>Each detection is a single place, and nothing in ψ says which it will be. The dashed curve says only how likely each place is. Press Play and let them pile up.</>
          ) : Math.abs(z) < 3 ? (
            <>
              After {c.total.toLocaleString('en-US')} detections the bars follow the dashed curve as closely as chance allows. Where ψ dips below zero the bars still rise: the chance is the square of ψ, and only at a
              crossing of zero is the electron never found.
            </>
          ) : (
            <>The bars stray from the curve by more than chance usually allows. That happens now and then: about one run in several hundred. Clear the counts and try again.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.re}>ψ (drag the grips)</Key>
          <Key colour={INK.probSoft}>detections</Key>
          <Key colour={INK.exact} dashed>|ψ|², the Born rule’s prediction</Key>
        </Legend>
        <DemoNote>ψ is rescaled so that the chances add up to 1. Detections are drawn at random from |ψ|² and sorted into bins a sixth of a nanometre wide. Here ψ is a real number everywhere; in general it is complex.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
