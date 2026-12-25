'use client';

import React, { useMemo, useRef, useState } from 'react';
import { group } from '@/lib/group-theory/catalogue';
import { blockOf, leftCosets, times } from '@/lib/group-theory/finite';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, alpha, ease, label, shade, several, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { drawBall } from '../shared/perspective';
import { subgroupChoices } from '../Tables/TableColoring';

const GROUPS = ['S_3', 'D_4', 'Q_8', 'D_6', 'A_4', 'S_4'];

/** Multiply every member of one coset by every member of another, and see where the products come down. */
export function NormalVsNonNormal() {
  const [name, setName] = useState('S_4');
  const G = group(name);
  const choices = useMemo(() => subgroupChoices(G), [G]);
  const [k, setK] = useState(() => subgroupChoices(group('S_4')).findIndex((c) => c.name === 'S_3'));
  const { H, normal, name: kind } = choices[Math.min(k, choices.length - 1)];
  const cosets = useMemo(() => leftCosets(G, H), [G, H]);
  const block = useMemo(() => blockOf(G.n, cosets), [G, cosets]);
  const m = cosets.length;
  const [pick, setPick] = useState<[number, number]>([1, 2]);
  const [A, B] = [Math.min(pick[0], m - 1), Math.min(pick[1], m - 1)];
  const [next, setNext] = useState<0 | 1>(0);
  const products = useMemo(() => cosets[A].flatMap((a) => cosets[B].map((b) => ({ a, b, c: times(G, a, b) }))), [G, cosets, A, B]);
  const landed = cosets.map((_, i) => products.filter((p) => block[p.c] === i).length);
  const hit = landed.filter((x) => x).length;
  const clock = useRef(1);
  const still = useStill();
  const throwAll = () => (clock.current = still ? 1 : 0);
  const spots = useRef<{ x: number; y: number; r: number }[]>([]);
  const choose = (i: number) => {
    setPick(next === 0 ? [i, B] : [A, i]);
    setNext(next === 0 ? 1 : 0);
    throwAll();
  };

  return (
    <DemoFrame>
      <Space
        still
        height={450}
        label={`${m} cosets in a ring. The ${products.length} products of coset ${A + 1} and coset ${B + 1} land in ${several(hit, 'coset')}: ${landed.map((x, i) => (x ? `${x} in coset ${i + 1}` : '')).filter(Boolean).join(', ')}.`}
        frame={(dt) => {
          if (clock.current >= 1) return false;
          clock.current = Math.min(1, clock.current + dt / 2.4);
          return true;
        }}
        draw={(ctx, { width: w, height: h }) => {
          const R = Math.min(w, h) / 2 - 6;
          const r = Math.min(R * 0.42, (Math.PI * R * 0.7) / m, 62);
          const ring = R - r - 10;
          const at = cosets.map((_, i) => {
            const a = -Math.PI / 2 + (2 * Math.PI * i) / m;
            return { x: w / 2 + ring * Math.cos(a) * Math.min(1.35, (w - 2 * r - 20) / (2 * ring)), y: h / 2 + ring * Math.sin(a), r };
          });
          spots.current = at;
          const seats = new Map<number, { x: number; y: number }>();
          cosets.forEach((c, i) => {
            const colour = shade(i, Math.max(m, 2));
            ctx.beginPath();
            ctx.arc(at[i].x, at[i].y, r, 0, 2 * Math.PI);
            ctx.fillStyle = alpha(colour, 0.14);
            ctx.fill();
            ctx.lineWidth = i === A || i === B ? 3 : 1.2;
            ctx.strokeStyle = i === A ? INK.a : i === B ? INK.b : alpha(colour, 0.6);
            ctx.stroke();
            if (A === B && i === A) {
              ctx.strokeStyle = INK.b;
              ctx.beginPath();
              ctx.arc(at[i].x, at[i].y, r + 4, 0, 2 * Math.PI);
              ctx.stroke();
            }
            c.forEach((e, j) => {
              const a = -Math.PI / 2 + (2 * Math.PI * j) / c.length;
              const s = { x: at[i].x + r * 0.64 * Math.cos(a) * (c.length > 1 ? 1 : 0), y: at[i].y + r * 0.64 * Math.sin(a) * (c.length > 1 ? 1 : 0) };
              seats.set(e, s);
              drawBall(ctx, s.x, s.y, Math.min(9, r * 0.17), e === 0 ? INK.home : colour, 0.9);
            });
          });
          // Each product sets off from its a, passes its b, and comes down on ab.
          const t = clock.current;
          products.forEach((p, i) => {
            const own = Math.max(0, Math.min(1, t * 1.9 - (0.9 * i) / products.length));
            if (own <= 0) return;
            const [a, b, c] = [seats.get(p.a)!, seats.get(p.b)!, seats.get(p.c)!];
            const s = own < 0.5 ? ease(own * 2) : ease(own * 2 - 1);
            const [from, to] = own < 0.5 ? [a, b] : [b, c];
            const [x, y] = [from.x + (to.x - from.x) * s, from.y + (to.y - from.y) * s - 26 * Math.sin(Math.PI * s)];
            if (own < 1) {
              ctx.fillStyle = INK.result;
              ctx.beginPath();
              ctx.arc(x, y, 3.6, 0, 2 * Math.PI);
              ctx.fill();
            } else {
              ctx.strokeStyle = INK.result;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(c.x, c.y, Math.min(9, r * 0.17) + 3, 0, 2 * Math.PI);
              ctx.stroke();
            }
          });
          cosets.forEach((_, i) => {
            if (landed[i] && t >= 1) label(ctx, String(landed[i]), at[i].x, at[i].y, INK.result, 'center', `800 ${Math.max(14, r * 0.46).toFixed(0)}px ui-sans-serif, system-ui, sans-serif`);
            const tag = i === A && i === B ? 'A and B' : i === A ? 'A' : i === B ? 'B' : '';
            if (tag) label(ctx, tag, at[i].x, at[i].y - r - 9 < 12 ? at[i].y + r + 11 : at[i].y - r - 9, i === A ? INK.a : INK.b, 'center', '700 13px ui-sans-serif, system-ui, sans-serif');
          });
        }}
        onTap={(x, y) => {
          const i = spots.current.findIndex((s) => Math.hypot(s.x - x, s.y - y) < s.r + 4);
          if (i >= 0) choose(i);
        }}
        onKey={(key) => {
          if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
          setPick([A, (B + (key === 'ArrowRight' ? 1 : m - 1)) % m]);
          throwAll();
          return true;
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Group" options={GROUPS.map((x) => ({ value: x, label: <MathText>{x}</MathText> }))} value={name} onValueChange={(v) => {
          setName(v);
          setK(0);
          setPick([1, 2]);
          throwAll();
        }} />
        <OptionGroup aria-label="Subgroup" options={choices.map((q, i) => ({ value: i, label: <><MathText>{q.name}</MathText>{choices.filter((d) => d.name === q.name).length > 1 && <span className="ml-1 text-xs opacity-80">{q.normal ? 'normal' : 'not normal'}</span>}</> }))} value={Math.min(k, choices.length - 1)} onValueChange={(v) => {
          setK(v);
          throwAll();
        }} />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={throwAll}>Multiply again</ActionButton>
          <span className="text-sm text-muted-foreground">Tap a coset to make it {next === 0 ? 'A' : 'B'}.</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={products.length} label="products of a member of A and a member of B" />
          <DemoStat value={several(hit, 'coset')} label="hit by them" alarming={hit > 1} />
        </div>
        <DemoCallout>
          {hit === 1 ? (
            normal ? <>All {products.length} products land in one coset. That happens for every pair here, because <MathText>{kind}</MathText> is normal, so A · B is a single coset and cosets can be multiplied.</> : <>For this pair all the products land together. For other pairs of this subgroup they do not. Tap another coset.</>
          ) : (
            <>The products are spread over {hit} cosets, so there is no single coset to call A · B. The subgroup <MathText>{kind}</MathText> is not normal here.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
