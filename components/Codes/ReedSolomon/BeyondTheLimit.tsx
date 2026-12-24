'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { GF16, GF256 } from '@/lib/codes/gf';
import { makeRng, sample } from '@/lib/codes/random';
import { coveredShare, judge, rsDecode, rsEncode } from '@/lib/codes/reed-solomon';
import { Board, Key, PixelSvg, percent } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useSimulation } from '../shared/simulation';

const CODES = [
  { id: 'a', name: '15 symbols, 4 checks', field: GF16, n: 15, checks: 4 },
  { id: 'b', name: '15 symbols, 6 checks', field: GF16, n: 15, checks: 6 },
  { id: 'c', name: '26 bytes, 4 checks', field: GF256, n: 26, checks: 4 },
  { id: 'd', name: '26 bytes, 10 checks', field: GF256, n: 26, checks: 10 },
] as const;
const MOST = 10;
const EACH = 1500;
type Row = { repaired: number; refused: number; fooled: number };

/** What a Reed–Solomon decoder does with more and more errors, by simulation. */
export function BeyondTheLimit() {
  const board = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<string>('a');
  const code = CODES.find((c) => c.id === id)!;
  const t = code.checks / 2;
  const tally = useSimulation(
    board, id,
    () => ({ rng: makeRng(17), rows: Array.from({ length: MOST }, (): Row => ({ repaired: 0, refused: 0, fooled: 0 })), done: 0 }),
    (s) => {
      const { field, n, checks } = code;
      const errors = (s.done % MOST) + 1;
      const message = Array.from({ length: n - checks }, () => Math.floor(s.rng() * field.size));
      const sent = rsEncode(field, message, checks);
      const got = [...sent];
      for (const i of sample(n, errors, s.rng)) got[i] ^= 1 + Math.floor(s.rng() * (field.size - 1));
      const v = judge(rsDecode(field, got, checks), sent);
      s.rows[errors - 1][v === 'gave up' ? 'refused' : v === 'fooled' ? 'fooled' : 'repaired']++;
      s.done++;
    },
    (s) => s.done >= EACH * MOST,
  );
  const beyond = tally.rows.slice(t).reduce((a, r) => ({ n: a.n + r.refused + r.fooled + r.repaired, fooled: a.fooled + r.fooled }), { n: 0, fooled: 0 });
  const guess = coveredShare(code.field, code.n, code.checks);

  return (
    <DemoFrame>
      <Board boardRef={board}>
        <PixelSvg height={260} label={`Outcomes for 1 to ${MOST} errors. Up to ${t} errors every word is repaired.`}>
          {(w) => {
            const left = 38;
            const bw = (w - left - 6) / MOST;
            const y = (v: number) => 214 - 200 * v;
            return (
              <>
                {[0, 0.5, 1].map((v) => <g key={v}><line x1={left} x2={w} y1={y(v)} y2={y(v)} stroke={INK.grid} /><text x={left - 5} y={y(v) + 4} textAnchor="end" fontSize={11} fill={INK.dim}>{100 * v}%</text></g>)}
                {tally.rows.map((r, i) => {
                  const total = r.repaired + r.refused + r.fooled;
                  if (!total) return null;
                  let base = 0;
                  return (
                    <g key={i}>
                      {([[r.repaired, INK.fixed], [r.refused, INK.hit], [r.fooled, INK.fooled]] as const).map(([v, c]) => {
                        const from = base;
                        base += v / total;
                        return <rect key={c} x={left + i * bw + 2} width={bw - 4} y={y(base)} height={y(from) - y(base)} fill={c} />;
                      })}
                    </g>
                  );
                })}
                <line x1={left + t * bw} x2={left + t * bw} y1={6} y2={218} stroke={INK.picked} strokeWidth={2} strokeDasharray="5 4" />
                {Array.from({ length: MOST }, (_, i) => <text key={i} x={left + (i + 0.5) * bw} y={231} textAnchor="middle" fontSize={11} fill={INK.dim}>{i + 1}</text>)}
                <text x={(left + w) / 2} y={250} textAnchor="middle" fontSize={12} fill={INK.text}>errors in the word</text>
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.fixed, 'repaired'], [INK.hit, 'gave up'], [INK.fooled, 'fooled: wrong, and sure of it'], [INK.picked, 'the guaranteed limit']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Code" value={id} onValueChange={setId} options={CODES.map((c) => ({ value: c.id as string, label: c.name }))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={beyond.n === 0 ? '…' : beyond.fooled === 0 ? 'none seen' : percent(beyond.fooled / beyond.n)} label={`fooled, in ${beyond.n.toLocaleString('en-US')} words past the limit`} tone="amber" />
          <DemoStat value={percent(guess)} label="fooled, by a simple estimate" />
          <DemoStat value={t} label="errors always repaired" tone="emerald" />
        </div>
        <DemoCallout tone={guess > 0.05 ? 'amber' : 'emerald'}>
          {guess > 0.05
            ? `Past the limit this decoder is fooled about ${percent(guess)} of the time. The valid words are so densely packed that a random word often lies within reach of one.`
            : guess > 1e-5
              ? `With 256 symbols the words have far more room. Past the limit the decoder is fooled about once in ${Math.round(1 / guess).toLocaleString('en-US')} words, and otherwise admits defeat.`
              : `Being fooled is now so rare, about ${percent(guess)} by the estimate, that a simulation of this size is unlikely to show a single case.`}
        </DemoCallout>
        <DemoNote>Up to {EACH.toLocaleString('en-US')} random words are tried for each number of errors. The estimate is the share of all possible words that lie within {t} changes of some codeword.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
