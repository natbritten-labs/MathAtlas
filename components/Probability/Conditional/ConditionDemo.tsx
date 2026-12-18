'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { DICE_EVENTS, countOutcomes, diceEvent } from '@/lib/probability/chance';
import { mulberry32 } from '@/lib/probability/random';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Conditioning shrinks the sample space. Given that A happened, only the outcomes in A remain,
 * and B's probability is the share of them that are also in B. The grid shows the 36 outcomes of
 * two dice; the tree shows the same numbers split first on A and then on B.
 */

function Select({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-xs text-muted-foreground">
      {label}
      <select
        className="mt-1 block w-full rounded-md border bg-background px-2 py-1 text-base sm:text-sm text-foreground"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {DICE_EVENTS.map((ev) => (
          <option key={ev.id} value={ev.id}>
            {ev.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const frac = (a: number, b: number) => `${a}/${b}`;

export function ConditionDemo() {
  const [aId, setA] = useState('six');
  const [bId, setB] = useState('sum8');
  const [kept, setKept] = useState(0);
  const [keptB, setKeptB] = useState(0);
  const [rolled, setRolled] = useState(0);
  const rng = useRef(mulberry32(3));
  const A = diceEvent(aId);
  const B = diceEvent(bId);
  const nA = countOutcomes(A.test);
  const nB = countOutcomes(B.test);
  const nAB = countOutcomes((x, y) => A.test(x, y) && B.test(x, y));
  const nNotA_B = nB - nAB;
  const pBgivenA = nA ? nAB / nA : NaN;
  const pB = nB / 36;

  const roll = (n: number) => {
    let k = 0;
    let kb = 0;
    for (let i = 0; i < n; i++) {
      const x = 1 + Math.floor(rng.current() * 6);
      const y = 1 + Math.floor(rng.current() * 6);
      if (A.test(x, y)) {
        k++;
        if (B.test(x, y)) kb++;
      }
    }
    setRolled((r) => r + n);
    setKept((v) => v + k);
    setKeptB((v) => v + kb);
  };
  const reset = () => {
    setRolled(0);
    setKept(0);
    setKeptB(0);
  };

  const simShare = kept ? keptB / kept : NaN;
  let callout = `Knowing that “${A.label.toLowerCase()}” leaves ${nA} outcomes. ${nAB} of them are also “${B.label.toLowerCase()}”, so P(B | A) = ${frac(nAB, nA)} = ${pct(pBgivenA)}, against P(B) = ${frac(nB, 36)} = ${pct(pB)} before you knew.`;
  if (nA === 0) callout = 'A has no outcomes, so there is nothing to condition on: P(B | A) is undefined.';
  else if (Math.abs(pBgivenA - pB) < 1e-12) callout += ' Learning A did not change the chance of B: these two events are independent.';
  else callout += pBgivenA > pB ? ' Learning A made B more likely.' : ' Learning A made B less likely.';
  if (kept >= 100) callout += ` Of ${int(rolled)} rolls, ${int(kept)} were in A, and ${pct(simShare)} of those were in B.`;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(300, w)} label={`Two-dice outcomes: ${nA} in A, ${nAB} in both A and B.`}>
          {(w, h) => {
            const size = Math.min(w - 30, h - 24);
            const cell = size / 6;
            const ox = 24 + (w - 30 - size) / 2;
            const oy = 18;
            return (
              <>
                {[1, 2, 3, 4, 5, 6].map((v) => (
                  <g key={v} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                    <text x={ox + (v - 0.5) * cell} y={12}>
                      {v}
                    </text>
                    <text x={ox - 10} y={oy + (v - 0.5) * cell + 4}>
                      {v}
                    </text>
                  </g>
                ))}
                {Array.from({ length: 36 }, (_, i) => {
                  const a = 1 + Math.floor(i / 6);
                  const b = 1 + (i % 6);
                  const inA = A.test(a, b);
                  const inB = B.test(a, b);
                  return (
                    <g key={i}>
                      <rect
                        x={ox + (b - 1) * cell + 1.5}
                        y={oy + (a - 1) * cell + 1.5}
                        width={cell - 3}
                        height={cell - 3}
                        rx={3}
                        fill={inA ? 'rgba(34,211,238,0.22)' : 'rgba(255,255,255,0.03)'}
                        stroke={inA ? INK.exact : 'rgba(148,163,184,0.25)'}
                        opacity={inA ? 1 : 0.45}
                      />
                      {inB && <circle cx={ox + (b - 0.5) * cell} cy={oy + (a - 0.5) * cell} r={cell * 0.2} fill={inA ? INK.event : 'rgba(52,211,153,0.35)'} />}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <PixelSvg height={(w) => Math.min(300, Math.max(220, w * 0.8))} label="Tree diagram: first A or not A, then B or not B.">
          {(w, h) => {
            const x0 = 8;
            const x1 = w * 0.36;
            const x2 = w * 0.68;
            const leaves = [
              { y: h * 0.12, p: nAB / 36, label: 'A and B', colour: INK.event },
              { y: h * 0.36, p: (nA - nAB) / 36, label: 'A, not B', colour: INK.dim },
              { y: h * 0.64, p: nNotA_B / 36, label: 'not A, B', colour: INK.dim },
              { y: h * 0.88, p: (36 - nA - nNotA_B) / 36, label: 'neither', colour: INK.dim },
            ];
            const mids = [h * 0.24, h * 0.76];
            const branch = (xa: number, ya: number, xb: number, yb: number, text: string, colour: string) => (
              <g>
                <line x1={xa} y1={ya} x2={xb} y2={yb} stroke={colour} strokeWidth={1.6} />
                <text x={(xa + xb) / 2} y={(ya + yb) / 2 - 4} fontSize={FONT.tick} fill={colour} textAnchor="middle">
                  {text}
                </text>
              </g>
            );
            return (
              <>
                {branch(x0, h / 2, x1, mids[0], frac(nA, 36), INK.exact)}
                {branch(x0, h / 2, x1, mids[1], frac(36 - nA, 36), INK.dim)}
                {branch(x1, mids[0], x2, leaves[0].y, nA ? frac(nAB, nA) : '—', INK.event)}
                {branch(x1, mids[0], x2, leaves[1].y, nA ? frac(nA - nAB, nA) : '—', INK.dim)}
                {branch(x1, mids[1], x2, leaves[2].y, nA < 36 ? frac(nNotA_B, 36 - nA) : '—', INK.dim)}
                {branch(x1, mids[1], x2, leaves[3].y, nA < 36 ? frac(36 - nA - nNotA_B, 36 - nA) : '—', INK.dim)}
                <text x={x1} y={mids[0] - 10} fontSize={FONT.label} fill={INK.exact} textAnchor="middle">
                  A
                </text>
                <text x={x1} y={mids[1] + 18} fontSize={FONT.label} fill={INK.dim} textAnchor="middle">
                  not A
                </text>
                {leaves.map((l) => (
                  <text key={l.label} x={x2 + 6} y={l.y + 4} fontSize={FONT.tick} fill={l.colour}>
                    {l.label}: {pct(l.p)}
                  </text>
                ))}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Condition A (what you learn)" value={aId} onChange={(v) => {
              setA(v);
              reset();
            }} />
          <Select label="Event B (what you ask about)" value={bId} onChange={(v) => {
              setB(v);
              reset();
            }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => roll(100)}>Roll 100 pairs</ActionButton>
          <ActionButton onClick={() => roll(10_000)}>Roll 10,000 pairs</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(pB)} label="P(B)" />
          <DemoStat value={pct(pBgivenA)} label="P(B | A), counted" tone="cyan" />
          <DemoStat value={kept ? pct(simShare) : '—'} label={`B among ${int(kept)} rolls in A`} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Cyan squares are the outcomes in A; green dots are the outcomes in B. Multiplying along a branch of the tree gives P(A and B) = P(A) · P(B | A).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
