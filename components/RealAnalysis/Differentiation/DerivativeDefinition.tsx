'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { derivativeOf, formula, tryFormula } from '@/lib/real-analysis/formula';
import { doubleStrip, formulaStrip, spot, straightness } from '@/lib/real-analysis/microscope';
import { q } from '@/lib/real-analysis/rational';
import { INK, Key, Legend, MARGIN, Stage, Stat, TypeBox, DemoCallout, axes, caption, clamp, disc, line, makeFrame, plain, sci, trace, useSimLoop } from '../shared/kit';

const START: Record<string, number> = { 'x^3 - x': 0.9, 'sin(x)': 0.7, 'abs(x)': 0, 'cbrt(x)': 0, 'x sin(1/x)': 0.05, 'e^x': 0 };
const COUNT = 321;

/** Zoom in on a point with the same scale both ways. If a derivative exists, the curve turns into a line. */
export function DerivativeDefinition() {
  const [source, setSource] = useState('x^3 - x');
  const [a, setA] = useState(0.9);
  const [zoom, setZoom] = useState(0.2);
  const [goal, setGoal] = useState<number | null>(null);
  const [doubles, setDoubles] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const f = useMemo(() => formula(source), [source]);
  useSimLoop((dt) => {
    if (goal === null) return;
    const next = zoom + Math.sign(goal - zoom) * dt * (zoom > 3 ? 3 : 1.2);
    const there = (goal - next) * (goal - zoom) <= 0;
    setZoom(there ? goal : next);
    if (there) setGoal(null);
  }, goal !== null, ref);
  const half = 10 ** -zoom;
  const strip = useMemo(() => formulaStrip(f.expr, spot(q(Math.round(a * 100), 100)), half, COUNT), [f, a, half]);
  const rough = useMemo(() => doubleStrip(f.f, a, half, COUNT), [f, a, half]);
  const { slope, bend } = useMemo(() => straightness(strip, half), [strip, half]);
  // the rules of differentiation give |x| the slope 0 at 0, so believe them only where curve and slope are shown to be unbroken
  const d = useMemo(() => {
    const df = derivativeOf(f);
    const near = df?.enclose.on(a - 1e-9, a + 1e-9);
    return df && near?.cont && Number.isFinite(near.lo + near.hi) && f.enclose.on(a - 1e-9, a + 1e-9)?.cont ? df.f(a) : NaN;
  }, [f, a]);
  const known = strip.value !== null;
  // ordinary numbers are as fine as can be next to 0, so the red curve does not always show steps
  const stepped = doubles && zoom > 9 && strip.y.some((y, i) => Math.abs(y - rough.y[i]) > 0.05 * half);
  const steep = slope / half;
  const straight = known && bend < 0.01;
  // the slopes from the point to each side
  const [low, high] = [-strip.y[0] / half, strip.y[COUNT - 1] / half];
  const show = (v: number) => (Number.isFinite(v) ? (Math.abs(v) < 1e4 ? plain(Number(v.toPrecision(5))) : sci(v)) : 'none');
  return (
    <DemoFrame>
      <div ref={ref}>
        <Stage
          height={(w) => clamp(w * 0.55, 300, 430)}
          label={`${source} near ${plain(a)}, magnified ${sci(1 / half)} times`}
          frame={(w, h) => {
            // the same scale both ways
            const tall = (h - 40) / (w - 24);
            return makeFrame(w, h, [-1, 1], [-tall, tall], { ...MARGIN, left: 12, right: 12, top: 14, bottom: 26 });
          }}
          deps={[strip, rough, doubles]}
          draw={(ctx, g) => {
            axes(ctx, g, [-1, -0.5, 0, 0.5, 1], [0], (v) => (v === 0 ? 'a' : `${v < 0 ? 'a −' : 'a +'} ${sci(Math.abs(v) * half)}`), () => '');
            line(ctx, g.x(0), g.top, g.x(0), g.top + g.height, INK.grid);
            if (known && Number.isFinite(d)) trace(ctx, g, [[-1, -d], [1, d]], INK.exact, 1.6, [6, 5]);
            if (doubles && zoom > 9) {
              const steps: [number, number][] = [];
              rough.t.forEach((t, i) => {
                if (i) steps.push([t, rough.y[i - 1] / half]);
                steps.push([t, rough.y[i] / half]);
              });
              trace(ctx, g, steps, INK.fail, 1.6);
            }
            trace(ctx, g, Array.from(strip.t, (t, i): [number, number] => [t, strip.y[i] / half]), INK.curve, 3, [], 10);
            if (known) disc(ctx, g.x(0), g.y(0), 5, INK.point);
            caption(ctx, 'same scale up as across', 14, 12);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the curve, computed with as many digits as it needs</Key>
          <Key colour={INK.exact}>line with slope f′(a)</Key>
          {doubles && <Key colour={INK.fail}>the same curve with ordinary 16-digit numbers</Key>}
        </Legend>
        <TypeBox label="f(x) =" aria-label="function" value={source} check={(s) => tryFormula(s).error} onChange={(s) => (setSource(s), setA(START[s] ?? a))} presets={Object.keys(START)} />
        <LabeledSlider label="a" displayValue={plain(a)} value={a} min={-3} max={3} step={0.01} onValueChange={(v) => setA(Math.round(v * 100) / 100)} />
        <LabeledSlider label="Magnification" displayValue={<>10<sup>{zoom.toFixed(1)}</sup></>} value={zoom} min={-0.5} max={100} step={0.1} onValueChange={(v) => (setGoal(null), setZoom(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setGoal(goal !== null ? null : zoom < 4 ? 4 : zoom < 17 ? 17.5 : 0.2)}>{goal !== null ? 'Stop' : zoom < 4 ? 'Zoom in' : zoom < 17 ? 'Past the sixteenth digit' : 'Back out'}</ActionButton>
          <ToggleButton pressed={doubles} onPressedChange={setDoubles}>Show ordinary computer numbers</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat value={known ? show(steep) : 'none'} label="slope of the best line in the window" />
          <Stat value={known && Number.isFinite(bend) ? bend < 1e-4 ? sci(bend) : `${(100 * bend).toPrecision(2)}%` : 'none'} label="how far the curve strays from that line, as a share of the window" alarming={known && bend > 0.05} />
          <Stat value={known ? `${show(low)}, ${show(high)}` : 'none'} label="slopes from a to the two edges of the window" tone="amber" />
        </div>
        <DemoCallout>
          {!known
            ? 'The function has no value at a, so it has no derivative there.'
            : (straight
              ? `In this window the curve is a straight line to within one part in a hundred.${zoom > 3 && Number.isFinite(d) ? ' Its slope is the derivative.' : ' Keep zooming to see whether that lasts.'}`
              : zoom < 3
                ? 'The curve still bends here. Zoom in. Where there is a derivative, the bend fades away.'
                : 'After all this zooming the curve is still not a straight line that you could give a slope to. No sign of a derivative here.')
              + (stepped ? ' The red steps are no property of the function. An ordinary computer number has about 16 digits, and at this depth it has run out of them.' : '')}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
