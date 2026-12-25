'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { SYMBOLS, readFraction, scatter, solveConway } from '@/lib/real-analysis/conway';
import { decimalQ, exact, powBig, q, type Q } from '@/lib/real-analysis/rational';
import { Digits, INK, Key, Legend, MARGIN, SMALL, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, disc, line, makeFrame, plain } from '../shared/kit';

const TALL = 10;
/** A repeatable source of chance, so that the same window always shows the same points. */
function chance(seed: number) {
  let s = (seed * 7919 + 11) % 2147483647;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

/** Conway's function takes every value in every window, however small. */
export function ConwayBase13() {
  const [centre, setCentre] = useState<Q>(() => q(1, 2));
  const [zoom, setZoom] = useState(0);
  const [goal, setGoal] = useState('3.14159');
  const target = useMemo(() => exact(goal), [goal]);
  const half = useMemo(() => q(BigInt(1), BigInt(2) * powBig(10, zoom)), [zoom]);
  const cloud = useMemo(() => scatter(centre, half, 2600, chance(zoom + 1)), [centre, half, zoom]);
  const { x, digits, kept } = useMemo(() => solveConway(centre, half, target), [centre, half, target]);
  const value = Number(goal);
  const off = q((x.n * centre.d - centre.n * x.d) * half.d, x.d * centre.d * half.n);
  const t = Number((off.n * BigInt(1000000)) / off.d) / 1e6;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.5, 300, 400)}
        label={`Points of Conway's function in a window of width 10 to the minus ${zoom}`}
        frame={(w, h) => makeFrame(w, h, [-1, 1], [-TALL, TALL], { ...MARGIN, top: 26, bottom: 30 })}
        deps={[cloud, t, value]}
        handles={[{ id: 'goal', label: 'the value you want', axis: 'y', x: -1, y: clamp(value, -TALL, TALL), colour: INK.point, step: 0.1, set: (_, y) => setGoal(String(Math.round(clamp(y, -TALL, TALL) * 100) / 100)) }]}
        draw={(ctx, f) => {
          axes(ctx, f, [], [-10, -5, 0, 5, 10]);
          // nearly every x gives 0
          line(ctx, f.left, f.y(0), f.left + f.width, f.y(0), INK.curve, 2);
          for (const p of cloud) if (Math.abs(p.y) <= TALL) {
            ctx.fillStyle = `rgba(52, 211, 153, ${0.35 + 0.5 * ((p.t * 7919) % 1) ** 2})`;
            ctx.fillRect(f.x(p.t) - 1, f.y(p.y) - 1, 2, 2);
          }
          const [px, py] = [f.x(t), f.y(clamp(value, -TALL, TALL))];
          line(ctx, f.left, py, f.left + f.width, py, INK.point, 1.4, [6, 4]);
          line(ctx, px, f.top + f.height, px, py, INK.point, 1.4);
          disc(ctx, px, py, 12, INK.pointSoft);
          disc(ctx, px, py, 5.5, INK.point);
          ctx.font = SMALL;
          box(ctx, f.left, f.h - 24, f.width, 1, INK.axis);
          caption(ctx, 'value', 8, 11);
          caption(ctx, `window ${zoom === 0 ? '1' : `1/10^${zoom}`} wide`, f.left + f.width / 2, f.h - 10, INK.dim, 'center');
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve} dot>some points of the graph</Key>
          <Key colour={INK.point}>the value you want, and an x in this window that has it</Key>
        </Legend>
        <TypeBox label="value" aria-label="value the function should take" value={goal} check={(s) => (/^\s*-?\d+(\.\d+)?\s*$/.test(s) && s.trim().length <= 24 && readFraction(s) ? null : 'Type a decimal number with at most 24 characters')} onChange={(s) => setGoal(s.trim())} presets={['3.14159', '-2', '1000', '0.001']} />
        <LabeledSlider label="Zoom" displayValue={<>10<sup>{zoom}</sup></>} value={zoom} min={0} max={60} onValueChange={setZoom} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (setCentre(x), setZoom(Math.min(60, zoom + 3)))} disabled={zoom >= 60}>Zoom in on that point</ActionButton>
          <ActionButton onClick={() => (setCentre(q(1, 2)), setZoom(0))}>Start again</ActionButton>
        </div>
        <div className="rounded-lg bg-[#0a0a1a] p-3 text-slate-400">
          <span className="text-xs">x in base 13: </span>
          <Digits>0.{digits.map((v, i) => <span key={i} className={i < kept ? 'text-slate-400' : v > 9 ? 'text-violet-300' : 'text-amber-300'}>{SYMBOLS[v]}</span>)}000…</Digits>
          <div className="mt-2">
            <span className="text-xs">x in ordinary digits: </span>
            <Digits>{decimalQ(x, Math.min(40, zoom + 8))}…</Digits>
          </div>
        </div>
        <div>
          <Stat value={plain(value)} label="value of the function there, exactly" tone="amber" />
        </div>
        <DemoCallout>
          The pale digits put x into the window. The coloured ones spell the value: ⊕ or ⊖ for the sign, ⊙ for the decimal point. Any window leaves room for them, so in every window, however small, the function takes every value there is.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
