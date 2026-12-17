'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { stateName } from '@/lib/computation/automata';
import { ANBN, BRACKETS, DfaEnumeration, shortestMistake } from '@/lib/computation/finite-memory';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';
import { StateDiagram, circleLayout } from '../shared/StateDiagram';
import { INK } from '../shared/palette';

/**
 * Every DFA with n states (start state fixed, all arrows present) tested against aⁿbⁿ or balanced
 * brackets: 2 machines with one state, 64 with two, 5,832 with three and 1,048,576 with four. For
 * each machine the page finds the length of the shortest word it gets wrong, without listing words,
 * by pairing it with an exact counter. The four-state run takes a second or so of work, done in
 * slices between frames and paused while the demo is off screen.
 */

type LangId = 'anbn' | 'brackets';

const advance = (e: DfaEnumeration) => {
  e.advance(e.n === 4 ? 40 : 200);
  return e;
};
const running = (e: DfaEnumeration) => !e.done;

export function EveryDfaDemo({ maxStates = 4 }: { maxStates?: number }) {
  const [langId, setLangId] = useState<LangId>('anbn');
  const [n, setN] = useState(3);
  const lang = langId === 'anbn' ? ANBN : BRACKETS;
  const start = useMemo(() => new DfaEnumeration(n, lang), [n, lang]);
  const ref = useRef<HTMLDivElement>(null);
  const run = usePausableRun(ref, start, advance, running);
  // The enumeration object is updated in place; read its fields through the run.
  const { stats, total } = run;
  const done = run.done;
  const best = stats.best;
  const champion = best ? run.machine(best.table, best.mask) : null;
  const championMistake = champion ? shortestMistake(champion, lang) : null;
  const maxLen = Math.max(1, stats.histogram.reduce((m, c, i) => (c > 0 ? i : m), 0));
  const fraction = total === 0 ? 1 : stats.checked / total;

  const show = (w: string | null) => (w === null ? '–' : w === '' ? 'ε' : w);
  let callout: React.ReactNode;
  if (!done) callout = `Checked ${stats.checked.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} machines… Every one so far gets some word wrong.`;
  else
    callout = (
      <>
        All {total.toLocaleString('en-US')} machines with {n} state{n === 1 ? '' : 's'} checked: every one gets some word wrong
        {stats.survivors > 0 ? ` (${stats.survivors} not caught within the search length)` : ''}. The best of them is right on every word shorter than {best?.length}, and first fails
        on <strong style={{ color: INK.reject }}>{show(championMistake)}</strong>.{' '}
        {n < maxStates ? 'Add a state and see how far that gets.' : 'More states buy a little more length, never the whole language.'}
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="h-2 w-full overflow-hidden rounded" style={{ background: INK.panelLight }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fraction * 100)} aria-label="Machines checked">
          <div className="h-full" style={{ width: `${(fraction * 100).toFixed(1)}%`, background: done ? INK.accept : INK.open }} />
        </div>
        <PixelSvg height={180} label={`How many ${n}-state machines first fail at each word length`}>
          {(w, h) => {
            const m = { left: 64, right: 8, top: 10, bottom: 30 };
            const lens = Math.max(maxLen + 1, 5);
            const slot = (w - m.left - m.right) / lens;
            const top = Math.max(1, ...stats.histogram);
            const y = (v: number) => m.top + (h - m.top - m.bottom) * (1 - Math.log10(1 + v) / Math.log10(1 + top));
            return (
              <>
                {[0, top].map((t) => (
                  <g key={t}>
                    <line x1={m.left} x2={w - m.right} y1={y(t)} y2={y(t)} stroke={INK.grid} />
                    <text x={m.left - 5} y={y(t) + 4} textAnchor="end" fontSize={FONT.tick} fill={INK.dim}>
                      {t.toLocaleString('en-US')}
                    </text>
                  </g>
                ))}
                {Array.from({ length: lens }, (_, k) => {
                  const c = stats.histogram[k] ?? 0;
                  return (
                    <g key={k}>
                      {c > 0 && <rect x={m.left + slot * k + slot * 0.18} y={y(c)} width={slot * 0.64} height={y(0) - y(c)} fill={k === best?.length ? INK.reject : INK.machine} opacity={0.8} />}
                      <text x={m.left + slot * (k + 0.5)} y={h - m.bottom + 14} textAnchor="middle" fontSize={FONT.tick} fill={INK.dim}>
                        {k}
                      </text>
                    </g>
                  );
                })}
                <text x={m.left + (w - m.left - m.right) / 2} y={h - 3} textAnchor="middle" fontSize={FONT.label} fill={INK.dim}>
                  length of the first word it gets wrong
                </text>
              </>
            );
          }}
        </PixelSvg>
        {champion && (
          <>
            <div className="text-xs" style={{ color: INK.dim }}>
              {done ? 'The champion' : 'The best so far'}: correct on every word shorter than {best?.length}
            </div>
            <StateDiagram
              states={(n === 1 ? [{ x: 0.5, y: 0.5 }] : circleLayout(n)).map((p, q) => ({ ...p, label: stateName(champion, q), accepting: champion.accepting[q] }))}
              edges={champion.edges.map((e) => ({ from: e.from, to: e.to, label: e.symbol }))}
              start={0}
              label={`Best ${n}-state machine for ${lang.name}`}
              aspect={0.5}
              minHeight={200}
            />
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup<LangId>
          aria-label="Language"
          value={langId}
          onValueChange={setLangId}
          options={[
            { value: 'anbn', label: 'aⁿbⁿ' },
            { value: 'brackets', label: 'Balanced brackets' },
          ]}
        />
        <OptionGroup<number>
          aria-label="Number of states"
          value={n}
          onValueChange={setN}
          options={Array.from({ length: maxStates }, (_, k) => ({ value: k + 1, label: `${k + 1} state${k ? 's' : ''}` }))}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={total.toLocaleString('en-US')} label={`machines with ${n} state${n === 1 ? '' : 's'}`} />
          <DemoStat value={stats.checked.toLocaleString('en-US')} label="checked" />
          <DemoStat value={done ? stats.survivors.toLocaleString('en-US') : '…'} label="never wrong" tone={done && stats.survivors === 0 ? 'rose' : undefined} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Machines are counted with the start state fixed and every arrow present: n<sup>2n</sup> ways to draw the arrows times 2<sup>n</sup> choices of accepting states. The bars use a
          logarithmic scale; the rose bar is the champions’ length.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
