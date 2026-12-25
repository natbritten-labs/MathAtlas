'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { flatLog, logSize, overtakes } from '@/lib/real-analysis/taylor';
import { DemoCallout, INK, Key, Legend, Stage, Stat, TypeBox, axes, box, caption, clamp, count, disc, line, makeFrame, plain, trace } from '../shared/kit';

const RIVALS = ['x^12', 'x^40', 'x^20/1000', 'e^(-1/abs(x))', 'e^(-1/x^4)'];
const [DEEP, LOW, MOST] = [3, -70, 60];
/** 10^v in a form that is true to two digits however small it is. */
function power(v: number): string {
  if (!Number.isFinite(v)) return '0';
  if (v > -3) return plain(Number((10 ** v).toPrecision(3)));
  if (v < -1e4) return `10^${count(Math.round(v)).replace('-', '−')}`;
  const e = Math.floor(v);
  const m = (10 ** (v - e)).toPrecision(2);
  return m === '1.0' ? `10^${String(e).replace('-', '−')}` : m === '10' ? `10^${String(e + 1).replace('-', '−')}` : `${m} × 10^${String(e).replace('-', '−')}`;
}
/** The n of a plain power of x, which has a slope that can be dragged. */
const powerOf = (s: string) => {
  const m = /^x\^(\d+)$/.exec(s.replace(/\s/g, ''));
  return m && Number(m[1]) >= 1 && Number(m[1]) <= 300 ? Number(m[1]) : null;
};

/** e^(−1/x²) against any rival: once to scale, once with both axes counted in powers of ten. */
export function FlatterThanAnyPower() {
  const [source, setSource] = useState('x^12');
  const [z, setZ] = useState(0.1);
  const grip = useRef<{ t: number; z: number } | null>(null);
  const n = powerOf(source);
  const expr = useMemo(() => formula(source).expr, [source]);
  // size of the rival at x = ±10^−s, as a power of ten; the larger side counts
  const rival = useMemo(() => (s: number) => (n !== null ? -n * s : Math.max(logSize(expr, 10 ** -s), logSize(expr, -(10 ** -s))) / Math.LN10), [expr, n]);
  const w = 10 ** -z;
  const scale = rival(z);
  // the deepest place where the rival is still the lower one: exact for a power, otherwise looked for on a fine grid
  const cross = useMemo(() => {
    if (n !== null) return -Math.log10(overtakes(n));
    for (let k = 1200; k >= 0; k--) {
      const s = (k / 1200) * (DEEP + 1);
      if (!(flatLog(s) <= rival(s))) return s;
    }
    return 0;
  }, [n, rival]);
  const lost = cross > DEEP;
  const sizeAt = (u: number) => (u === 0 ? -Infinity : logSize(expr, u * w) / Math.LN10);
  const to = (v: number) => 10 ** clamp(v - scale, -300, 300);
  const steps = Array.from({ length: 401 }, (_, i) => -1 + i / 200);
  const deep = Array.from({ length: 401 }, (_, i) => ((DEEP + 0.2) * i) / 400);
  const usable = Number.isFinite(scale);
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Stage
          height={(width) => clamp(width * 0.95, 290, 380)}
          label={`e to the minus 1 over x squared, and ${source}, for x between minus ${power(-z)} and ${power(-z)}`}
          frame={(W, h) => makeFrame(W, h, [-1, 1], [-0.2, 1.25], { left: 16, right: 16, top: 26, bottom: 28 })}
          deps={[source, z]}
          scrub={(t, _, phase) => {
            if (phase === 'end' || phase === 'cancel') return void (grip.current = null);
            const at = Math.max(0.05, Math.abs(t));
            // the spot under the finger stays under it, so pulling outwards zooms in
            if (phase === 'start') grip.current = { t: at, z };
            else if (grip.current) setZ(clamp(grip.current.z + Math.log10(at / grip.current.t), 0, DEEP));
          }}
          onKey={(e) => {
            const by = e.key === 'ArrowUp' || e.key === '+' ? 0.05 : e.key === 'ArrowDown' || e.key === '-' ? -0.05 : 0;
            if (!by) return;
            setZ(clamp(z + by, 0, DEEP));
            e.preventDefault();
            e.stopPropagation();
          }}
          draw={(ctx, f) => {
            axes(ctx, f, [-1, 0, 1], [0, 1], (u) => (u ? `${u < 0 ? '−' : ''}${power(-z)}` : '0'), () => '');
            trace(ctx, f, steps.map((u): [number, number] => [u, u ? to(sizeAt(u)) : 0]), INK.other, 2.4);
            trace(ctx, f, steps.map((u): [number, number] => [u, u ? to(flatLog(z - Math.log10(Math.abs(u)))) : 0]), INK.curve, 3, [], 8);
            const edge = 10 ** (z - cross);
            if (!lost && edge < 1) for (const s of [1, -1]) {
              line(ctx, f.x(s * edge), f.top, f.x(s * edge), f.y(0), INK.point, 1.4, [5, 4]);
              disc(ctx, f.x(s * edge), f.y(to(flatLog(cross))), 4.5, INK.point);
            }
            caption(ctx, 'pull the curve outwards to zoom in', 8, 11);
          }}
        />
        <Stage
          height={(width) => clamp(width * 0.95, 290, 380)}
          className="border-t border-white/10 sm:border-l sm:border-t-0"
          label="Both values as powers of ten, against the zoom"
          frame={(W, h) => makeFrame(W, h, [0, DEEP + 0.2], [LOW, 4], { left: 46, right: 14, top: 26, bottom: 28 })}
          deps={[source, z]}
          handles={n !== null ? [{ id: 'n', label: 'power n: tilts the line', axis: 'y', x: Math.min(DEEP, 60 / n), y: -n * Math.min(DEEP, 60 / n), colour: INK.other, step: Math.min(DEEP, 60 / n), text: `n = ${n}`, set: (_, y) => setSource(`x^${clamp(Math.round(-y / Math.min(DEEP, 60 / n)), 1, MOST)}`) }] : []}
          scrub={(x, _, phase) => {
            if (phase !== 'end' && phase !== 'cancel') setZ(clamp(x, 0, DEEP));
          }}
          draw={(ctx, f) => {
            box(ctx, f.x(z), f.top, f.left + f.width - f.x(z), f.height, 'rgba(251, 191, 36, 0.10)');
            axes(ctx, f, [0, 1, 2, 3], [0, -20, -40, -60], (s) => (s ? power(-s) : 'x = 1'), (v) => (v ? `10^${String(v).replace('-', '−')}` : '1'));
            trace(ctx, f, deep.map((s): [number, number] => [s, Math.max(-1e6, rival(s))]), INK.other, 2.4);
            trace(ctx, f, deep.map((s): [number, number] => [s, Math.max(-1e6, flatLog(s))]), INK.curve, 3, [], 8);
            line(ctx, f.x(z), f.top, f.x(z), f.top + f.height, INK.point, 1.8);
            if (!lost && cross > 0) disc(ctx, f.x(cross), f.y(Math.max(LOW, flatLog(cross))), 4.5, INK.point);
            caption(ctx, 'both values, in powers of ten', 8, 11);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>
            e<sup>−1/x²</sup>, and 0 at 0
          </Key>
          <Key colour={INK.other}>size of the rival</Key>
          <Key colour={INK.point}>the part in the first picture</Key>
        </Legend>
        <TypeBox label="rival =" aria-label="rival function" value={source} check={(s) => tryFormula(s).error ?? (Number.isFinite(logSize(formula(s).expr, 0.5)) ? null : 'The rival needs a value other than 0 at x = 0.5')} onChange={setSource} presets={RIVALS} />
        <LabeledSlider label="Zoom towards 0" displayValue={`${plain(Number((1 / w).toPrecision(3)))}×`} value={z} min={0} max={DEEP} step={0.01} onValueChange={setZ} tone="amber" />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={power(flatLog(z))} label={`e^(−1/x²) at the edge, x = ${power(-z)}`} />
          <Stat value={usable ? power(scale) : 'none'} label="size of the rival there" tone="blue" />
        </div>
        <DemoCallout>
          {n !== null
            ? z >= cross
              ? 'In this window the green curve is below the power all the way. In the second picture a power is a straight line, however steep, and the green curve bends away under every one of them. So at 0 it is flatter than every power of x.'
              : `Nearer to 0 than ${plain(Number((10 ** -cross).toPrecision(3)))} the green curve is below this power. Zoom in until that part fills the window. Then tilt the line for a higher power.`
            : !usable
              ? 'The rival has no size that could be computed at the edge of this window.'
              : lost
                ? 'This rival is still below the green curve as far down as was checked. It does not behave like a power: a function can be flatter still than the green one.'
                : `The green curve is the lower one at every place that was checked nearer to 0 than ${plain(Number((10 ** -cross).toPrecision(3)))}. For powers of x that is a theorem. For this rival it is only what the samples show.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
