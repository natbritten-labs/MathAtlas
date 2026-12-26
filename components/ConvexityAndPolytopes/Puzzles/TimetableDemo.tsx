'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { balanceTable, mixture } from '@/lib/polytopes/puzzles';
import { random } from '@/lib/polytopes/vec';
import { Callout, HUES, INK, label, LabeledSlider, plural, SMALL, Stage } from '../shared/kit';

const JOBS = ['P', 'Q', 'R', 'S', 'T'];
const PEOPLE = ['Ada', 'Ben', 'Cleo', 'Dan', 'Eve'];
const loose = (n: number, seed: number) => {
  const rnd = random(seed * 131 + n);
  return Array.from({ length: n }, () => Array.from({ length: n }, () => (rnd() < 0.15 ? 0 : Math.ceil(9 * rnd()))));
};
const share = (v: number) => (v < 0.0005 ? '0%' : v < 0.01 ? '<1%' : `${Math.round(100 * v)}%`);
/** Shares of work turned into a timetable in which nobody is in two places: Birkhoff's theorem. */
export function TimetableDemo() {
  const [n, setN] = useState(4);
  const [wish, setWish] = useState(() => loose(4, 3));
  const [seed, setSeed] = useState(3);
  const [cell, setCell] = useState<[number, number]>([0, 0]);
  const table = useMemo(() => balanceTable(wish), [wish]);
  const plan = useMemo(() => mixture(table, 1e-4).sort((a, b) => b.share - a.share), [table]);
  const [show, setShow] = useState(0);
  const at = Math.min(show, plan.length - 1);
  const whole = plan.reduce((s, p) => s + p.share, 0);
  const again = (size: number, s: number) => {
    setN(size);
    setSeed(s);
    setWish(loose(size, s));
    setCell([0, 0]);
    setShow(0);
  };
  const [i0, j0] = cell;
  return (
    <DemoFrame>
      <div className="bg-[#0a0a1a] p-3 sm:p-4">
        <p className="mb-2 text-xs font-medium" style={{ color: INK.shape }}>The shares: every row and every column adds up to one week</p>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `3rem repeat(${n}, minmax(0, 1fr))` }} role="group" aria-label="Shares of work">
          <span />
          {JOBS.slice(0, n).map((j, k) => <span key={j} className="text-center text-xs font-semibold" style={{ color: HUES[k] }}>{j}</span>)}
          {table.map((r, i) => [
            <span key={i} className="self-center text-xs text-slate-300">{PEOPLE[i]}</span>,
            ...r.map((v, j) => {
              const on = plan[at]?.to[i] === j;
              const held = i === i0 && j === j0;
              return (
                <button key={`${i}${j}`} type="button" aria-pressed={held} aria-label={`${PEOPLE[i]}, job ${JOBS[j]}: ${share(v)}`} onClick={() => setCell([i, j])} className="relative h-11 overflow-hidden rounded-md border font-mono text-sm text-slate-100" style={{ borderColor: held ? '#f8fafc' : on ? HUES[j] : 'rgba(148,163,184,0.25)', borderWidth: held || on ? 2 : 1 }}>
                  <span aria-hidden className="absolute inset-x-0 bottom-0" style={{ height: `${100 * v}%`, background: HUES[j], opacity: 0.38 }} />
                  <span className="relative">{share(v)}</span>
                </button>
              );
            }),
          ])}
        </div>
      </div>
      <Stage
        label="A timetable: a row for each person, time to the right, the colour of a stretch is the job"
        height={() => 62 + 34 * n}
        draw={(ctx, w) => {
          const [left, right, top, row] = [52, w - 12, 40, 34];
          label(ctx, 'One week, from start to end', 12, 16, INK.answer, 'left', SMALL);
          let x = left;
          plan.forEach((p, k) => {
            const wide = ((right - left) * p.share) / whole;
            p.to.forEach((j, i) => {
              ctx.fillStyle = HUES[j];
              ctx.globalAlpha = k === at ? 1 : 0.55;
              ctx.fillRect(x + 0.5, top + i * row, Math.max(0.5, wide - 1), row - 6);
              ctx.globalAlpha = 1;
              if (wide > 16) {
                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 13px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(JOBS[j], x + wide / 2, top + i * row + (row - 6) / 2 + 0.5);
              }
            });
            if (k === at) {
              ctx.strokeStyle = INK.law;
              ctx.lineWidth = 2;
              ctx.strokeRect(x, top - 4, Math.max(2, wide), row * n + 2);
            }
            x += wide;
          });
          for (let i = 0; i < n; i++) label(ctx, PEOPLE[i], 12, top + i * row + (row - 6) / 2, INK.text, 'left', SMALL);
        }}
      />
      <DemoControls>
        <LabeledSlider label={`What ${PEOPLE[i0]} would like of job ${JOBS[j0]}`} value={wish[i0][j0]} min={0} max={20} onValueChange={(v) => setWish(wish.map((r, i) => r.map((u, j) => (i === i0 && j === j0 ? v : u))))} />
        <LabeledSlider label="Look at one stretch of the week" value={at + 1} min={1} max={Math.max(2, plan.length)} displayValue={`${at + 1} of ${plan.length}`} onValueChange={(v) => setShow(v - 1)} />
        <OptionGroup aria-label="Size" value={n} onValueChange={(v) => again(v, seed)} options={[3, 4, 5].map((v) => ({ value: v, label: `${v} people, ${v} jobs` }))} />
        <ActionButton onClick={() => again(n, (seed % 900) + 1)}>Other wishes</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={plan.length} label="stretches in this timetable" />
          <DemoStat value={(n - 1) ** 2 + 1} label="stretches needed at most" />
          <DemoStat value={[1, 1, 2, 6, 24, 120][n]} label="corners: plain assignments" />
        </div>
        <Callout>
          {plan.length === 1
            ? 'The wishes have led to a corner: everybody does one job all week.'
            : `The table has become a timetable of ${plural(plan.length, 'stretch', 'stretches')}. In each of them everybody has one job and every job has one person. The marked stretch takes ${share(plan[at].share / whole)} of the week.`}
        </Callout>
        <DemoNote>The wishes are scaled, rows and columns in turn, until everything adds up. A wish of 0 counts as next to nothing, not as a ban. Stretches shorter than a ten-thousandth of the week are left out.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
