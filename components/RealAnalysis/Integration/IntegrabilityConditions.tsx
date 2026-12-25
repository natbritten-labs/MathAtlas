'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { tallestIn, type Spikes } from '@/lib/real-analysis/darboux';
import { fractionsBetween, q, toNumber } from '@/lib/real-analysis/rational';
import { DemoCallout, INK, Key, Legend, MARGIN, Stage, Stat, axes, box, caption, clamp, count, disc, line, makeFrame, plain } from '../shared/kit';

const LIST: Record<string, { label: string; height: Spikes }> = {
  popcorn: { label: '1/q at p/q, else 0', height: (d) => 1 / d },
  few: { label: '1 at p/q with q up to 6, else 0', height: (d) => (d <= 6 ? 1 : 0) },
  dirichlet: { label: '1 at every fraction, else 0', height: () => 1 },
};
type Id = keyof typeof LIST;
/** Where the reader wants the highest value; a fine grid, so that it survives a change of pieces. */
const GRID = 240;
const all = (up: boolean) => new Array<boolean>(GRID).fill(up);

/** The reader picks the tags of a Riemann sum by painting. For some functions it makes no difference in the end. */
export function IntegrabilityConditions() {
  const [id, setId] = useState<Id>('popcorn');
  const [cut, setCut] = useState(1.5);
  const [up, setUp] = useState(() => all(true));
  const [eps, setEps] = useState(0.15);
  const last = useRef<number | null>(null);
  const pieces = Math.round(10 ** cut);
  const { height } = LIST[id];
  const top = useMemo(() => tallestIn(pieces, height), [pieces, height]);
  const kernels = useMemo(() => fractionsBetween(q(0), q(1), BigInt(90), 6000).list.map((f) => ({ x: toNumber(f), h: height(Number(f.d)) })).filter((k) => k.h > 0), [height]);
  const wants = (i: number) => up[Math.min(GRID - 1, Math.floor(((i + 0.5) / pieces) * GRID))];
  let [sum, most, tall] = [0, 0, 0];
  for (let i = 0; i < pieces; i++) {
    most += top[i].h / pieces;
    if (wants(i)) sum += top[i].h / pieces;
    if (top[i].h > eps) tall++;
  }
  const lost = id === 'dirichlet';
  const show = (v: number) => plain(Number(v.toPrecision(3)));
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.56, 320, 440)}
        label={`A sum over ${pieces} pieces for the function that is ${LIST[id].label}`}
        frame={(w, h) => makeFrame(w, h, [0, 1], [0, 1.08], { ...MARGIN, left: 44, top: 26 })}
        deps={[top, up, eps, kernels]}
        handles={lost ? [] : [{ id: 'eps', label: 'ε, the height of the low boxes', axis: 'y', x: 1, y: eps, colour: INK.epsilon, step: 0.01, text: `ε = ${show(eps)}`, set: (_, y) => setEps(clamp(y, 0.01, 0.9)) }]}
        scrub={(x, y, phase) => {
          if (phase === 'end' || phase === 'cancel') return void (last.current = null);
          const i = clamp(Math.floor(x * GRID), 0, GRID - 1);
          const from = phase === 'start' ? i : (last.current ?? i);
          last.current = i;
          // one tap paints at least a whole piece
          const wide = Math.ceil(GRID / pieces / 2);
          const [a, b] = [Math.min(i, from) - (phase === 'start' ? wide : 0), Math.max(i, from) + (phase === 'start' ? wide : 0)];
          setUp((old) => old.map((was, k) => (k < a || k > b ? was : y > 0.5)));
        }}
        draw={(ctx, f) => {
          axes(ctx, f, [0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1]);
          const ground = f.y(0);
          const wide = f.width / pieces;
          for (let i = 0; i < pieces; i++) {
            const x = f.left + i * wide;
            const h = top[i].h;
            const high = !lost && h > eps;
            if (h > 0) box(ctx, x, f.y(h), wide, ground - f.y(h), high ? 'rgba(251, 191, 36, 0.10)' : 'rgba(167, 139, 250, 0.10)', wide > 5 ? (high ? 'rgba(251, 191, 36, 0.45)' : 'rgba(167, 139, 250, 0.35)') : undefined);
            if (wants(i) && h > 0) box(ctx, x + (wide > 5 ? 1 : 0), f.y(h), Math.max(1, wide - (wide > 5 ? 2 : 0)), ground - f.y(h), lost ? 'rgba(251, 113, 133, 0.45)' : high ? 'rgba(251, 191, 36, 0.45)' : 'rgba(167, 139, 250, 0.50)');
          }
          for (const k of kernels) {
            if (!lost) line(ctx, f.x(k.x), ground, f.x(k.x), f.y(k.h), 'rgba(52, 211, 153, 0.25)', 1);
            disc(ctx, f.x(k.x), f.y(k.h), k.h > 0.1 && !lost ? 3.5 : k.h > 0.03 ? 2 : 1.2, INK.curve);
          }
          // the irrational numbers all lie on the ground
          line(ctx, f.left, ground, f.left + f.width, ground, INK.curve, 2.6);
          if (wide > 9) for (let i = 0; i < pieces; i++) {
            const [x, y] = wants(i) ? [top[i].x, top[i].h] : [(i + 0.5) / pieces, 0];
            disc(ctx, f.x(x), f.y(y), 4, INK.background);
            disc(ctx, f.x(x), f.y(y), 3, INK.exact);
          }
          if (!lost) line(ctx, f.left, f.y(eps), f.left + f.width, f.y(eps), INK.epsilon, 1.6, [6, 4]);
          caption(ctx, f.w < 500 ? 'paint high or low' : 'paint in the upper half for high tags, in the lower half for tags on the ground', 8, 11);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve} dot>the function</Key>
          <Key colour={INK.exact} dot>tags: where each piece reads its height</Key>
          {lost ? <Key colour={INK.fail}>your sum</Key> : (
            <>
              <Key colour={INK.epsilon}>boxes no higher than ε</Key>
              <Key colour={INK.point}>boxes higher than ε</Key>
            </>
          )}
        </Legend>
        <OptionGroup aria-label="Function" options={(Object.keys(LIST) as Id[]).map((v) => ({ value: v, label: LIST[v].label }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Pieces" displayValue={count(pieces)} value={cut} min={0} max={3.3} step={0.01} onValueChange={setCut} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setUp(all(true))}>All tags high</ActionButton>
          <ActionButton onClick={() => setUp(all(false))}>All tags on the ground</ActionButton>
          <ActionButton onClick={() => setUp(Array.from({ length: GRID }, () => Math.random() < 0.5))}>Toss coins</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat value={show(sum)} label="your sum" />
          <Stat value={show(most)} label="largest sum that any tags can give" tone={lost ? 'rose' : 'purple'} />
          {lost ? <Stat value="0" label="smallest sum" /> : <Stat value={`${count(tall)} of ${count(pieces)}`} label="pieces with a box higher than ε" tone="amber" />}
        </div>
        <DemoCallout>
          {lost
            ? 'Every piece, however short, holds fractions, where the value is 1, and irrational numbers, where it is 0. So the tags alone decide, and your sum can be anything from 0 to 1. More pieces do not help. Riemann’s integral does not exist.'
            : `Only finitely many kernels are taller than ε, so with enough pieces nearly all boxes are low. Here the high ones are ${show(tall / pieces)} wide together. So whatever tags you choose, the sum is at most ${show(tall / pieces)} + ε = ${show(tall / pieces + eps)}. Lower ε, cut finer, and nothing is left: the integral is 0.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
