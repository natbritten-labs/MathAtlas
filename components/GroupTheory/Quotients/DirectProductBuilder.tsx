'use client';

import React, { useMemo, useRef, useState } from 'react';
import { describe, semidirect } from '@/lib/group-theory/catalogue';
import { centre, isAbelian, orders, times } from '@/lib/group-theory/finite';
import { gcd } from '@/lib/group-theory/perm';
import { combine, turn, type Mat3 } from '@/lib/group-theory/solids';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, shade } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';
import { project } from '../shared/perspective';

/** The twists k for which going round n rings brings the steps back to where they were: kⁿ = 1 modulo m. */
export function twists(m: number, n: number): number[] {
  return Array.from({ length: m }, (_, k) => k).filter((k) => {
    let p = 1 % m;
    for (let i = 0; i < n; i++) p = (p * k) % m;
    return p === 1 % m && (k > 0 || m === 1);
  });
}

/** The group whose a-arrows step by kʲ on ring j. In the library's convention b⁻¹ab = aᵏ, which would give k⁻ʲ, so it is asked for the inverse twist. */
export const twisted = (m: number, n: number, k: number) => semidirect(m, n, m === 1 ? 0 : Array.from({ length: m }, (_, v) => v).find((v) => (v * k) % m === 1 % m)!);

/** Two cyclic groups multiplied, drawn on a torus. A twist changes how far one of them steps on each ring. */
export function DirectProductBuilder() {
  const [m, setM] = useState(7);
  const [n, setN] = useState(3);
  const [k, setK] = useState(2);
  const options = twists(m, n);
  const twist = options.includes(k) ? k : 1;
  const G = useMemo(() => twisted(m, n, twist), [m, n, twist]);
  const name = useMemo(() => describe(G), [G]);
  const start = useMemo(() => {
    const out = new Float64Array(3 * G.n);
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) {
      const [a, b] = [(2 * Math.PI * i) / m, (2 * Math.PI * j) / n];
      // n rings of m dots, standing round a circle.
      const r = 1 + 0.52 * Math.cos(a);
      out.set([r * Math.cos(b), 0.52 * Math.sin(a), r * Math.sin(b)], 3 * (j * m + i));
    }
    return out;
  }, [G, m, n]);
  const turnRef = useRef<Mat3>(combine(turn([0, 1, 0], -0.4), turn([1, 0, 0], 0.85)));
  const gens = useMemo(() => [1, m], [m]);
  const links = useMemo(() => arrowsOf(G, gens), [G, gens]);
  const abelian = isAbelian(G);
  const top = Math.max(...orders(G));

  return (
    <DemoFrame>
      <GraphView
        id={`${m},${n},${twist}`}
        n={G.n}
        links={links}
        start={start}
        fixed
        twoWay={gens.map((g) => times(G, g, g) === 0)}
        height={440}
        label={`${n} rings of ${m} dots on a torus. Along ring j the blue arrows step by ${twist} to the power j.`}
        colour={(i) => (i === 0 ? INK.home : shade(Math.floor(i / m), Math.max(n, 2)))}
        turnRef={turnRef}
        over={(ctx, _, view) => {
          // The torus the rings lie on, faintly.
          const reach = Math.max(1, ...Array.from({ length: G.n }, (_v, i) => Math.hypot(start[3 * i], start[3 * i + 1], start[3 * i + 2])));
          const at = (a: number, b: number) => {
            const r = 1 + 0.52 * Math.cos(a);
            return project(view, [(r * Math.cos(b)) / reach, (0.52 * Math.sin(a)) / reach, (r * Math.sin(b)) / reach]);
          };
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
          ctx.lineWidth = 1;
          const curve = (f: (t: number) => { x: number; y: number }) => {
            ctx.beginPath();
            for (let i = 0; i <= 48; i++) {
              const p = f((i / 24) * Math.PI);
              if (i) ctx.lineTo(p.x, p.y);
              else ctx.moveTo(p.x, p.y);
            }
            ctx.stroke();
          };
          for (let i = 0; i < 12; i++) curve((t) => at((i / 6) * Math.PI, t));
          for (let i = 0; i < 24; i++) curve((t) => at(t, (i / 12) * Math.PI));
        }}
        text={(i) => (G.n <= 16 ? G.names[i] : i === 0 ? 'e' : i === 1 ? 'a' : i === m ? 'b' : null)}
      />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Dots on each ring, m" value={m} min={2} max={12} onValueChange={setM} />
          <LabeledSlider label="Rings, n" value={n} min={2} max={5} onValueChange={setN} />
        </div>
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Twist, <em>k</em>: on each ring the blue arrows step <em>k</em> times as far as on the ring before</p>
          <OptionGroup aria-label="Twist" options={options.map((v) => ({ value: v, label: v === 1 ? '1, no twist' : String(v) }))} value={twist} onValueChange={setK} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={<MathText>{name}</MathText>} label={`${G.n} elements`} />
          <DemoStat value={top} label="highest order of an element" />
          <DemoStat value={centre(G).length} label="elements that commute with all" />
        </div>
        <DemoCallout>
          {twist === 1 ? (
            <>
              Every ring steps the same way, so <em>ab</em> = <em>ba</em> and this is the <strong>direct product</strong> of Z<sub>{m}</sub> and Z<sub>{n}</sub>. {gcd(m, n) === 1 ? <>Since {m} and {n} share no factor, <em>ab</em> has order {m * n} and the group is cyclic.</> : <>No element has order {m * n}, because {m} and {n} have a common factor.</>}
              {options.length > 1 && ' Try a twist.'}
            </>
          ) : (
            <>
              Walk along <em>b</em> and the blue arrows change stride from ring to ring: 1{Array.from({ length: n - 1 }, (_, j) => Array.from({ length: j + 1 }).reduce<number>((p) => (p * twist) % m, 1)).map((v) => `, ${v}`).join('')}. {abelian ? null : <>So <em>ab</em> and <em>ba</em> differ.</>} This is a <strong>semidirect product</strong>.
            </>
          )}
          {options.length === 1 && <> No twist is possible here except none: no other stride comes back to 1 after {n} rings.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
