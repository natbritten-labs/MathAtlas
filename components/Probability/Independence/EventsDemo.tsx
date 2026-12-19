'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { TWO_COINS, TWO_COIN_EVENTS, independenceReport, relateEvents } from '@/lib/probability/independence';
import { mulberry32 } from '@/lib/probability/random';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * Two views of independence. In the first, set P(A), P(B) and P(A and B) and see whether the
 * events are independent, mutually exclusive or neither (they can be both only if one has
 * probability 0). In the second, two coins give three events that are independent in every pair
 * but not all together; bias the coins and the pairwise independence breaks too.
 */

type View = 'pair' | 'three';

export function EventsDemo() {
  const [view, setView] = useState<View>('pair');
  const [pA, setPA] = useState(0.5);
  const [pB, setPB] = useState(0.4);
  const [pAB, setPAB] = useState(0.2);
  const [p1, setP1] = useState(0.5);
  const [p2, setP2] = useState(0.5);
  const [sim, setSim] = useState<number[]>([0, 0, 0, 0]);
  const rng = useRef(mulberry32(4));

  const rel = relateEvents(pA, pB, pAB, 0.005);
  const weights = [p1 * p2, p1 * (1 - p2), (1 - p1) * p2, (1 - p1) * (1 - p2)];
  const report = independenceReport(weights, TWO_COIN_EVENTS, 1e-9);
  const simTotal = sim.reduce((a, b) => a + b, 0);
  const simShare = (has: (o: number) => boolean) => (simTotal ? sim.reduce((s, c, o) => (has(o) ? s + c : s), 0) / simTotal : NaN);

  const toss = (n: number) => {
    const next = sim.slice();
    for (let i = 0; i < n; i++) {
      const h1 = rng.current() < p1;
      const h2 = rng.current() < p2;
      next[(h1 ? 0 : 2) + (h2 ? 0 : 1)]++;
    }
    setSim(next);
  };

  let callout: string;
  if (view === 'pair') {
    if (!rel.feasible) callout = `Impossible: P(A and B) must lie between ${fix(rel.lowest, 2)} and ${fix(rel.highest, 2)} for these P(A) and P(B).`;
    else if (rel.independent && rel.exclusive) callout = 'Both independent and mutually exclusive. That only happens when one of the events has probability 0.';
    else if (rel.independent) callout = `Independent: P(A and B) = ${fix(pAB, 2)} equals P(A) · P(B) = ${fix(pA * pB, 3)}. Knowing A happened leaves B at ${pct(pB)}.`;
    else if (rel.exclusive)
      callout = `Mutually exclusive: A and B never happen together. That makes them strongly dependent. If A happens, B certainly did not, so P(B | A) = 0, not ${pct(pB)}.`;
    else callout = `Neither. P(A and B) = ${fix(pAB, 2)} but P(A) · P(B) = ${fix(pA * pB, 3)}, so learning A moves B from ${pct(pB)} to P(B | A) = ${pct(pA > 0 ? pAB / pA : NaN)}.`;
  } else {
    const pairsOk = report.pairs.every((p) => p.independent);
    callout = pairsOk
      ? `Every pair is independent: each joint probability equals the product. But all three together are not: P(A and B and C) = ${fix(report.triple.joint, 3)}, while the product is ${fix(report.triple.product, 3)}. If both coins show heads they cannot differ, so knowing A and B settles C.`
      : `With these biases ${report.pairs
          .filter((p) => !p.independent)
          .map((p) => `${p.a} and ${p.b}`)
          .join(', ')} are no longer independent. Pairwise independence of these three events needs fair coins, or at least one fair coin.`;
    if (simTotal >= 1000) callout += ` In ${int(simTotal)} simulated tosses, A and B happened together ${pct(simShare((o) => o === 0))} of the time, and all three never did.`;
  }

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        {view === 'pair' ? (
          <PixelSvg height={(w) => Math.min(220, Math.max(170, w * 0.4))} label="A square of area 1 with event A as a column and B as a row; their overlap is A and B.">
            {(w, h) => {
              // A is a vertical strip of width P(A); B is made of a part inside A (P(A and B)) and a part outside.
              const side = Math.min(h - 24, w - 20);
              const ox = (w - side) / 2;
              const oy = 6;
              const aw = side * pA;
              const inA = pA > 0 ? Math.min(1, pAB / pA) : 0;
              const outA = pA < 1 ? Math.max(0, Math.min(1, (pB - pAB) / (1 - pA))) : 0;
              return (
                <>
                  <rect x={ox} y={oy} width={side} height={side} fill="rgba(255,255,255,0.04)" stroke={INK.axis} />
                  <rect x={ox} y={oy} width={aw} height={side} fill="rgba(34,211,238,0.18)" stroke={INK.exact} />
                  <rect x={ox} y={oy + side * (1 - inA)} width={aw} height={side * inA} fill={INK.event} fillOpacity={0.55} />
                  <rect x={ox + aw} y={oy + side * (1 - outA)} width={side - aw} height={side * outA} fill={INK.alt} fillOpacity={0.45} />
                  <text x={ox + 4} y={oy + 14} fontSize={FONT.tick} fill={INK.exact}>
                    A
                  </text>
                  <text x={ox + side / 2} y={oy + side + 15} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                    green: A and B · violet: B without A
                  </text>
                </>
              );
            }}
          </PixelSvg>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ color: INK.dim }}>
                  <th className="py-1 text-left font-normal">Outcome</th>
                  {TWO_COINS.map((o) => (
                    <th key={o} className="py-1 text-right font-mono font-normal">
                      {o}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono">
                <tr>
                  <td className="py-0.5 font-sans">probability</td>
                  {weights.map((w, i) => (
                    <td key={i} className="py-0.5 text-right" style={{ color: INK.exact }}>
                      {fix(w, 3)}
                    </td>
                  ))}
                </tr>
                {TWO_COIN_EVENTS.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-0.5 font-sans">{ev.label}</td>
                    {TWO_COINS.map((_, o) => (
                      <td key={o} className="py-0.5 text-right" style={{ color: ev.has(o) ? INK.event : INK.dim }}>
                        {ev.has(o) ? '✓' : '·'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <table className="mt-3 w-full text-xs">
              <thead>
                <tr style={{ color: INK.dim }}>
                  <th className="py-1 text-left font-normal">Events</th>
                  <th className="py-1 text-right font-normal">together</th>
                  <th className="py-1 text-right font-normal">product</th>
                  <th className="py-1 text-right font-normal">independent?</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {[...report.pairs.map((p) => ({ label: `${p.a}, ${p.b}`, ...p })), { label: 'A, B, C', ...report.triple }].map((r) => (
                  <tr key={r.label}>
                    <td className="py-0.5 font-sans">{r.label}</td>
                    <td className="py-0.5 text-right">{fix(r.joint, 4)}</td>
                    <td className="py-0.5 text-right">{fix(r.product, 4)}</td>
                    <td className="py-0.5 text-right" style={{ color: r.independent ? INK.event : INK.fail }}>
                      {r.independent ? 'yes' : 'no'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="View"
          options={[
            { value: 'pair', label: 'Independent or exclusive?' },
            { value: 'three', label: 'Three events from two coins' },
          ]}
          value={view}
          onValueChange={setView}
        />
        {view === 'pair' ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <LabeledSlider label="P(A)" value={pA} min={0} max={1} step={0.05} displayValue={fix(pA, 2)} onValueChange={setPA} />
            <LabeledSlider label="P(B)" value={pB} min={0} max={1} step={0.05} displayValue={fix(pB, 2)} onValueChange={setPB} />
            <LabeledSlider label="P(A and B)" value={pAB} min={0} max={1} step={0.01} displayValue={fix(pAB, 2)} onValueChange={setPAB} />
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabeledSlider label="First coin: P(heads)" value={p1} min={0.05} max={0.95} step={0.05} displayValue={fix(p1, 2)} onValueChange={(v) => {
                  setP1(v);
                  setSim([0, 0, 0, 0]);
                }}
              />
              <LabeledSlider label="Second coin: P(heads)" value={p2} min={0.05} max={0.95} step={0.05} displayValue={fix(p2, 2)} onValueChange={(v) => {
                  setP2(v);
                  setSim([0, 0, 0, 0]);
                }}
              />
            </div>
            <ActionButton onClick={() => toss(10_000)}>Toss the pair 10,000 times</ActionButton>
          </>
        )}
        {view === 'pair' ? (
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={fix(pA * pB, 3)} label="P(A) · P(B)" tone="cyan" />
            <DemoStat value={fix(pAB, 3)} label="P(A and B)" alarming={!rel.feasible} />
            <DemoStat value={rel.feasible ? pct(pA > 0 ? pAB / pA : NaN) : '—'} label="P(B | A)" />
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={simTotal ? pct(simShare(TWO_COIN_EVENTS[0].has)) : '—'} label="A, simulated" />
            <DemoStat value={simTotal ? pct(simShare(TWO_COIN_EVENTS[2].has)) : '—'} label="C, simulated" />
            <DemoStat value={int(simTotal)} label="tosses" />
          </div>
        )}
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Independence is a fact about the numbers, P(A and B) = P(A) · P(B), not about whether the events can overlap. Exclusive events with positive probability are never independent.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
