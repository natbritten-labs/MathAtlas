'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { matchCurve, type Coefficients } from '@/lib/fermat/forms';
import { parseWhole } from '@/lib/fermat/input';
import { num } from '@/lib/fermat/text';
import { Board, Ink, Key, NumberField } from '../shared/Kit';
import { INK } from '../shared/palette';

const PRESETS: { label: string; a: [number, number, number] }[] = [
  { label: 'x³ − x', a: [0, -1, 0] },
  { label: 'x³ + 1', a: [0, 0, 1] },
  { label: 'x³ − 432', a: [0, 0, -432] },
  { label: 'x³ − 4x² + 16', a: [-4, 0, 16] },
  { label: 'x³ + 17x² + 16x', a: [17, 16, 0] },
  { label: 'x³ − 16x + 16', a: [0, -16, 16] },
];

/** Type a cubic; the demo counts its points and looks for a modular form with the same numbers. */
export function BlindMatch() {
  const [text, setText] = useState(['-4', '0', '16']);
  const parsed = useMemo(() => text.map((t) => parseWhole(t, { min: -500, max: 500 })), [text]);
  const ok = parsed.every((p) => p.ok);
  const report = useMemo(() => {
    if (!parsed.every((p) => p.ok)) return null;
    const [a, b, c] = parsed.map((p) => (p.ok ? Number(p.value) : 0));
    return matchCurve([0, a, 0, b, c] as Coefficients);
  }, [parsed]);
  const max = report ? Math.max(...report.matches.map((m) => m.agreed), 1) : 1;

  return (
    <DemoFrame>
      <Board>
        <p className="text-center font-serif text-lg">y² = x³ + ax² + bx + c</p>
        {report ? (
          <>
            <p className="font-mono text-xs [overflow-wrap:anywhere]">
              <span style={{ color: INK.dim }}>counted aₚ: </span>
              {report.primes.slice(0, 14).map((p, i) => (
                <span key={p} className="mr-2 inline-block">
                  <span style={{ color: INK.dim }}>{p}:</span>
                  <Ink c={INK.data}>{String(report.traces[i]).replace('-', '−')}</Ink>
                </span>
              ))}
              …
            </p>
            <ul className="space-y-1.5">
              {report.matches.map(({ form, agreed, failsAt }) => (
                <li key={form.level} className="grid grid-cols-[3.6rem_1fr] items-center gap-2 text-xs">
                  <span style={{ color: failsAt === null ? INK.z : INK.dim }}>level {form.level}</span>
                  <span className="flex items-center gap-2">
                    <span className="h-3 rounded-sm" style={{ width: `${Math.max(1.5, (62 * agreed) / max)}%`, background: failsAt === null ? INK.z : INK.fails }} />
                    <span style={{ color: failsAt === null ? INK.z : INK.dim }}>{failsAt === null ? `all ${agreed} agree` : `fails at p = ${failsAt}`}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="py-10 text-center" style={{ color: INK.fails }}>{ok ? 'This cubic has a repeated root, so the curve is singular.' : 'Type three whole numbers.'}</p>
        )}
        <Key items={[[INK.z, 'agrees at every good prime below 200'], [INK.fails, 'primes before the first disagreement']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setText(p.a.map(String))}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {['a', 'b', 'c'].map((name, i) => {
            const p = parsed[i];
            return <NumberField key={name} label={name} value={text[i]} error={p.ok ? null : p.error} onChange={(v) => setText((t) => t.map((s, j) => (j === i ? v : s)))} />;
          })}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={report ? num(report.conductor) : '—'} label="conductor, from Tate’s algorithm" />
          <DemoStat value={report ? (report.winner ? `level ${report.winner.level}` : 'none of the eight') : '—'} label="matching form" tone={report?.winner ? 'emerald' : 'amber'} />
        </div>
        <DemoCallout tone={report?.winner ? 'emerald' : 'amber'}>
          {!report
            ? 'Every elliptic curve needs a cubic with three different roots.'
            : report.winner
              ? `The point counts pick out the form of level ${report.winner.level}, and the conductor of your curve, computed from the equation without any counting, is ${report.conductor}. The level always equals the conductor.`
              : `None of these eight forms fits, and none could: the conductor is ${num(report.conductor)}, so the matching form has level ${num(report.conductor)}, which is not in this small collection. The modularity theorem says that it exists.`}
        </DemoCallout>
        <DemoNote>The collection holds the forms of weight 2 at levels 11, 14, 15, 20, 24, 27, 32 and 36, each multiplied out from its own product. Agreement up to 199 is evidence. For curves in general, the theorem supplies the proof.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
