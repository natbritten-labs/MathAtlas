'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { describe, unitsModulo } from '@/lib/group-theory/catalogue';
import { gcd } from '@/lib/group-theory/perm';
import { BOLD, Callout, disc, fade, INK, Key, label, LabeledSlider, Legend, Pair, Panel, polyline, ring, ROOTS, Row, Rows, SMALL, Stage, useGlide, type P2 } from '../shared/kit';

export function TurnTheStar() {
  const [n, setN] = useState(12);
  const [hist, setHist] = useState<number[]>([5]);
  const units = useMemo(() => Array.from({ length: n }, (_, k) => k).filter((k) => gcd(k, n) === 1), [n]);
  const now = hist.reduce((s, k) => (s * k) % n, 1);
  const last = hist[hist.length - 1] ?? 1;
  const before = hist.slice(0, -1).reduce((s, k) => (s * k) % n, 1);
  const moved = useGlide(hist.length, 4);
  const t = Math.min(1, Math.max(0, moved - (hist.length - 1)));
  const name = useMemo(() => describe(unitsModulo(n)), [n]);
  const order = (k: number) => { let [e, x] = [1, k]; while (x !== 1) { x = (x * k) % n; e++; } return e; };
  const cell = (w: number, h: number) => { const cols = units.length <= 4 ? 2 : units.length <= 9 ? 3 : units.length <= 12 ? 4 : 5; const rows = Math.ceil(units.length / cols); return { cols, cw: w / cols, ch: h / rows }; };
  const press = (k: number) => setHist((l) => (l.length >= 12 ? [...l.slice(-3).reduce<number[]>((s, x) => [((s[0] ?? 1) * x) % n], []), k] : [...l, k]));
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`The corners of the ${n}-gon, moved`}>
          <Stage height={(w) => Math.min(390, w)} label={`Corner j has gone to corner ${now} times j`} draw={(ctx, w, h) => {
            const R = Math.min(w, h) / 2 - 34;
            const c: P2 = [w / 2, h / 2];
            const at = (k: number, r = R): P2 => [c[0] + r * Math.cos((2 * Math.PI * k) / n), c[1] - r * Math.sin((2 * Math.PI * k) / n)];
            ring(ctx, ...c, R, fade('#94a3b8', 0.4), 1.2);
            const place = (j: number): P2 => { const [a, b] = [at((before * j) % n), at((before * last * j) % n)]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
            polyline(ctx, Array.from({ length: n + 1 }, (_, j) => place(j)), INK.two, 2.4);
            for (let j = 0; j < n; j++) { label(ctx, String(j), ...at(j, R + 20), INK.dim, 'center', SMALL); const p = place(j); const prim = gcd(j, n) === 1; disc(ctx, ...p, prim ? 9 : 7, prim ? ROOTS[units.indexOf(j) % 12] : '#94a3b8'); label(ctx, String(j), p[0], p[1] + 0.5, '#0a0a1a', 'center', SMALL); }
          }} />
        </Panel>
        <Panel title={`All ${units.length} members of the group. Tap one to do it next`}>
          <Stage height={(w) => Math.min(390, w)} label={`Small stars for the multipliers ${units.join(', ')}`} pointer={{ start: (x, y, w, h) => { const g = cell(w, h); const i = Math.floor(y / g.ch) * g.cols + Math.floor(x / g.cw); if (units[i]) press(units[i]); return null; }, move: () => {} }} draw={(ctx, w, h) => {
            const g = cell(w, h);
            units.forEach((k, i) => {
              const [x, y] = [(i % g.cols) * g.cw, Math.floor(i / g.cols) * g.ch];
              const R = Math.min(g.cw, g.ch) / 2 - 15;
              const c: P2 = [x + g.cw / 2, y + g.ch / 2 + 6];
              const on = k === now;
              if (on) { ctx.fillStyle = fade(INK.two, 0.18); ctx.fillRect(x + 3, y + 3, g.cw - 6, g.ch - 6); }
              polyline(ctx, Array.from({ length: n + 1 }, (_, j): P2 => [c[0] + R * Math.cos((2 * Math.PI * k * j) / n), c[1] - R * Math.sin((2 * Math.PI * k * j) / n)]), on ? INK.two : fade('#94a3b8', 0.75), on ? 2.2 : 1.2);
              label(ctx, `×${k}`, x + g.cw / 2, y + 9, on ? INK.exact : INK.dim, 'center', on ? BOLD : SMALL);
            });
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.two}>the polygon, with every corner j moved to {now}j</Key>
        <Key dot colour={ROOTS[0]}>coloured: corners whose powers give all the others</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Number of corners" value={n} min={3} max={24} onValueChange={(v) => { setN(v); setHist([Array.from({ length: v }, (_, k) => k).filter((k) => k > 1 && gcd(k, v) === 1)[0] ?? 1]); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => press(last)}>Do ×{last} again</ActionButton>
          <ActionButton onClick={() => setHist([])}>Back to the polygon</ActionButton>
        </div>
        <Callout>
          <strong>{hist.length ? hist.map((k) => `×${k}`).join(', then ') : 'Nothing done yet'}{hist.length > 1 ? `: together ×${now}` : ''}.</strong> {now === 1 ? 'Every corner is at home.' : <>Corner 1 stands at {now}, and corner j at {now} times j, counted round modulo {n}. Do this {order(now)} times and all are home.</>}
        </Callout>
        <Rows>
          <Row name="The group">{units.length} members, {name}. Multiplying two of them modulo {n} gives a third, in either order</Row>
          <Row name="What it moves">ζ to ζ<sup>k</sup>, where ζ is corner 1 as a complex number. A sum such as ζ + ζ<sup>2</sup> = ζ<sup>3</sup>, true or false, stays true or false</Row>
        </Rows>
        <DemoNote>These are all the symmetries of the field ℚ(ζ). Where ζ goes decides everything, and it can only go to another corner that gives them all.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
