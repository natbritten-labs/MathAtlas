'use client';

import React, { useMemo, useState } from 'react';
import { type Spike, spikes } from '@/lib/schanuel/hunter';
import { Reals } from '@/lib/schanuel/ball';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, Plot, powerTick, Stat, Verdict, whole, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const HEEGNER = [1, 2, 3, 7, 11, 19, 43, 67, 163];
/** e^(π√d) for whole d: a few of them come absurdly close to whole numbers. */
export function AlmostWhole() {
  const [d, setD] = useState(163);
  const [most, setMost] = useState(200);
  const all = useMemo(() => spikes(1, most), [most]);
  const at = all[Math.min(d, most) - 1];
  const ranked = useMemo(() => [...all].sort((a, b) => a.power - b.power).slice(0, 8), [all]);
  const next = ranked[(ranked.findIndex((s) => s.d === at.d) + 1) % ranked.length];
  const digits = useMemo(() => {
    const R = Reals.forDigits(75);
    const t = R.text(R.exp(R.mul(R.pi(), R.sqrt(R.int(at.d)))), String(at.near).length + Math.max(6, Math.ceil(-at.power) + 5));
    const [w, f] = t.split('.');
    const run = /^(9{3,}|0{3,})/.exec(f)?.[0] ?? '';
    return { w: whole(BigInt(w)), run, rest: f.slice(run.length) };
  }, [at]);
  const colour = (s: Spike) => (HEEGNER.includes(s.d) ? INK.free : INK.slate);
  return (
    <DemoFrame>
      <Board>
        <p className="py-3 text-center font-mono text-base font-semibold [overflow-wrap:anywhere] sm:text-lg" style={{ color: INK.text }} aria-live="polite">
          {withMath(`e^(π√${at.d})`)} = {digits.w}.<span style={{ color: INK.good }}>{digits.run}</span>{digits.rest}…
        </p>
        <Plot height={280} label="How close e to the π root d comes to a whole number, for each d" x={[0, most + 1]} y={[-12.8, 0]} yTicks={[-12, -9, -6, -3, 0]} formatY={powerTick} xLabel="d" yLabel="distance from a whole number">
          {(s) => (
            <g onClick={(e) => {
              const box = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
              const scale = (e.currentTarget.ownerSVGElement as SVGSVGElement).viewBox.baseVal?.width / box.width || 1;
              const v = ((e.clientX - box.left) * scale - s.x(0)) / (s.x(1) - s.x(0));
              setD(Math.max(1, Math.min(most, Math.round(v))));
            }}>
              <rect x={s.box.left} y={s.box.top} width={s.box.right - s.box.left} height={s.box.bottom - s.box.top} fill="transparent" />
              {all.map((x) => <line key={x.d} x1={s.x(x.d)} x2={s.x(x.d)} y1={s.y(0)} y2={s.y(x.power)} stroke={x.d === at.d ? INK.input : colour(x)} strokeWidth={x.d === at.d || HEEGNER.includes(x.d) ? 3 : Math.min(2, 260 / most)} />)}
              <circle cx={s.x(at.d)} cy={s.y(at.power)} r={6} fill={INK.input} stroke={INK.background} strokeWidth={2} />
            </g>
          )}
        </Plot>
        <Key items={[[INK.input, 'the chosen d'], [INK.free, 'd = 1, 2, 3, 7, 11, 19, 43, 67, 163'], [INK.slate, 'other d']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="d" value={at.d} min={1} max={most} step={1} onValueChange={setD} />
        <OptionGroup aria-label="Range of d" value={most} onValueChange={setMost} options={[60, 200, 700].map((v) => ({ value: v, label: `up to ${v}` }))} />
        <ActionButton onClick={() => setD(next.d)}>Next closest: d = {next.d}</ActionButton>
        <Stat value={<>{withMath(`10^−${(-at.power).toFixed(1)}`)}</>} label="distance from the nearest whole number" />
        <DemoCallout>
          {HEEGNER.includes(at.d) && at.d >= 43 ? (
            <><Verdict good={null}>Close for a reason.</Verdict> {at.d} is one of nine special numbers for which a certain number system has unique factorization. That makes a certain power series take a whole value here, and the leftover is tiny. The larger the number, the smaller the leftover.</>
          ) : at.power < -4 ? (
            <><Verdict good={null}>Closer than chance would explain.</Verdict> There is structure behind this one too, though {at.d} is not one of the nine special numbers.</>
          ) : (
            <>Nothing special. A random number would often come this close to a whole number.</>
          )}{' '}
          Still, it is not whole. By Gelfond and Schneider, {withMath(`e^(π√${at.d})`)} is transcendental.
        </DemoCallout>
        <DemoNote>Tap the chart to choose d. Charles Hermite knew in 1859 how close d = 163 comes. The gap is about {withMath('7.5 × 10^−13')}, so a calculator with 25 digits would call the number whole.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
