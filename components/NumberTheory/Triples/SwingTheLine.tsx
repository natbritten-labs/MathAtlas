'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { gcd } from '@/lib/number-theory/divisibility';
import { secondPoint, type Conic } from '@/lib/number-theory/triples';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, count, dot, segment, text, useLoop, useStill } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

interface Curve extends Conic { id: string; label: string; half: number; name: string }
const CURVES: Curve[] = [
  { id: 'circle', label: 'x² + y² = 1', k: 1, r: 1, start: [-1, 0], half: 1.35, name: 'circle' },
  { id: 'two', label: 'x² + y² = 2', k: 1, r: 2, start: [-1, -1], half: 1.8, name: 'circle' },
  { id: 'ellipse', label: 'x² + 2y² = 3', k: 2, r: 3, start: [-1, -1], half: 2.05, name: 'ellipse' },
  { id: 'hyperbola', label: 'x² − 2y² = 1', k: -2, r: 1, start: [-1, 0], half: 4.2, name: 'hyperbola' },
  { id: 'three', label: 'x² + y² = 3', k: 1, r: 3, start: null, half: 2.1, name: 'circle' },
];
type Slope = readonly [p: number, q: number];

/** Every slope p ⁄ q in lowest terms with both parts at most n, in order. */
function slopes(n: number): Slope[] {
  const out: Slope[] = [];
  for (let q = 1; q <= n; q++) for (let p = -n; p <= n; p++) if (gcd(Math.abs(p), q) === 1) out.push([p, q]);
  return out.sort((a, b) => a[0] / a[1] - b[0] / b[1]);
}
const signed = (n: number) => (n < 0 ? `−${count(-n)}` : count(n));

/** Swing a line of rational slope about one point of a conic; its other crossing is rational too. */
export function SwingTheLine() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [id, setId] = useState('circle');
  const [most, setMost] = useState(9);
  const [slope, setSlope] = useState<Slope>([1, 2]);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);
  const curve = CURVES.find((c) => c.id === id)!;
  const all = useMemo(() => slopes(most), [most]);
  const points = useMemo(() => (curve.start ? all.map(([p, q]) => (q * q + curve.k * p * p === 0 ? null : secondPoint(curve, p, q))) : []), [all, curve]);
  const at = Math.max(0, all.findIndex((s) => s[0] === slope[0] && s[1] === slope[1]));
  const go = (i: number) => setSlope(all[((i % all.length) + all.length) % all.length]);
  useLoop(box, running && !!curve.start, (dt) => { clock.current += dt; if (clock.current > 0.22) { clock.current = 0; go(at + 1); } });
  const nearest = (v: number) => all.reduce((best, s) => (Math.abs(Math.atan(s[0] / s[1]) - v) < Math.abs(Math.atan(best[0] / best[1]) - v) ? s : best), all[0]);
  const [p, q] = slope;
  const hit = curve.start && q * q + curve.k * p * p !== 0 ? secondPoint(curve, p, q) : null;
  const back = hit && curve.start && hit[0] === curve.start[0] * hit[2] && hit[1] === curve.start[1] * hit[2];
  const triangle = id === 'circle' && hit && hit[0] !== 0 && hit[1] !== 0;
  const scale = (w: number, h: number) => Math.min(w, h) / (2 * curve.half);
  const sides = hit && [Math.abs(hit[0]), Math.abs(hit[1]), hit[2]];
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Caption>{curve.start ? 'Drag to swing the line. It turns about the violet point.' : 'This circle has no point with rational coordinates, so there is nothing to turn a line about.'}</Caption>
        <Stage
          height="clamp(320px, 56vw, 470px)"
          label={hit ? `A line of slope ${p}/${q} meets the ${curve.name} again at ${hit[0]}/${hit[2]}, ${hit[1]}/${hit[2]}.` : `The curve ${curve.label}.`}
          deps={[curve, slope, points]}
          onDrag={(e) => {
            if (!curve.start) return;
            const s = scale(e.w, e.h);
            const [x, y] = [(e.x - e.w / 2) / s - curve.start[0], (e.h / 2 - e.y) / s - curve.start[1]];
            if (Math.hypot(x, y) < 0.08) return;
            setRunning(false);
            setSlope(nearest(Math.atan(x === 0 ? 1e9 * Math.sign(y) : y / x)));
          }}
          onNudge={(r, u) => { setRunning(false); go(at + r + u); }}
          draw={(ctx, w, h) => {
            const s = scale(w, h);
            const X = (x: number) => w / 2 + x * s;
            const Y = (y: number) => h / 2 - y * s;
            const [wide, tall] = [w / 2 / s, h / 2 / s];
            for (let i = Math.ceil(-wide); i <= wide; i++) segment(ctx, X(i), 0, X(i), h, i ? INK.grid : INK.faint);
            for (let i = Math.ceil(-tall); i <= tall; i++) segment(ctx, 0, Y(i), w, Y(i), i ? INK.grid : INK.faint);
            ctx.strokeStyle = INK.other;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            const { k, r } = curve;
            if (k > 0) ctx.ellipse(X(0), Y(0), Math.sqrt(r) * s, Math.sqrt(r / k) * s, 0, 0, 2 * Math.PI);
            else for (const side of [-1, 1]) for (let i = -60; i <= 60; i++) {
              const y = (i / 60) * tall;
              const x = side * Math.sqrt(r - k * y * y);
              if (i === -60) ctx.moveTo(X(x), Y(y)); else ctx.lineTo(X(x), Y(y));
            }
            ctx.stroke();
            if (!curve.start) return;
            points.forEach((v) => { if (v) dot(ctx, X(v[0] / v[2]), Y(v[1] / v[2]), 3, alpha(INK.prime, 0.75)); });
            const [x0, y0] = curve.start;
            const far = 40;
            const len = Math.hypot(p, q);
            segment(ctx, X(x0 - (far * q) / len), Y(y0 - (far * p) / len), X(x0 + (far * q) / len), Y(y0 + (far * p) / len), INK.white, 1.8);
            if (hit) {
              const [x, y] = [hit[0] / hit[2], hit[1] / hit[2]];
              if (triangle) {
                ctx.beginPath();
                ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(x), Y(0)); ctx.lineTo(X(x), Y(y)); ctx.closePath();
                ctx.fillStyle = alpha(INK.good, 0.22);
                ctx.fill();
                ctx.strokeStyle = INK.good;
                ctx.lineWidth = 2;
                ctx.stroke();
              }
              dot(ctx, X(x), Y(y), 9, INK.prime, INK.background);
              const [mx, my] = [X(x), Y(y)];
              text(ctx, `(${signed(hit[0])}⁄${hit[2]}, ${signed(hit[1])}⁄${hit[2]})`, clamp(mx, 80, w - 80), clamp(my + (y >= 0 ? -20 : 22), 14, h - 14), { size: 14, mono: true, halo: true });
            }
            dot(ctx, X(x0), Y(y0), 8, INK.third, INK.background);
          }}
        />
        <Key items={curve.start ? [[INK.third, 'the point the line turns about'], [INK.prime, 'where it meets the curve again'], ...(id === 'circle' ? [[INK.good, 'a right triangle'] as const] : [])] : [[INK.other, curve.label]]} />
        <Readings>
          <Reading name="Slope of the line">{curve.start ? `${signed(p)}/${q}` : '—'}</Reading>
          <Reading name="Slopes tried">{curve.start ? count(all.length) : '—'}</Reading>
          <Reading name="In whole numbers" colour={INK.prime}>
            {!sides ? '—' : <>{sides[0]}<sup>2</sup> {curve.k > 0 ? '+' : '−'} {Math.abs(curve.k) > 1 && `${Math.abs(curve.k)} · `}{sides[1]}<sup>2</sup></>}
          </Reading>
          <Reading name="equals">{!sides ? '—' : <>{curve.r > 1 && `${curve.r} · `}{sides[2]}<sup>2</sup> = {count(curve.r * sides[2] ** 2)}</>}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Curves" value={id} options={CURVES.map((c) => ({ value: c.id, label: c.label }))} onValueChange={(v) => { setId(v); setRunning(false); if (v !== 'circle') setSlope([1, 3]); else setSlope([1, 2]); }} />
        <LabeledSlider label="Largest number allowed in the slope" value={most} min={3} max={24} onValueChange={(v) => { setMost(v); setSlope(([a, b]) => (Math.max(Math.abs(a), b) <= v ? [a, b] : [1, 2])); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={still || !curve.start} onClick={() => setRunning((v) => !v)}>{running ? 'Stop' : 'Swing it'}</ActionButton>
          <ActionButton disabled={!curve.start} onClick={() => { setRunning(false); go(at + 1); }}>Next slope</ActionButton>
        </div>
        <DemoCallout tone={curve.start ? undefined : 'rose'}>
          {!curve.start
            ? 'A rational point would give whole numbers with a² + b² = 3c² and no common factor. On a clock of 4 hours squares are 0 or 1, so a² + b² = 3c² forces all three to be even. That contradicts having no common factor.'
            : !hit
              ? 'This line runs alongside the curve and never meets it again.'
              : back
                ? 'This line only touches the curve here, so the second point is the first one over again.'
                : triangle
                  ? `Clear the denominators and the point becomes a right triangle with sides ${count(sides![0])}, ${count(sides![1])} and ${count(sides![2])}.`
                  : `One crossing is rational and so is the slope. The two crossings are the roots of a quadratic equation with rational coefficients, so the other one, ${signed(hit[0])}⁄${hit[2]}, ${signed(hit[1])}⁄${hit[2]}, is rational too.`}
        </DemoCallout>
        <DemoNote>Every rational point is reached, because the line joining two rational points has a rational slope or stands upright. The dots mark all the slopes allowed by the slider.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
