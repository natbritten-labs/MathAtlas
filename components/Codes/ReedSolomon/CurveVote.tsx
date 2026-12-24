'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { curveAt, voteOnCurves, type Curve } from '@/lib/codes/curve';
import { Board, Key, PixelSvg, linear, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';

const N = 7;
const TOP = 20;
const CURVES: { name: string; curve: Curve }[] = [{ name: 'Valley', curve: [18, -8, 1] }, { name: 'Hill', curve: [-1, 9, -1] }, { name: 'Line', curve: [2, 2, 0] }];
const X0 = 0.5;
const X1 = N + 0.5;

/** Seven points on a parabola. Move some, and find the curve that most of them still agree on. */
export function CurveVote() {
  const [which, setWhich] = useState(0);
  const [moved, setMoved] = useState<Record<number, number>>({ 1: 14, 4: 12 });
  const [picked, setPicked] = useState(1);
  const truth = CURVES[which].curve;
  const points = Array.from({ length: N }, (_, i) => [i + 1, moved[i] ?? curveAt(truth, i + 1)] as const);
  const wrong = points.flatMap(([x, y], i) => (y !== curveAt(truth, x) ? [i] : []));
  const key = points.map(([, y]) => y).join();
  const votes = useMemo(() => voteOnCurves(key.split(',').map((y, i) => [i + 1, Number(y)] as const)), [key]);
  const best = votes[0];
  const tie = votes.length > 1 && votes[1].on.length === best.on.length;
  const right = !tie && best.curve.every((c, i) => Math.abs(c - truth[i]) < 1e-6);
  const set = (i: number, y: number) => setMoved((m) => ({ ...m, [i]: Math.max(0, Math.min(TOP, Math.round(y))) }));
  const drag = useSinglePointerDrag<{ i: number }, SVGCircleElement>({
    onStart: (e) => {
      const i = Number(e.currentTarget.getAttribute('data-point') ?? -1);
      if (i < 0) return null;
      setPicked(i);
      return { i };
    },
    onMove: (e, s) => {
      const svg = e.currentTarget.ownerSVGElement;
      const b = svg?.getBoundingClientRect();
      if (b?.height) set(s.i, TOP - (((e.clientY - b.top - 12) / (b.height - 38)) * TOP));
    },
  });

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={300} label={`Seven points, ${wrong.length} of them moved. The best parabola passes through ${best.on.length}.`}>
          {(w, h) => {
            const x = linear(X0, X1, 10, w - 10);
            const y = linear(0, TOP, h - 26, 12);
            const draw = (c: Curve) => pathThrough(Array.from({ length: 81 }, (_, i) => X0 + ((X1 - X0) * i) / 80).map((v) => [x(v), Math.max(-20, Math.min(h + 20, y(curveAt(c, v))))] as const));
            return (
              <g>
                {[0, 5, 10, 15, 20].map((v) => <line key={v} x1={10} x2={w - 10} y1={y(v)} y2={y(v)} stroke={INK.grid} />)}
                {!right && <path d={draw(truth)} fill="none" stroke={INK.dim} strokeDasharray="4 5" strokeWidth={1.5} />}
                {(tie ? votes.filter((v) => v.on.length === best.on.length).slice(0, 4) : [best]).map((v, i) => <path key={i} d={draw(v.curve)} fill="none" stroke={right ? INK.fixed : INK.fooled} strokeWidth={2.5} opacity={tie ? 0.6 : 1} />)}
                {points.map(([px, py], i) => {
                  const off = wrong.includes(i);
                  return (
                    <g key={i}>
                      {off && <line x1={x(px)} x2={x(px)} y1={y(curveAt(truth, px))} y2={y(py)} stroke={INK.hit} strokeWidth={1.5} strokeDasharray="2 3" />}
                      <circle cx={x(px)} cy={y(py)} r={8} fill={off ? INK.hit : INK.data} stroke={i === picked ? INK.picked : 'none'} strokeWidth={3} />
                      <circle data-point={i} cx={x(px)} cy={y(py)} r={20} fill="transparent" style={{ cursor: 'ns-resize', touchAction: 'pinch-zoom' }} {...drag} />
                      <text x={x(px)} y={h - 8} textAnchor="middle" fontSize={12} fill={INK.dim}>{i < 3 ? `value ${i + 1}` : ''}</text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.data, 'as sent'], [INK.hit, 'moved'], [right ? INK.fixed : INK.fooled, right ? 'the curve most points agree on' : tie ? 'curves that tie' : 'the winning curve, which is wrong'], ...(right ? [] : [[INK.dim, 'the curve that was sent'] as const])]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Message" value={which} onValueChange={(v) => { setWhich(v); setMoved({}); }} options={CURVES.map((c, i) => ({ value: i, label: c.name }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Point to move" value={picked + 1} min={1} max={N} onValueChange={(v) => setPicked(v - 1)} />
          <LabeledSlider label="Its height" value={points[picked][1]} min={0} max={TOP} onValueChange={(v) => set(picked, v)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setMoved({ 1: 14, 4: 12 })}>Move two</ActionButton>
          <ActionButton onClick={() => {
            // A different curve that meets the true one at the first and last points, so three moved points and those two make five.
            const s = which === 0 ? -1 : 1;
            setMoved(Object.fromEntries([2, 3, 4].map((i) => [i, curveAt(truth, i + 1) + s * i * (i - 6)])));
          }}>Move three, in league</ActionButton>
          <ActionButton onClick={() => setMoved({})}>Put them back</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={wrong.length} label="points moved" tone={wrong.length > 2 ? 'rose' : undefined} />
          <DemoStat value={`${best.on.length} of ${N}`} label="points on the best curve" tone={right ? 'emerald' : 'amber'} />
          <DemoStat value={votes.length} label="different curves tried" />
        </div>
        <DemoCallout tone={right ? 'emerald' : 'amber'}>
          {wrong.length === 0
            ? 'All seven points lie on one parabola. Three would have been enough to draw it, so four are spare. Drag some points away.'
            : right
              ? `${best.on.length} points still agree on one parabola, and no other curve collects more than ${votes[1]?.on.length ?? 0}. The moved points are outvoted, and the curve shows where they belong.`
              : tie
                ? `Several curves each pass through ${best.on.length} points. There is no winner, so an honest decoder gives up.`
                : `The moved points have found a curve of their own and it passes through ${best.on.length} points. The vote elects it, and the decoder never knows.`}{' '}
          {wrong.length > 0 && wrong.length <= 2 ? 'With one or two moved this always works.' : ''}
        </DemoCallout>
        <DemoNote>A different parabola can share at most two points with the true one. So two impostors plus those two make four, and the true curve still has five. Three impostors plus two make five, which can beat the four that remain.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
