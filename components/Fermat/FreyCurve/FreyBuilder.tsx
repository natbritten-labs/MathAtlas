'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { gcd } from '@/lib/abc/bigint';
import { freyReport, normalise } from '@/lib/fermat/frey';
import { parseWhole } from '@/lib/fermat/input';
import { shortBig } from '@/lib/fermat/text';
import { Board, Ink, Key, NumberField, PixelSvg, WRAP_STAT, pathThrough, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const PRESETS = [['3', '125'], ['5', '27'], ['1', '80'], ['7', '243'], ['32', '211'], ['1', '4374']];
const LIMIT = BigInt(10) ** BigInt(12);
const signed = (v: bigint) => (v < BigInt(0) ? `− ${-v}` : `+ ${v}`);

/** Build y² = x(x − A)(x + B) from a sum and read off its bad primes. */
export function FreyBuilder() {
  const [text, setText] = useState({ A: '3', B: '125' });
  const a = useMemo(() => parseWhole(text.A, { min: -LIMIT, max: LIMIT }), [text.A]);
  const b = useMemo(() => parseWhole(text.B, { min: -LIMIT, max: LIMIT }), [text.B]);
  const report = useMemo(() => (a.ok && b.ok ? freyReport(a.value, b.value) : null), [a, b]);
  const coprime = a.ok && b.ok && gcd(a.value, b.value) !== BigInt(1);

  let problem = '';
  if (!a.ok || !b.ok) problem = 'Type two whole numbers.';
  else if (a.value === BigInt(0) || b.value === BigInt(0) || a.value + b.value === BigInt(0)) problem = 'A, B and A + B must all be different from 0.';
  else if (coprime) problem = 'A and B share a factor. Divide it out first.';
  else if (!report) problem = 'One of these numbers is too hard to factor here. Try smaller ones.';
  // The even term is second and A leaves 3 when divided by 4: rearranging cannot do any more.
  const arranged = !!report && report.B % BigInt(2) === BigInt(0) && (report.A % BigInt(4) + BigInt(4)) % BigInt(4) === BigInt(3);
  const additive = report?.local.filter((L) => L.f > 1) ?? [];

  return (
    <DemoFrame>
      <Board>
        {report ? (
          <>
            <p className="text-center font-serif text-base sm:text-lg [overflow-wrap:anywhere]">
              <Ink c={INK.x}>{report.A.toString().replace('-', '−')}</Ink> + <Ink c={INK.y}>{report.B < BigInt(0) ? `(${report.B.toString().replace('-', '−')})` : report.B.toString()}</Ink> = <Ink c={INK.z}>{report.C.toString().replace('-', '−')}</Ink>
              <span className="block pt-1">y² = x(x {signed(-report.A)})(x {signed(report.B)})</span>
            </p>
            <PixelSvg height={(w) => Math.min(240, w * 0.6)} label="The real points of the Frey curve, an oval and an open branch.">
              {(w, h) => {
                const roots = [0, Number(report.A), -Number(report.B)].sort((s, t) => s - t);
                const R = roots[2] - roots[0];
                const [r0, r1, r2] = roots.map((r) => (r - roots[0]) / R);
                const s = Math.min((w - 40) / 1.6, (h - 20) / 1.1);
                const X = (v: number) => (w - 1.45 * s) / 2 + v * s;
                const Y = (v: number) => h / 2 - v * s;
                const f = (x: number) => Math.sqrt(Math.max(0, (x - r0) * (x - r1) * (x - r2)));
                const oval: [number, number][] = [];
                for (let i = 0; i <= 120; i++) {
                  const t = (i / 120) * 2 * Math.PI;
                  const x = (r0 + r1) / 2 - ((r1 - r0) / 2) * Math.cos(t);
                  oval.push([X(x), Y(Math.sign(Math.sin(t)) * f(x))]);
                }
                const branch: [number, number][] = [];
                for (let i = -80; i <= 80; i++) {
                  const x = r2 + 0.45 * (i / 80) ** 2;
                  branch.push([X(x), Y(Math.sign(i) * f(x))]);
                }
                return (
                  <>
                    <line x1={6} x2={w - 6} y1={Y(0)} y2={Y(0)} stroke={INK.axis} />
                    <path d={pathThrough(oval)} stroke={INK.z} strokeWidth={2.2} fill="none" />
                    <path d={pathThrough(branch)} stroke={INK.z} strokeWidth={2.2} fill="none" />
                    {[r0, r1, r2].map((r, i) => <circle key={i} cx={X(r)} cy={Y(0)} r={4} fill={INK.text} />)}
                  </>
                );
              }}
            </PixelSvg>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead style={{ color: INK.dim }}>
                  <tr>
                    <th className="py-1 pr-3 font-normal">bad prime</th>
                    <th className="pr-3 font-normal">reduction</th>
                    <th className="pr-3 font-normal">in the conductor</th>
                    <th className="font-normal">in the minimal discriminant</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-sm">
                  {report.local.map((L) => (
                    <tr key={L.p.toString()} className="border-t border-slate-800">
                      <td className="py-1.5 pr-3">{L.p.toString()}</td>
                      <td className="pr-3" style={{ color: L.f === 1 ? INK.z : INK.fails }}>{L.f === 1 ? 'multiplicative' : 'additive'}</td>
                      <td className="pr-3">{L.p.toString()}{L.f > 1 && superscript(L.f)}</td>
                      <td>{L.p.toString()}{superscript(L.vMinDisc)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="py-10 text-center" style={{ color: INK.fails }}>{problem}</p>
        )}
        <Key items={[[INK.z, 'multiplicative: the mild kind'], [INK.fails, 'additive: the bad kind']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map(([A, B]) => (
            <ActionButton key={`${A}+${B}`} onClick={() => setText({ A, B })}>
              {A} + {B}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="A" value={text.A} error={a.ok ? null : a.error} onChange={(A) => setText((t) => ({ ...t, A }))} />
          <NumberField label="B" value={text.B} error={b.ok ? null : b.error} onChange={(B) => setText((t) => ({ ...t, B }))} />
        </div>
        <ActionButton
          primary
          disabled={!report || arranged}
          onClick={() => {
            if (!report) return;
            const m = normalise(report.A, report.B);
            setText({ A: m.A.toString(), B: m.B.toString() });
          }}
        >
          Put the even term second and fix the signs
        </ActionButton>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat className={WRAP_STAT} value={report ? shortBig(report.conductor) : '—'} label="conductor" />
          <DemoStat className={WRAP_STAT} value={report ? shortBig(report.minimalDiscriminant) : '—'} label="minimal discriminant" tone="amber" />
          <DemoStat value={report ? (report.semistable ? 'yes' : 'no') : '—'} label="semistable" tone={report?.semistable ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={report?.semistable ? 'emerald' : 'rose'}>
          {!report
            ? problem
            : report.semistable
              ? `Every bad prime divides the conductor exactly once, so the curve is semistable. The conductor is as small as it can be: ${report.local.map((L) => L.p).join(' × ')}. High powers in A, B and C show up only in the discriminant.${report.normalised ? ' A leaves 3 when divided by 4 and 32 divides B, which is the normal form that Fermat’s equation always allows for p ≥ 5.' : ''}`
              : `The curve is not semistable, because of the prime ${additive.map((L) => L.p).join(', ')}. ${arranged ? '' : 'The order and signs of the terms matter at 2. Press the button and see whether that cures it.'}${additive.some((L) => L.p === BigInt(2)) && report.B % BigInt(16) !== BigInt(0) && report.B % BigInt(2) === BigInt(0) ? ' It cannot be cured here unless 16 divides the even term.' : ''}`}
        </DemoCallout>
        <DemoNote>Conductor and minimal discriminant come from Tate’s algorithm. For the equation as written the discriminant is 16(ABC)².</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
