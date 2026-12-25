'use client';

import React, { useMemo, useRef, useState } from 'react';
import { describe, group, semidirect, specialLinear } from '@/lib/group-theory/catalogue';
import { asGroup, times, type FiniteGroup } from '@/lib/group-theory/finite';
import { primePart, subsetOrbits } from '@/lib/group-theory/sylow';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, alpha, count, label, listed, several, useStill } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';
import { Space } from '../shared/Space';
import { drawGround, ring } from '../shared/perspective';
import { tiles } from '../Actions/NecklaceCounter';

interface Case {
  name: string;
  make: () => FiniteGroup;
  primes: number[];
}
export const CASES: Case[] = [
  { name: 'A_4', make: () => group('A_4'), primes: [2, 3] },
  { name: 'D_6', make: () => group('D_6'), primes: [2, 3] },
  { name: 'Z_12', make: () => group('Z_12'), primes: [2, 3] },
  { name: 'F_20', make: () => semidirect(5, 4, 2), primes: [2, 5] },
  { name: 'Z_7 ⋊ Z_3', make: () => semidirect(7, 3, 2), primes: [3] },
  { name: 'S_4', make: () => group('S_4'), primes: [3] },
  { name: 'SL(2, 3)', make: () => specialLinear(3), primes: [3] },
];
const made = new Map<string, FiniteGroup>();
const groupOf = (c: Case) => {
  let G = made.get(c.name);
  if (!G) made.set(c.name, (G = c.make()));
  return G;
};
const members = (mask: number, n: number) => Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i));

/** Wielandt's proof, with every subset on the table. */
export function SylowSubgroupFinder() {
  const [name, setName] = useState('A_4');
  const [prime, setPrime] = useState(2);
  const here = CASES.find((c) => c.name === name)!;
  const p = here.primes.includes(prime) ? prime : here.primes[0];
  const G = groupOf(here);
  const q = primePart(G.n, p);
  const { subsets, orbits, stabilisers } = useMemo(() => subsetOrbits(G, q)!, [G, q]);
  // Small orbits first, so that the ones that matter are easy to find.
  const order = useMemo(() => orbits.map((_, i) => i).sort((a, b) => Number(orbits[a].length % p === 0) - Number(orbits[b].length % p === 0) || orbits[a].length - orbits[b].length), [orbits, p]);
  const [pick, setPick] = useState<number | null>(null);
  const chosen = order[Math.min(pick ?? order.findIndex((i) => orbits[i].length % p === 0), order.length - 1)] ?? 0;
  const orbit = orbits[chosen];
  const fix = stabilisers[chosen];
  const good = orbit.length % p !== 0;
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const clock = useRef(0);
  const still = useStill();
  const set = new Set(members(subsets[orbit[at % orbit.length]], G.n));
  const [showing, setShowing] = useState<'set' | 'fix'>('set');
  const lit = showing === 'set' ? set : new Set(fix);
  const sizes = useMemo(() => {
    const m = new Map<number, number>();
    orbits.forEach((o) => m.set(o.length, (m.get(o.length) ?? 0) + 1));
    return [...m].sort((a, b) => a[0] - b[0]);
  }, [orbits]);
  const goodOnes = orbits.filter((o) => o.length % p !== 0).length;
  const biggest = Math.max(...orbits.map((o) => o.length));
  const links = useMemo(() => arrowsOf(G, G.gens), [G]);
  const fresh = () => {
    setPick(null);
    setAt(0);
    setShowing('set');
  };

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        <Space
          still
          height={380}
          label={`The ${count(subsets.length)} sets of ${q} elements, gathered into ${orbits.length} orbits. ${goodOnes} of them have a size that ${p} does not divide.`}
          draw={(ctx, view) => {
            drawGround(ctx, view);
            const { columns, size } = tiles(order.length, view.width - 16, view.height - 16);
            const rows = Math.ceil(order.length / columns);
            const [x0, y0] = [(view.width - columns * size) / 2, (view.height - rows * size) / 2];
            order.forEach((i, k) => {
              const n = orbits[i].length;
              const [x, y] = [x0 + ((k % columns) + 0.5) * size, y0 + (Math.floor(k / columns) + 0.5) * size];
              const r = size * 0.45 * Math.sqrt(n / biggest);
              const ok = n % p !== 0;
              ctx.fillStyle = ok ? INK.chosen : alpha(INK.idle, 0.55);
              ctx.beginPath();
              ctx.arc(x, y, Math.max(1.2, r), 0, 2 * Math.PI);
              ctx.fill();
              if (size > 26) label(ctx, String(n), x, y, INK.home, 'center', `600 ${Math.min(16, size * 0.3).toFixed(0)}px ui-sans-serif, system-ui, sans-serif`);
              if (i === chosen) ring(ctx, x, y, r + 3, INK.home, 2.5);
            });
          }}
          onTap={(x, y, view) => {
            const { columns, size } = tiles(order.length, view.width - 16, view.height - 16);
            const rows = Math.ceil(order.length / columns);
            const [c, r] = [Math.floor((x - (view.width - columns * size) / 2) / size), Math.floor((y - (view.height - rows * size) / 2) / size)];
            if (c < 0 || c >= columns || r < 0 || r * columns + c >= order.length) return;
            setPick(r * columns + c);
            setAt(0);
            setShowing('set');
          }}
          onKey={(k) => {
            if (k !== 'ArrowLeft' && k !== 'ArrowRight') return false;
            const now = order.indexOf(chosen);
            setPick((now + (k === 'ArrowRight' ? 1 : order.length - 1)) % order.length);
            setAt(0);
            return true;
          }}
        />
        <GraphView
          id={name}
          n={G.n}
          links={links}
          twoWay={G.gens.map((g) => times(G, g, g) === 0)}
          height={380}
          frame={(dt) => {
            if (!playing || still || showing !== 'set' || orbit.length < 2) return false;
            clock.current += dt;
            if (clock.current > 0.9) {
              clock.current = 0;
              setAt((v) => (v + 1) % orbit.length);
            }
            return false;
          }}
          label={showing === 'set' ? `A set of ${q} elements, lit in the diagram: one of the ${orbit.length} in its orbit.` : `The ${fix.length} elements that leave the set unchanged.`}
          colour={(i) => (lit.has(i) ? (showing === 'fix' ? INK.chosen : INK.b) : '#475569')}
          size={(i) => (lit.has(i) ? 1.35 : 0.7)}
          look={() => ({ opacity: 0.4 })}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Group" options={CASES.map((c) => ({ value: c.name, label: <MathText>{c.name}</MathText> }))} value={name} onValueChange={(v) => {
            setName(v);
            fresh();
          }} />
          <OptionGroup aria-label="Prime" options={here.primes.map((v) => ({ value: v, label: `p = ${v}` }))} value={p} onValueChange={(v) => {
            setPrime(v);
            fresh();
          }} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => {
            // Go round the orbits that p does not divide.
            const now = order.indexOf(chosen);
            setPick(good ? (now + 1) % goodOnes : 0);
            setAt(0);
            setShowing('fix');
          }}>{good ? 'Next orbit of this kind' : `An orbit ${p} does not divide`}</ActionButton>
          <OptionGroup aria-label="Lit in the diagram" options={[{ value: 'set' as const, label: 'The moving set' }, { value: 'fix' as const, label: 'What keeps it still' }]} value={showing} onValueChange={setShowing} />
          {showing === 'set' && <ActionButton onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Move'}</ActionButton>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(subsets.length)} label={`sets of ${q}, not a multiple of ${p}`} />
          <DemoStat value={`${orbit.length} × ${fix.length}`} label={`orbit × stabiliser, always ${G.n}`} />
          <DemoStat value={`${goodOnes} of ${count(orbits.length)}`} label={`orbits that ${p} does not divide`} />
        </div>
        <DemoCallout>
          <span className="block">
            The {count(subsets.length)} sets fall into {listed(sizes.map(([s, c]) => `${several(c, 'orbit')} of ${s}`))}. If {p} divided every orbit it would divide the total, and it does not.
          </span>
          {good ? (
            <>The orbit you chose has {several(orbit.length, 'set')}, not a multiple of {p}. So all of the {p === q ? p : `factor ${q}`} in {G.n} = {orbit.length} × {fix.length} is in the second number: the {fix.length} elements that keep the set still are a <strong>Sylow {p}-subgroup</strong>, here <strong><MathText>{describe(asGroup(G, fix).group)}</MathText></strong>.</>
          ) : (
            <>The orbit you chose has {orbit.length} sets, a multiple of {p}, so it is no use. Look at a green one instead.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
