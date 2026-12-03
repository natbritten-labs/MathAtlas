'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { cn } from '@/lib/utils';
import { permutations, type Profile, type Ranking } from '@/lib/economics/social-choice/profiles';
import { RANKED_RULES, RULE_NAMES } from '@/lib/economics/social-choice/rules';
import { singleVoterManipulation, type WinnerRule } from '@/lib/economics/social-choice/manipulation';
import { SMALL_FONT, letter } from '../shared/palette';
import { CandidateChip, RankingChips } from '../shared/Chips';

/**
 * The Gibbard–Satterthwaite theorem, checked by brute force. For every
 * possible profile of n voters ranking A, B and C, can some voter get a
 * better result by lying? Each tile is one profile, glowing where a lie
 * pays. Every rule that can elect any of the three candidates has glowing
 * tiles, except the dictatorship. A rule that only ever chooses between A
 * and B by majority is strategy-proof, because it has just two outcomes.
 */

type RuleKey = 'plurality' | 'irv' | 'borda' | 'condorcet' | 'dictator' | 'twoWay';
const RULES: Record<RuleKey, { name: string; f: WinnerRule }> = {
  plurality: { name: RULE_NAMES.plurality, f: RANKED_RULES.plurality },
  irv: { name: RULE_NAMES.irv, f: RANKED_RULES.irv },
  borda: { name: RULE_NAMES.borda, f: RANKED_RULES.borda },
  condorcet: { name: RULE_NAMES.condorcet, f: RANKED_RULES.condorcet },
  dictator: { name: 'Voter 1 dictates', f: (p: Profile) => p.ballots[0][0] },
  twoWay: {
    name: 'A or B by majority',
    f: (p: Profile) => (p.ballots.filter((r) => r.indexOf(0) < r.indexOf(1)).length * 2 > p.ballots.length ? 0 : 1),
  },
};
const KEYS = Object.keys(RULES) as RuleKey[];
const PERMS = permutations(3);
const BUDGET_MS = 10;

function profileAt(index: number, n: number): Ranking[] {
  const out: Ranking[] = [];
  for (let v = n - 1; v >= 0; v--) {
    out[v] = PERMS[index % 6];
    index = Math.floor(index / 6);
  }
  return out;
}

export function ManipulabilityAtlas() {
  const [n, setN] = useState(3);
  const [rule, setRule] = useState<RuleKey>('borda');
  const [picked, setPicked] = useState<number | null>(null);
  const [, setTick] = useState(0);
  const total = 6 ** n;
  // per voter count: per rule, a flag per profile (0 unknown, 1 safe, 2 manipulable), and progress
  const store = useRef(new Map<number, { flags: Record<RuleKey, Uint8Array>; done: number }>());
  if (!store.current.has(n)) store.current.set(n, { flags: Object.fromEntries(KEYS.map((k) => [k, new Uint8Array(total)])) as Record<RuleKey, Uint8Array>, done: 0 });
  const data = store.current.get(n)!;
  const geo = useRef<{ x0: number; y0: number; cell: number; cols: number } | null>(null);

  useEffect(() => {
    let id = 0;
    const tick = () => {
      const t0 = performance.now();
      while (data.done < total && performance.now() - t0 < BUDGET_MS) {
        const voters = profileAt(data.done, n);
        for (const k of KEYS) data.flags[k][data.done] = singleVoterManipulation(RULES[k].f, voters) ? 2 : 1;
        data.done++;
      }
      setTick((t) => t + 1);
      if (data.done < total) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [n, data, total]);

  const rates = KEYS.map((k) => {
    let bad = 0;
    for (let i = 0; i < data.done; i++) if (data.flags[k][i] === 2) bad++;
    return data.done ? bad / data.done : 0;
  });

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const cols = Math.ceil(Math.sqrt((total * width) / height));
      const rows = Math.ceil(total / cols);
      const cell = Math.max(1, Math.min((width - 16) / cols, (height - 28) / rows));
      const x0 = (width - cols * cell) / 2;
      const y0 = 6;
      geo.current = { x0, y0, cell, cols };
      const flags = data.flags[rule];
      const pad = cell > 4 ? 0.6 : 0;
      for (let i = 0; i < total; i++) {
        const f = flags[i];
        if (!f) continue;
        const x = x0 + (i % cols) * cell;
        const y = y0 + Math.floor(i / cols) * cell;
        ctx.fillStyle = f === 2 ? '#fb7185' : 'rgba(129, 140, 248, 0.18)';
        ctx.fillRect(x + pad, y + pad, cell - 2 * pad, cell - 2 * pad);
      }
      if (picked !== null && picked < total) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.strokeRect(x0 + (picked % cols) * cell - 1, y0 + Math.floor(picked / cols) * cell - 1, cell + 2, cell + 2);
      }
      drawScreenText(ctx, `${total.toLocaleString('en-US')} profiles of ${n} voters · rose: some voter gains by lying · click a tile`, width / 2, height - 6, {
        color: ECON.muted,
        align: 'center',
        baseline: 'bottom',
        font: SMALL_FONT,
      });
    },
    [n, rule, picked, data.done]
  );

  const detail = useMemo(() => {
    if (picked === null || picked >= total) return null;
    const voters = profileAt(picked, n);
    const f = RULES[rule].f;
    const winner = f({ m: 3, ballots: voters, counts: voters.map(() => 1) });
    return { voters, winner, lie: singleVoterManipulation(f, voters) };
  }, [picked, n, rule, total]);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block h-[320px] w-full cursor-pointer"
        role="img"
        aria-label={`${RULES[rule].name}: ${(rates[KEYS.indexOf(rule)] * 100).toFixed(1)} percent of profiles of ${n} voters are manipulable by a single voter.`}
        onPointerDown={(e) => {
          const g = geo.current;
          if (!g) return;
          const [px, py] = pointerPos(e);
          const i = Math.floor((py - g.y0) / g.cell) * g.cols + Math.floor((px - g.x0) / g.cell);
          if (px >= g.x0 && px < g.x0 + g.cols * g.cell && i >= 0 && i < total) setPicked(i);
        }}
      />
      <DemoControls>
        <div className="grid gap-1.5" role="group" aria-label="Rules">
          {KEYS.map((k, i) => (
            <button
              key={k}
              type="button"
              onClick={() => setRule(k)}
              aria-pressed={rule === k}
              className={cn('flex items-center gap-3 rounded-md px-2 py-1 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', rule === k ? 'bg-primary/15' : 'hover:bg-muted/40')}
            >
              <span className="w-44 shrink-0">{RULES[k].name}</span>
              <span className="relative h-3 flex-1 overflow-hidden rounded bg-muted/40">
                <span className="absolute inset-y-0 left-0 rounded bg-rose-400 transition-[width] duration-300" style={{ width: `${rates[i] * 100}%` }} />
              </span>
              <span className="w-14 text-right font-mono text-xs tabular-nums">{(rates[i] * 100).toFixed(1)}%</span>
            </button>
          ))}
        </div>
        <OptionGroup aria-label="Number of voters" options={[3, 4, 5].map((v) => ({ value: v, label: `${v} voters` }))} value={n} onValueChange={(v) => { setN(v); setPicked(null); }} />
        {detail && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border p-3 text-sm">
            {detail.voters.map((r, i) => (
              <span key={i} className={cn('inline-flex items-center gap-2', detail.lie?.voter === i && 'rounded bg-rose-500/15 px-1')}>
                <span className="text-xs text-muted-foreground">Voter {i + 1}</span>
                <RankingChips ranking={r} />
              </span>
            ))}
            <span className="inline-flex items-center gap-1">
              <span className="text-xs text-muted-foreground">elects</span> <CandidateChip c={detail.winner} />
            </span>
            {detail.lie ? (
              <span className="inline-flex flex-wrap items-center gap-1 text-xs">
                Voter {detail.lie.voter + 1} can cast <RankingChips ranking={detail.lie.ballot} /> and elect <CandidateChip c={detail.lie.winner} />, whom
                they prefer to {letter(detail.winner)}.
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">No single voter can do better by lying here.</span>
            )}
          </div>
        )}
        <DemoCallout>
          {data.done < total ? `Checking every profile… ${Math.round((100 * data.done) / total)}% done. ` : ''}
          Only two rules never reward a lie: the dictatorship, and the rule that only ever picks between A and B. Gibbard and Satterthwaite proved
          that this is no accident. With three or more possible winners, every deterministic rule is either a dictatorship or manipulable.
        </DemoCallout>
        <DemoNote>
          A profile counts as manipulable if at least one voter, with the others voting honestly, can cast a different ranking and elect someone
          they truly prefer. Ties go to the earlier letter, which matters most with an even number of voters.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
