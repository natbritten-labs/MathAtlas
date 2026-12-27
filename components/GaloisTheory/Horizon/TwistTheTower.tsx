'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Scene3, type Shape3 } from '@/components/ConvexityAndPolytopes/shared/Scene3';
import { Callout, INK, Key, LabeledSlider, Legend, Row, Rows, useSimLoop } from '../shared/kit';

const DEPTH: Record<string, number> = { '2': 5, '3': 3, '5': 2 };
const FIRST: Record<string, number[]> = { '2': [1, 1, 0, 1, 0], '3': [2, 1, 0], '5': [2, 1] };
type V = [number, number, number];
/** A colour for each place in the circle, by its angle. */
const hue = (t: number) => { const f = (n: number) => { const k = (n + t * 12) % 12; return Math.round(255 * (0.62 - 0.36 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return `#${[f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('')}`; };
export const digitsValue = (p: number, d: readonly number[], k: number) => d.slice(0, k).reduce((s, v, i) => s + v * p ** i, 0);
/** How often a unit modulo m has to be repeated before nothing moves. */
export const orderMod = (u: number, m: number) => { let [x, k] = [u % m, 1]; while (x !== 1 % m) { x = (x * u) % m; k++; } return k; };
export function TwistTheTower() {
  const [id, setId] = useState('3');
  const p = Number(id);
  const depth = DEPTH[id];
  const [d, setD] = useState(FIRST['3']);
  const [t, setT] = useState(1);
  const [play, setPlay] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const live = useRef(1);
  useSimLoop((dt) => { live.current = Math.min(1, live.current + dt / 1.8); setT(live.current); if (live.current >= 1) setPlay(false); }, play, box);
  const set = (digits: number[]) => {
    setD(digits);
    const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    live.current = still ? 1 : 0;
    setT(live.current);
    setPlay(!still);
  };
  const shape = useMemo((): Shape3 => {
    const ease = t * t * (3 - 2 * t);
    const out: Required<Pick<Shape3, 'rods' | 'balls' | 'labels'>> = { rods: [], balls: [], labels: [] };
    const height = (k: number) => -1 + (2 * k) / depth;
    const radius = (k: number) => 0.45 + (0.62 * k) / depth;
    // Where the point with number j on floor k is drawn while everything moves from j to uj.
    const place = (k: number, j: number): V => {
      const m = p ** k;
      const u = digitsValue(p, d, k);
      const [a, b] = [j / m, ((u * j) % m) / m];
      let turn = b - a;
      if (turn > 0.5) turn -= 1;
      if (turn < -0.5) turn += 1;
      const s = 2 * Math.PI * (a + turn * ease);
      return [radius(k) * Math.cos(s), radius(k) * Math.sin(s), height(k)];
    };
    for (let k = 0; k <= depth; k++) {
      const m = p ** k;
      if (k) for (let i = 0; i < 48; i++) { const q = (x: number): V => [radius(k) * Math.cos((2 * Math.PI * x) / 48), radius(k) * Math.sin((2 * Math.PI * x) / 48), height(k)]; out.rods.push({ from: q(i), to: q(i + 1), colour: '#475569', r: 0.006 }); }
      for (let j = 0; j < m; j++) {
        const colour = k === 0 ? '#f8fafc' : hue(j / m);
        const at: V = k === 0 ? [0, 0, height(0)] : place(k, j);
        out.balls.push({ at, colour, r: m > 20 ? 0.042 : 0.058 });
        if (k) out.rods.push({ from: at, to: k === 1 ? [0, 0, height(0)] : place(k - 1, j % (m / p)), colour, r: 0.011 });
      }
      out.labels.push({ at: [-radius(k) - 0.18, 0, height(k)], text: String(m) });
    }
    return out;
  }, [p, d, t, depth]);
  const top = p ** depth;
  const u = digitsValue(p, d, depth);
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3 shape={shape} reach={1.55} height={(w) => Math.min(500, w)} label={`Roots of one of orders ${Array.from({ length: depth + 1 }, (_, k) => p ** k).join(', ')} on ${depth + 1} floors, each joined to its ${p}th power below`} start={[[1, 0, 0], [0, 0.36, 0.93], [0, -0.93, 0.36]]} />
      </div>
      <Legend>
        <Key dot colour={hue(0.1)}>a root of 1, in the colour of the place where it began</Key>
        <Key colour={hue(0.6)}>thread: from z down to z<sup>{p}</sup></Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Prime" value={id} onValueChange={(v) => { setId(v); set(FIRST[v]); }} options={[{ value: '2', label: 'p = 2' }, { value: '3', label: 'p = 3' }, { value: '5', label: 'p = 5' }]} />
        {d.map((v, i) => <LabeledSlider key={`${id}.${i}`} label={`Digit ${i + 1}, for the floor with ${p ** (i + 1)}`} value={v} min={i ? 0 : 1} max={i || p > 2 ? p - 1 : 2} onValueChange={(q) => set(d.map((o, j) => (j === i ? Math.min(q, p - 1) : o)))} />)}
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => set([...d])}>Do the twist again from the start</ActionButton>
          <ActionButton onClick={() => set(d.map((_, i) => (i ? 0 : 1)))}>No twist</ActionButton>
          <ActionButton onClick={() => set(d.map(() => p - 1))}>Mirror image</ActionButton>
        </div>
        <Callout><strong>Every z goes to z<sup>{u}</sup>, on all floors at once, and no thread breaks.</strong> A digit moves its own floor and those above it, and never one below.</Callout>
        <Rows>
          {Array.from({ length: depth }, (_, i) => { const m = p ** (i + 1); const v = digitsValue(p, d, i + 1); return <Row key={m} name={`Floor with ${m}`}>z goes to z<sup>{v}</sup>. After {orderMod(v, m)} time{orderMod(v, m) > 1 ? 's' : ''} all are home</Row>; })}
          <Row name="How many twists">{(top / p) * (p - 1)} on these floors. Every new floor makes it {p} times as many</Row>
        </Rows>
        <DemoNote>The real tower never ends. A symmetry of all its floors is an endless row of digits, that is, a {p}-adic number whose first digit is not 0. {p === 2 ? 'For p = 2 the first digit has to be 1. ' : ''}Turn the picture by dragging it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
