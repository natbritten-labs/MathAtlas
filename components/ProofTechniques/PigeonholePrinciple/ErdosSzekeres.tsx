'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { chain, extremalSequence, guaranteedRun, labels, longestMonotone, randomSequence, MAX_SEQUENCE } from '@/lib/proofs/erdosSzekeres';
import { parseNumberList } from '@/lib/proofs/pigeonhole';
import { INK } from '../shared/palette';

/**
 * Erdős–Szekeres on the reader's sequence. Each term gets the label (i, d): the longest increasing
 * and decreasing subsequences ending there. The grid on the right holds one term per label; with
 * more than n² terms some label must leave the n × n block, and that term ends a monotone run of
 * length n + 1.
 */

const W = 360;
const H = 200;
const PAD = 22;

export function ErdosSzekeres() {
  const [text, setText] = useState(() => randomSequence(10, 3).join(', '));
  const [length, setLength] = useState(10);
  const [seed, setSeed] = useState(4);
  const [picked, setPicked] = useState<number | null>(null);

  const parsed = useMemo(() => parseNumberList(text, { min: -999, max: 999, maxCount: MAX_SEQUENCE, distinct: true }), [text]);
  const seq = useMemo(() => (parsed.ok ? parsed.values : []), [parsed]);
  const lab = useMemo(() => labels(seq), [seq]);
  const run = useMemo(() => longestMonotone(seq), [seq]);
  const L = seq.length;
  const guaranteed = guaranteedRun(L);
  const n = Math.max(0, guaranteed - 1);
  const sel = picked !== null && picked < L ? picked : null;

  const setSequence = (values: number[]) => {
    setText(values.join(', '));
    setPicked(null);
  };
  const shuffle = () => {
    setSequence(randomSequence(length, seed));
    setSeed(seed + 1);
  };

  const lo = Math.min(...seq, 0);
  const hi = Math.max(...seq, 1);
  const px = (i: number) => PAD + (L <= 1 ? (W - 2 * PAD) / 2 : (i * (W - 2 * PAD)) / (L - 1));
  const py = (v: number) => H - PAD - ((v - lo) / Math.max(1, hi - lo)) * (H - 2 * PAD);
  const runSet = new Set(run?.indices ?? []);
  const incChain = sel !== null ? chain(lab.incPrev, sel) : [];
  const decChain = sel !== null ? chain(lab.decPrev, sel) : [];
  const path = (idx: number[]) => idx.map((i, k) => `${k ? 'L' : 'M'}${px(i).toFixed(1)},${py(seq[i]).toFixed(1)}`).join(' ');

  const maxLabel = Math.max(1, n + 1, ...lab.inc, ...lab.dec);
  const G = Math.min(maxLabel, 12);
  const cell = 150 / G;
  const longest = run ? run.indices.length : 0;
  const escaped = lab.inc.map((a, i) => (a > n || lab.dec[i] > n ? i : -1)).filter((i) => i >= 0);

  return (
    <DemoFrame>
      <div className="grid gap-2 p-2 md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`A sequence of ${L} terms plotted by position and value.`}>
          {run && run.indices.length > 1 && <path d={path(run.indices)} fill="none" stroke={INK.holds} strokeWidth={2} strokeOpacity={0.6} />}
          {incChain.length > 1 && <path d={path(incChain)} fill="none" stroke={INK.object} strokeWidth={2.5} />}
          {decChain.length > 1 && <path d={path(decChain)} fill="none" stroke={INK.second} strokeWidth={2.5} />}
          {seq.map((v, i) => (
            <g key={i}>
              <circle
                cx={px(i)}
                cy={py(v)}
                r={L > 30 ? 4 : 6}
                fill={i === sel ? INK.highlight : runSet.has(i) ? INK.holds : INK.text}
                stroke={INK.background}
                onClick={() => setPicked(i === sel ? null : i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPicked(i === sel ? null : i);
                  }
                }}
                tabIndex={0}
                style={{ cursor: 'pointer' }}
                role="button"
                aria-label={`Term ${i + 1}, value ${v}, label (${lab.inc[i]}, ${lab.dec[i]})`}
              />
              {L <= 16 && (
                <text x={px(i)} y={py(v) - 9} textAnchor="middle" fontSize={9} fill={INK.dim} pointerEvents="none">
                  ({lab.inc[i]},{lab.dec[i]})
                </text>
              )}
            </g>
          ))}
        </svg>
        <svg viewBox="0 0 190 190" width="100%" style={{ maxWidth: 260, justifySelf: 'center' }} role="img" aria-label={`Label grid. The ${n} by ${n} block holds at most ${n * n} terms.`}>
          <text x={20} y={12} fontSize={9} fill={INK.dim}>
            decreasing label d →
          </text>
          <text x={3} y={30} fontSize={9} fill={INK.dim} transform="rotate(90 3 30)">
            increasing label i →
          </text>
          {Array.from({ length: G * G }, (_, c) => {
            const a = Math.floor(c / G) + 1;
            const d = (c % G) + 1;
            const who = seq.findIndex((_, i) => lab.inc[i] === a && lab.dec[i] === d);
            const inside = a <= n && d <= n;
            return (
              <rect
                key={c}
                x={20 + (d - 1) * cell}
                y={20 + (a - 1) * cell}
                width={cell - 1}
                height={cell - 1}
                fill={who < 0 ? INK.panel : who === sel ? INK.highlight : inside ? INK.object : INK.holds}
                fillOpacity={who < 0 ? 1 : 0.85}
              >
                <title>{who < 0 ? `label (${a}, ${d}): empty` : `label (${a}, ${d}): term ${who + 1}`}</title>
              </rect>
            );
          })}
          {n > 0 && <rect x={20} y={20} width={n * cell - 1} height={n * cell - 1} fill="none" stroke={INK.step} strokeWidth={2} strokeDasharray="4 3" />}
        </svg>
      </div>
      <DemoControls>
        <label className="block">
          <span className="mb-1 block text-xs text-muted-foreground">Your sequence: distinct whole numbers from −999 to 999, up to {MAX_SEQUENCE} of them</span>
          <input className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground" value={text} spellCheck={false} aria-label="Sequence" onChange={(e) => setText(e.target.value)} />
        </label>
        {!parsed.ok && <p className="text-sm" style={{ color: INK.fails }}>{parsed.error[0].toUpperCase() + parsed.error.slice(1)}.</p>}
        <LabeledSlider label="Length of a shuffled sequence" value={length} min={2} max={MAX_SEQUENCE} onValueChange={setLength} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={shuffle}>
            Shuffle 1 to {length}
          </ActionButton>
          <ActionButton onClick={() => setSequence(extremalSequence(Math.max(1, Math.floor(Math.sqrt(length)))))}>Blocks: n² terms, no long run</ActionButton>
          <ActionButton onClick={() => setSequence([...seq, hi + 1])} disabled={!parsed.ok || L >= MAX_SEQUENCE || hi + 1 > 999}>
            Append a new largest term
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={L} label="Terms" />
          <DemoStat value={guaranteed} label="Guaranteed monotone run: n + 1 with n² < terms" />
          <DemoStat value={longest} label={`Longest run found (${run?.kind ?? '—'})`} tone="emerald" />
        </div>
        <DemoCallout tone={L > 0 ? 'emerald' : undefined}>
          {!parsed.ok || L === 0 ? (
            <>Type a sequence of distinct numbers, or shuffle one.</>
          ) : L === 1 ? (
            <>One term, with label (1, 1): it is a monotone run of length 1 on its own. Add more terms to see the labels spread out.</>
          ) : sel !== null ? (
            <>
              Term {sel + 1} (value {seq[sel]}) has label ({lab.inc[sel]}, {lab.dec[sel]}): the longest increasing subsequence ending there has {lab.inc[sel]} term
              {lab.inc[sel] === 1 ? '' : 's'} (teal line), the longest decreasing one {lab.dec[sel]} (amber line). Every earlier term smaller than it has a smaller first label, since this
              term extends its increasing run, and every earlier larger term has a smaller second label. So no two terms share a label.
            </>
          ) : L > 1 && L === longest * longest ? (
            <>
              {L} = {longest}² terms and the longest monotone run has only {longest}: every label fits in a {longest} × {longest} block and all {L} cells are used,
              so this sequence is as long as it can be without a run of {longest + 1}. Press Append: the new term has nowhere left to go, and a run of {longest + 1}{' '}
              appears.
            </>
          ) : (
            <>
              {L} terms, but only {n * n} labels fit in the dashed {n} × {n} block. Since no two terms share a label, at least one term must sit outside it, and{' '}
              {escaped.length} do (green cells). Each ends a monotone run of length at least {n + 1}; a longest run is drawn in green on the left. Click any point to see its
              label.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Labels are computed by dynamic programming: i for a term is one more than the largest i among earlier, smaller terms. The grid shows labels up to 12.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
