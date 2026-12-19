'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { structureConstants } from '@/lib/yang-mills/su3';
import { Stage } from '../shared/Chart';
import { C } from '../shared/palette';

type Group = 'U(1)' | 'SU(2)' | 'SU(3)';
const SIZE: Record<Group, number> = { 'U(1)': 1, 'SU(2)': 3, 'SU(3)': 8 };
const MEANING: Record<number, string> = { 0: 'red and green', 1: 'red and green', 2: 'the red-green balance', 3: 'red and blue', 4: 'red and blue', 5: 'green and blue', 6: 'green and blue', 7: 'the balance of blue against the rest' };

/** Structure constants as a picture: which gluons couple to which. */
export function WhoInteracts() {
  const [group, setGroup] = useState<Group>('SU(3)');
  const [pick, setPick] = useState(2);
  const f = useMemo(structureConstants, []);
  const n = SIZE[group];
  const a = Math.min(pick, n - 1);
  const pairs: { b: number; c: number; f: number }[] = [];
  for (let b = 0; b < n; b++) for (let c = b + 1; c < n; c++) if (f[a][b][c] !== 0) pairs.push({ b, c, f: f[a][b][c] });
  let triples = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) if (f[i][j][k] !== 0) triples++;
  const charge = 2 * pairs.reduce((s, p) => s + p.f * p.f, 0);

  return (
    <DemoFrame>
      <Stage height={320} label={`The ${n} gauge fields of ${group} on a circle; lines join the pairs that interact with the chosen one`}>
        {(w, h) => {
          const R = Math.min(w, h) / 2 - 40;
          const at = (i: number) => {
            const t = (2 * Math.PI * i) / n - Math.PI / 2;
            return n === 1 ? ([w / 2, h / 2] as const) : ([w / 2 + R * Math.cos(t), h / 2 + R * Math.sin(t)] as const);
          };
          const [ax, ay] = at(a);
          return (
            <>
              {pairs.map((p) => {
                const [x1, y1] = at(p.b);
                const [x2, y2] = at(p.c);
                return <path key={`${p.b}-${p.c}`} d={`M${ax},${ay}L${x1},${y1}L${x2},${y2}Z`} fill={C.gauge} fillOpacity={0.1 * Math.abs(p.f)} stroke={C.gauge} strokeWidth={1 + 2.4 * Math.abs(p.f)} strokeOpacity={0.75} strokeLinejoin="round" />;
              })}
              {Array.from({ length: n }, (_, i) => {
                const [x, y] = at(i);
                const on = pairs.some((p) => p.b === i || p.c === i);
                const choose = () => setPick(i);
                return (
                  <g key={i} role="button" tabIndex={0} aria-label={`Field ${i + 1}`} onClick={choose} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } }} style={{ cursor: 'pointer' }}>
                    <circle cx={x} cy={y} r={19} fill={i === a ? C.data : on ? C.gauge : '#1e293b'} stroke={C.text} />
                    <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={600} fill={i === a || on ? '#0a0a1a' : C.text}>{i + 1}</text>
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="Group" options={(Object.keys(SIZE) as Group[]).map((g) => ({ value: g, label: g }))} value={group} onValueChange={setGroup} />
        {n > 1 && <OptionGroup aria-label="Gauge field" options={Array.from({ length: n }, (_, i) => ({ value: i, label: `${i + 1}` }))} value={a} onValueChange={setPick} />}
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={pairs.length} label="pairs that join this one" />
          <DemoStat value={triples} label="interacting triples in all" tone="blue" />
          <DemoStat value={charge.toFixed(2)} label="Σ f² over partners: the charge of a gluon" tone="emerald" />
        </div>
        <DemoCallout>
          {n === 1 ? (
            <><strong>One field, and nothing to join.</strong> A photon cannot interact with another photon directly, because U(1) has no structure constants.</>
          ) : group === 'SU(2)' ? (
            <><strong>A single triangle.</strong> The three fields rotate into one another like the three axes of space, with f₁₂₃ = 1. The sum of squares is 2 for each of them.</>
          ) : (
            <><strong>Gluon {a + 1} mixes {MEANING[a]}.</strong> It joins {pairs.map((p) => `${p.b + 1}–${p.c + 1} (${Math.abs(p.f) === 1 ? '1' : Math.abs(p.f) < 0.6 ? '½' : '√3/2'})`).join(', ')}. The strengths differ, but the sum of squares is 3 for every gluon, because the group treats all directions alike.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
