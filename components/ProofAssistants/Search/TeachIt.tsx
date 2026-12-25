'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { LOGIC_GOALS, NUMBER_GOALS, TOOLBOX } from '@/lib/proof-assistants/exercises';
import { Position } from '@/lib/proof-assistants/game';
import { type Habits, learn, proveAll } from '@/lib/proof-assistants/search';
import { arithmeticKernel } from '@/lib/proof-assistants/session';
import { Board, Box, Caption, Key, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const LIMIT = 1000;
const GOALS = [...LOGIC_GOALS, ...NUMBER_GOALS].filter((g) => g.id !== 'even');
const OWN: Record<string, string> = { zero: 'zero_add', succ: 'succ_add', comm: 'add_comm', assoc: 'add_assoc', zeromul: 'zero_mul' };
const attempt = (id: string, habits?: Habits) => {
  const g = GOALS.find((x) => x.id === id)!;
  const r = proveAll(Position.start(g.goal, arithmeticKernel()), { lemmas: TOOLBOX.filter((l) => l !== OWN[id]), habits, limit: LIMIT });
  return { tried: r.tried, ok: r.found !== null };
};
let untaught: Record<string, ReturnType<typeof attempt>> | null = null;

export function TeachIt() {
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set(['swap', 'chain', 'zero']));
  const { habits, rows } = useMemo(() => {
    const habits = learn(GOALS.filter((g) => shown.has(g.id)).map((g) => ({ start: Position.start(g.goal, arithmeticKernel()), moves: g.solution })));
    const before = (untaught ??= Object.fromEntries(GOALS.map((g) => [g.id, attempt(g.id)])));
    return { habits, rows: GOALS.map((g) => ({ ...g, before: before[g.id], after: shown.size ? attempt(g.id, habits) : before[g.id] })) };
  }, [shown]);
  const fresh = rows.filter((r) => !shown.has(r.id));
  const sum = (f: 'before' | 'after') => fresh.reduce((s, r) => s + r[f].tried, 0);
  const [before, after] = [sum('before'), sum('after')];
  const solved = (f: 'before' | 'after') => fresh.filter((r) => r[f].ok).length;
  const flip = (id: string) => {
    const next = new Set(shown);
    if (!next.delete(id)) next.add(id);
    setShown(next);
  };
  const width = (n: number) => `${(100 * Math.log10(Math.max(1.2, n))) / Math.log10(1.6 * LIMIT)}%`;
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.type} title="Habits: moves seen for each kind of goal">
          {habits.size === 0 ? <p className="text-xs" style={{ color: INK.dim }}>None. Every move looks equally good to it.</p> : (
            <dl className="grid gap-x-3 gap-y-1 text-xs sm:grid-cols-[7rem_1fr]">
              {[...habits].map(([kind, row]) => (
                <React.Fragment key={kind}>
                  <dt style={{ color: INK.goal }}>{kind}</dt>
                  <dd className="flex flex-wrap gap-1.5">{[...row].sort((a, b) => b[1] - a[1]).map(([m, n]) => <span key={m} className="rounded px-1.5 font-mono" style={{ background: `rgba(196, 181, 253, ${Math.min(0.5, 0.1 + n * 0.05)})` }}>{m} ×{n}</span>)}</dd>
                </React.Fragment>
              ))}
            </dl>
          )}
        </Box>
        <Caption>Moves tried before a proof was found. Ten times as many moves always adds the same length</Caption>
        <ul className="space-y-1.5">
          {rows.map((r) => (
            <li key={r.id} className="grid grid-cols-[7.5rem_1fr] items-center gap-2 text-xs sm:grid-cols-[11rem_1fr]" style={{ opacity: shown.has(r.id) ? 0.55 : 1 }}>
              <span className="leading-tight">{shown.has(r.id) ? '★ ' : ''}{r.title}</span>
              <span className="space-y-0.5">
                {([['before', INK.slate], ['after', INK.good]] as const).map(([k, colour]) => (
                  <span key={k} className="flex items-center gap-1.5">
                    <span className="h-2 shrink-0 rounded-sm" style={{ width: `calc((100% - 4.5rem) * ${parseFloat(width(r[k].tried)) / 100})`, background: r[k].ok ? colour : INK.bad }} />
                    <span className="font-mono text-[11px] tabular-nums leading-none" style={{ color: r[k].ok ? INK.dim : INK.bad }}>{r[k].ok ? r[k].tried : 'gave up'}</span>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
        <Key items={[[INK.slate, 'without habits'], [INK.good, 'with the habits above'], [INK.bad, `gave up near ${LIMIT} moves`]]} />
      </Board>
      <DemoControls>
        <p className="text-xs text-muted-foreground">Solved examples it may learn from (★)</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Examples to learn from">
          {GOALS.map((g) => <ToggleButton key={g.id} pressed={shown.has(g.id)} onPressedChange={() => flip(g.id)}>{g.title}</ToggleButton>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setShown(new Set(GOALS.map((g) => g.id)))}>All of them</ActionButton>
          <ActionButton onClick={() => setShown(new Set(LOGIC_GOALS.map((g) => g.id)))}>Only the logic</ActionButton>
          <ActionButton onClick={() => setShown(new Set())}>None</ActionButton>
        </div>
        <DemoCallout tone={!shown.size || !fresh.length ? 'amber' : after < before ? 'emerald' : 'rose'}>
          {!shown.size ? 'Without examples it tries everything in turn. Give it a few solved ones.'
            : !fresh.length ? 'It has seen the answer to every goal, so this no longer tells you anything. To test a learner, keep some problems back.'
              : `On the ${plural(fresh.length, 'goal')} it has not seen: ${after.toLocaleString('en-US')} moves in place of ${before.toLocaleString('en-US')}, and ${solved('after')} proved in place of ${solved('before')}. ${after < before ? 'Counting which moves people make is already a help.' : 'These examples taught it the wrong habits for the rest.'}`}
        </DemoCallout>
        <DemoNote>It learns nothing but these counts. Learning cannot make it unsound, because the kernel still judges every proof. The lemma that is the goal itself has been taken away from it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
