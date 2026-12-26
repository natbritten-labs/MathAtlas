'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { cx, hunt, polyRoots, safeRadius, windingOnCircle, type Complex } from '@/lib/number-systems/roots';
import { arrow, BOLD, Callout, clamp, disc, drawGrid, fade, glow, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, polyline, SMALL, Stage, stamp } from '../shared/kit';
import { POLYS } from './polys';

const LEVELS = 12;
/** Distance from 0, squeezed so that near and far both fit. Directions stay as they are. */
const squeeze = (r: number) => Math.log(1 + r) / Math.LN10;
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const HALF = 2.6;
export function WindingDemo() {
  const [which, setWhich] = useState('five');
  const [centre, setCentre] = useState<Complex>(cx(0.2, 0.3));
  const [radius, setRadius] = useState(1.6);
  const [level, setLevel] = useState(0);
  const [along, setAlong] = useState(20);
  const p = POLYS.find((v) => v.id === which)!.p;
  const n = p.length - 1;
  const roots = useMemo(() => polyRoots(p), [p]);
  const wind = useMemo(() => windingOnCircle(p, centre, radius), [p, centre, radius]);
  const boxes = useMemo(() => hunt(p, HALF, LEVELS), [p]);
  const far = safeRadius(p);
  const near = wind.closest < 0.02;
  const { turns, path } = wind;
  const big = Math.max(...path.map((z) => squeeze(Math.hypot(z.re, z.im)))) || 1;
  const wide = 3.1;
  const now = path[Math.round((along / 100) * (path.length - 1))];
  const now0 = cx(centre.re + radius * Math.cos((2 * Math.PI * along) / 100), centre.im + radius * Math.sin((2 * Math.PI * along) / 100));
  const found = boxes[level];
  const put = (x: number, y: number) => setCentre(cx(clamp(x, -HALF, HALF), clamp(y, -HALF, HALF)));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="z goes once round your circle">
          <Stage
            height={(w) => Math.min(370, w)}
            label={`A circle of radius ${radius.toFixed(2)} in the plane of z, and ${found.length} squares that hold solutions.`}
            draw={(ctx, w, h) => {
              const v = makeView(w, h, wide);
              drawGrid(ctx, v);
              if (level) for (const b of found) {
                const s = Math.max(9, 2 * b.half * v.unit);
                ctx.strokeStyle = INK.good;
                ctx.lineWidth = 2;
                ctx.strokeRect(v.X(b.x) - s / 2, v.Y(b.y) - s / 2, s, s);
                ctx.fillStyle = fade(INK.good, 0.15);
                ctx.fillRect(v.X(b.x) - s / 2, v.Y(b.y) - s / 2, s, s);
                label(ctx, String(b.count), v.X(b.x) + s / 2 + 8, v.Y(b.y) - s / 2 - 5, INK.good, 'center', BOLD);
              }
              ctx.beginPath();
              ctx.arc(v.X(centre.re), v.Y(centre.im), Math.max(0, radius * v.unit), 0, 2 * Math.PI);
              ctx.strokeStyle = INK.one;
              ctx.lineWidth = 3;
              ctx.stroke();
              glow(ctx, v.X(now0.re), v.Y(now0.im), 5, INK.two);
              if (radius < 0.12) label(ctx, 'your circle', v.X(centre.re) + 14, v.Y(centre.im), INK.one, 'left', SMALL);
            }}
            overlay={(w, h) => {
              const v = makeView(w, h, wide);
              const a = -0.7;
              return (
                <>
                  <Grip x={v.X(centre.re)} y={v.Y(centre.im)} colour={INK.one} name="The middle of the circle" value={`${centre.re.toFixed(2)} + ${centre.im.toFixed(2)}i`} onMove={(x, y) => put(v.x(x), v.y(y))} onNudge={(x, y) => put(centre.re + 0.05 * x, centre.im + 0.05 * y)} />
                  {radius > 0.35 ? <Grip x={v.X(centre.re + radius * Math.cos(a))} y={v.Y(centre.im + radius * Math.sin(a))} size={13} colour={INK.one} name="The size of the circle" value={radius.toFixed(2)} onMove={(x, y) => setRadius(clamp(Math.hypot(v.x(x) - centre.re, v.y(y) - centre.im), 0.02, 3))} onNudge={(x, y) => setRadius(clamp(radius + 0.05 * (x || y), 0.02, 3))} /> : null}
                </>
              );
            }}
          />
        </Panel>
        <Panel title="p(z) meanwhile goes round 0" tone={INK.out}>
          <Stage
            height={(w) => Math.min(370, w)}
            label={`The path of p of z runs ${times(turns)} round 0.`}
            draw={(ctx, w, h) => {
              const r = Math.min(w, h) / 2 - 16;
              const at = (z: Complex): [number, number] => { const s = Math.hypot(z.re, z.im); const k = s ? (r * squeeze(s)) / big / s : 0; return [w / 2 + k * z.re, h / 2 - k * z.im]; };
              for (const d of [0.1, 1, 10, 100, 1000]) { const s = (r * squeeze(d)) / big; if (s < 1.35 * r) { ctx.beginPath(); ctx.arc(w / 2, h / 2, s, 0, 2 * Math.PI); ctx.strokeStyle = INK.grid; ctx.lineWidth = 1; ctx.stroke(); if (s > 26) label(ctx, String(d), w / 2 + 4, h / 2 - s - 6, INK.dim, 'left', SMALL); } }
              const pts = path.map(at);
              polyline(ctx, pts, INK.out, 2.6);
              for (let k = 30; k < pts.length; k += 90) arrow(ctx, ...pts[k - 4], ...pts[k + 4], INK.out, 2.6, 10);
              line(ctx, w / 2, h / 2, ...at(now), fade(INK.two, 0.8), 1.8);
              disc(ctx, w / 2, h / 2, 6, INK.exact);
              glow(ctx, ...at(now), 5, INK.two);
              ctx.fillStyle = INK.background;
              ctx.fillRect(4, 4, 92, 24);
              stamp(ctx, near ? 'touches 0' : `turns: ${turns}`, 10, 16, near ? INK.bad : INK.exact, BOLD, 'left');
            }}
          />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.one}>your circle</Key>
        <Key colour={INK.out}>p(z) for all points of it</Key>
        <Key colour={INK.two}>one point, and its p(z)</Key>
        <Key colour={INK.exact}>zero</Key>
        {level ? <Key colour={INK.good}>squares that hold solutions, with how many</Key> : null}
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Polynomial" value={which} onValueChange={(v) => { setWhich(v); setLevel(0); }} options={POLYS.map((v) => ({ value: v.id, label: `p(z) = ${v.name}` }))} />
        <LabeledSlider label="Radius of the circle" value={radius} min={0.02} max={3} step={0.02} displayValue={radius.toFixed(2)} onValueChange={setRadius} />
        <LabeledSlider label="Point on the circle" value={along} min={0} max={100} displayValue={`${along}% round`} onValueChange={setAlong} />
        <Callout tone={near ? 'rose' : turns ? 'emerald' : undefined}>
          {near ? 'Your circle runs through a solution, so the path runs through 0, and there is no saying how often it goes round. Move the circle a little.'
            : turns === 0 ? 'The path does not go round 0 at all. There is no solution inside this circle. Make it larger, or move it.'
              : <><strong>p(z) goes {times(turns)} round 0, so there {turns === 1 ? 'is 1 solution' : `are ${turns} solutions`} inside,</strong> counted with repetition. Shrink the circle without touching 0 in the second picture, and the count cannot change. {turns === n ? `These are all ${n} of them.` : ''}</>}
        </Callout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={level >= LEVELS} onClick={() => setLevel(level + 1)}>{level ? 'Quarter the squares again' : 'Hunt with squares'}</ActionButton>
          <ActionButton disabled={!level} onClick={() => setLevel(0)}>Clear the squares</ActionButton>
        </div>
        {level ? <Callout>Quartered {times(level)}. Each square has sides of length {(2 * found[0].half).toPrecision(2)}, and the counts add up to {found.reduce((s, b) => s + b.count, 0)}. {level >= 6 ? `The middles are ${found.map((b) => `${b.x.toFixed(2)} ${b.y < 0 ? '−' : '+'} ${Math.abs(b.y).toFixed(2)}i`).join(', ').replace(/(^|, )-/g, '$1−')}.` : 'Empty quarters have been thrown away.'}</Callout> : null}
        <DemoNote>Any circle about 0 with a radius of {far.toFixed(1)} or more holds every solution of this equation. The squares are counted in the same way as the circle, by the turns that p(z) makes as z runs along the edge. In the second picture, distances from 0 are squeezed and directions are true. {roots.length} solutions exist here in all.</DemoNote>
        <Keep name="centre x" value={centre.re} min={-HALF} max={HALF} onRestore={(v) => setCentre((c) => cx(v, c.im))} />
        <Keep name="centre y" value={centre.im} min={-HALF} max={HALF} onRestore={(v) => setCentre((c) => cx(c.re, v))} />
      </DemoControls>
    </DemoFrame>
  );
}
