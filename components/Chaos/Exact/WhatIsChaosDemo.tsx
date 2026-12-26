'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { coverage, examine, moveCrowd, newCrowd, suspect, SUSPECTS, type SuspectId } from '@/lib/chaos/exact';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, fmt, INK, label, LabeledSlider, line, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const COUNT = 600;
const MOST = 14;
const PACE = 1.1;
function history(id: SuspectId, from: number) {
  const s = suspect(id);
  const { uniform } = makeRng(5);
  const crowd = newCrowd(COUNT, from, 0.01);
  const rows = [crowd.slice()];
  for (let i = 0; i < MOST; i++) {
    moveCrowd(s, crowd, uniform);
    rows.push(crowd.slice());
  }
  return rows;
}
/** Six rules, three tests. */
export function WhatIsChaosDemo() {
  const [id, setId] = useState<SuspectId>('doubling');
  const [from, setFrom] = useState(0.3);
  const [running, setRunning] = useRunning();
  const [t, setT] = useState(7);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setT((v) => (v + dt * PACE > MOST + 2 ? 0 : v + dt * PACE)), running, box);
  const s = suspect(id);
  const rows = useMemo(() => history(id, from), [id, from]);
  const verdict = useMemo(() => examine(s), [s]);
  const now = Math.min(MOST, Math.floor(t));
  const crowd = rows[now];
  const spread = coverage(crowd);
  const tests = [
    { name: 'Exact', ask: 'the same start always gives the same path', ok: verdict.lawful },
    { name: 'Sensitive', ask: verdict.lawful ? `small gaps change by ×${fmt(verdict.stretch, 2)} a step` : 'no fixed rule, so nothing to compare', ok: verdict.lawful && verdict.stretch > 1.01 },
    { name: 'Mixing', ask: verdict.bounded ? 'a small crowd ends up everywhere' : 'the crowd runs off and never returns', ok: verdict.mixes },
  ];
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`A crowd of ${COUNT} close starts under the rule: ${s.rule}`}
          height={() => 330}
          draw={(ctx, w, h) => {
            const [left, right] = [14, w - 14];
            const X = (v: number) => left + v * (right - left);
            const rowH = (h - 58) / (MOST + 1);
            label(ctx, 'one line for each step, newest at the bottom', left, 14, INK.dim, 'left', SMALL);
            for (let i = 0; i <= MOST; i++) {
              const y = 30 + (i + 0.5) * rowH;
              line(ctx, left, y, right, y, INK.grid);
              if (i > now) continue;
              ctx.globalAlpha = i === now ? 1 : 0.4;
              ctx.fillStyle = i === now ? INK.one : INK.crowd;
              for (const v of rows[i]) if (v >= 0 && v <= 1) ctx.fillRect(X(v) - 0.8, y - rowH * 0.36, 1.6, rowH * 0.72);
              ctx.globalAlpha = 1;
            }
            for (const v of [0, 0.25, 0.5, 0.75, 1]) label(ctx, String(v), X(v), h - 12, INK.dim, v === 0 ? 'left' : v === 1 ? 'right' : 'center', SMALL);
            const away = crowd.filter((v) => v > 1).length;
            if (away) label(ctx, `${away} of ${COUNT} are past 1, still doubling →`, right, 30 + (now + 0.5) * rowH, INK.limit, 'right', SMALL);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Suspect" value={id} onValueChange={(v) => { setId(v); setT(0); }} options={SUSPECTS.map((q) => ({ value: q.id, label: q.name }))} />
        <p className="text-sm text-muted-foreground">Rule: {s.rule}. Step {now} of {MOST}.</p>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setT(0)} resetLabel="Start again" />
        <LabeledSlider label="Where the crowd starts" value={from} min={0.02} max={0.9} step={0.02} displayValue={fmt(from, 2)} onValueChange={(v) => { setFrom(v); setT(0); }} />
        <ul className="grid gap-2 sm:grid-cols-3">
          {tests.map((q) => (
            <li key={q.name} className={`rounded-lg border p-3 text-sm ${q.ok ? 'border-teal-500/50 bg-teal-500/10' : 'border-rose-500/50 bg-rose-500/10'}`}>
              <span className="font-medium">{q.ok ? '✓' : '✗'} {q.name}</span>
              <span className="block text-xs text-muted-foreground">{q.ask}</span>
            </li>
          ))}
        </ul>
        <Callout tone={verdict.chaotic ? undefined : 'teal'}>
          {verdict.chaotic
            ? `Passes all three: this is chaos. The crowd began in one hundredth of the line and now covers ${fmt(100 * spread, 0)}% of it, although no chance is involved.`
            : id === 'line'
              ? 'Sensitive, but not chaos. The gaps double at every step, yet nothing ever comes back, so the future is easy to describe: farther and farther out.'
              : id === 'turning'
                ? 'Exact and bounded, but gaps stay as they are. The crowd moves round as one block, and a forecast a million steps ahead is as good as the start.'
                : id === 'sinking'
                  ? 'Exact, and the opposite of sensitive: every start ends at 0.5. A bad measurement does no harm here.'
                  : 'The crowd goes everywhere, but by chance and not by a rule. Start twice from the same place and you get two different paths.'}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
