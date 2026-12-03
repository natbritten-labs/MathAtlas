'use client';

import { useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { cn } from '@/lib/utils';
import {
  PAIRS,
  PAIR_METHOD_NAMES,
  allProfiles,
  checkArrow,
  copelandWelfare,
  pairwiseWelfare,
  scoringWelfare,
  transitivityFailure,
  type PairMethod,
  type Relation,
  type WelfareFunction,
} from '@/lib/economics/social-choice/arrow';
import { permutations, type Ranking } from '@/lib/economics/social-choice/profiles';
import { CANDIDATE, SMALL_FONT, TINY_FONT, letter } from '../shared/palette';
import { CandidateChip, RankingChips } from '../shared/Chips';

/**
 * Design a way to turn three voters' rankings of A, B and C into a social
 * ranking, and the lab checks it against Arrow's conditions on all 216
 * possible profiles. The 216 profiles are drawn as six 6 × 6 grids: voter
 * 3's ballot picks the grid, voters 1 and 2 pick the row and column, and
 * each cell shows society's top choice, or glows rose where the rule fails
 * to give a ranking at all. Whatever you build, something breaks.
 */

const PERMS = permutations(3);
const PROFILES = allProfiles(3);
const METHODS = Object.keys(PAIR_METHOD_NAMES) as PairMethod[];
type Mode = 'pairwise' | 'scoring' | 'copeland';

const PRESETS: { name: string; mode: Mode; methods?: PairMethod[]; second?: number }[] = [
  { name: 'Majority on every pair', mode: 'pairwise', methods: ['majority', 'majority', 'majority'] },
  { name: 'Borda count', mode: 'scoring', second: 0.5 },
  { name: 'Plurality', mode: 'scoring', second: 0 },
  { name: 'Voter 1 decides everything', mode: 'pairwise', methods: ['voter1', 'voter1', 'voter1'] },
  { name: 'Only if unanimous', mode: 'pairwise', methods: ['unanimity', 'unanimity', 'unanimity'] },
  { name: 'Split the dictatorship', mode: 'pairwise', methods: ['voter1', 'voter1', 'voter2'] },
];

/** "A > B = C" for a transitive relation, otherwise a description of the failure. */
function relationLabel(R: Relation): string {
  const w = transitivityFailure(R);
  if (w) {
    const [a, b, c] = w;
    const rel = (x: number, y: number) => (R[x][y] === 1 ? '>' : '=');
    return `${letter(a)} ${rel(a, b)} ${letter(b)} ${rel(b, c)} ${letter(c)}, yet ${letter(c)} > ${letter(a)}`;
  }
  const score = [0, 1, 2].map((c) => R[c].reduce((s, v) => s + v, 0));
  const order = [0, 1, 2].sort((x, y) => score[y] - score[x] || x - y);
  return order.map((c, i) => (i === 0 ? letter(c) : `${R[order[i - 1]][c] === 0 ? ' = ' : ' > '}${letter(c)}`)).join('');
}

/** Society's unique top choice, −1 for a tie at the top, −2 when the relation is not transitive. */
function topChoice(R: Relation): number {
  if (transitivityFailure(R)) return -2;
  const tops = [0, 1, 2].filter((a) => [0, 1, 2].every((b) => a === b || R[a][b] >= 0));
  return tops.length === 1 ? tops[0] : -1;
}

export function ArrowLab() {
  const [mode, setMode] = useState<Mode>('pairwise');
  const [methods, setMethods] = useState<PairMethod[]>(['majority', 'majority', 'majority']);
  const [second, setSecond] = useState(0.5);
  const [picked, setPicked] = useState<Ranking[] | null>(null);
  const cellRef = useRef<{ x0: number; y0: number; cell: number; gap: number; perRow: number } | null>(null);

  const rule: WelfareFunction = useMemo(
    () => (mode === 'pairwise' ? pairwiseWelfare(methods) : mode === 'scoring' ? scoringWelfare(second) : copelandWelfare()),
    [mode, methods, second]
  );
  const report = useMemo(() => checkArrow(rule), [rule]);
  const outcomes = useMemo(() => PROFILES.map((p) => topChoice(rule(p))), [rule]);
  const failures = outcomes.filter((o) => o === -2).length;

  // profiles to outline: the current counterexample(s) and the one being inspected
  const marked = useMemo(() => {
    const list: Ranking[][] = [];
    if (!report.transitive.ok) list.push(report.transitive.profile!);
    if (!report.pareto.ok) list.push(report.pareto.profile!);
    if (!report.iia.ok) list.push(...report.iia.profiles!);
    return list;
  }, [report]);
  const indexOf = (p: Ranking[]) => p.reduce((k, r) => k * 6 + PERMS.findIndex((q) => q.join() === r.join()), 0);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const perRow = width >= 640 ? 6 : 3;
      const gap = 14;
      const rows = 6 / perRow;
      const cell = Math.floor(Math.min((width - 24 - gap * (perRow - 1)) / (perRow * 6), (height - 30 - rows * 22) / (rows * 6)));
      const block = cell * 6;
      const x0 = (width - (perRow * block + (perRow - 1) * gap)) / 2;
      const y0 = 26;
      cellRef.current = { x0, y0, cell, gap, perRow };
      const markedSet = new Set(marked.map(indexOf));
      const pickedIndex = picked ? indexOf(picked) : -1;
      for (let g = 0; g < 6; g++) {
        const bx = x0 + (g % perRow) * (block + gap);
        const by = y0 + Math.floor(g / perRow) * (block + 22);
        drawScreenText(ctx, `voter 3: ${PERMS[g].map(letter).join('')}`, bx, by - 14, { color: ECON.muted, font: TINY_FONT });
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 6; j++) {
            const k = i * 36 + j * 6 + g;
            const o = outcomes[k];
            const x = bx + j * cell;
            const y = by + i * cell;
            if (o === -2) {
              ctx.save();
              ctx.shadowColor = '#f43f5e';
              ctx.shadowBlur = 6;
              ctx.fillStyle = '#fb7185';
              ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
              ctx.restore();
            } else if (o === -1) {
              ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
              ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
            } else {
              ctx.fillStyle = CANDIDATE[o];
              ctx.globalAlpha = 0.7;
              ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
              ctx.globalAlpha = 1;
            }
            if (markedSet.has(k) || k === pickedIndex) {
              ctx.strokeStyle = k === pickedIndex ? '#f8fafc' : '#fde68a';
              ctx.lineWidth = 2;
              ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
            }
          }
      }
      drawScreenText(ctx, 'rows: voter 1 · columns: voter 2 · colour: society’s top choice · grey: tie at the top · rose: no ranking', width / 2, height - 6, {
        color: ECON.muted,
        align: 'center',
        baseline: 'bottom',
        font: SMALL_FONT,
      });
    },
    [outcomes, marked, picked]
  );

  const onCanvasClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = cellRef.current;
    if (!c) return;
    const [px, py] = pointerPos(e);
    const block = c.cell * 6;
    for (let g = 0; g < 6; g++) {
      const bx = c.x0 + (g % c.perRow) * (block + c.gap);
      const by = c.y0 + Math.floor(g / c.perRow) * (block + 22);
      if (px >= bx && px < bx + block && py >= by && py < by + block) {
        const i = Math.floor((py - by) / c.cell);
        const j = Math.floor((px - bx) / c.cell);
        setPicked([PERMS[i], PERMS[j], PERMS[g]]);
      }
    }
  };

  const apply = (p: (typeof PRESETS)[number]) => {
    setMode(p.mode);
    if (p.methods) setMethods(p.methods);
    if (p.second !== undefined) setSecond(p.second);
    setPicked(null);
  };

  const axioms: { key: string; name: string; ok: boolean; detail: React.ReactNode; show?: Ranking[] }[] = [
    {
      key: 't',
      name: 'Always gives a ranking',
      ok: report.transitive.ok,
      detail: report.transitive.ok ? 'Every profile produces a transitive social ranking.' : `Fails on ${failures} of 216 profiles, e.g. ${relationLabel(rule(report.transitive.profile!))}.`,
      show: report.transitive.profile,
    },
    {
      key: 'p',
      name: 'Respects unanimity',
      ok: report.pareto.ok,
      detail: report.pareto.ok
        ? 'Whenever all three voters prefer X to Y, so does society.'
        : `All voters prefer ${letter(report.pareto.pair![0])} to ${letter(report.pareto.pair![1])}, yet society does not.`,
      show: report.pareto.profile,
    },
    {
      key: 'i',
      name: 'Independent of irrelevant alternatives',
      ok: report.iia.ok,
      detail: report.iia.ok
        ? 'Society’s verdict on each pair depends only on how voters rank that pair.'
        : `Two profiles where every voter ranks ${letter(report.iia.pair![0])} and ${letter(report.iia.pair![1])} the same way get different social verdicts on them (outlined in gold).`,
      show: report.iia.profiles?.[0],
    },
    {
      key: 'd',
      name: 'No dictator',
      ok: report.nonDictatorship.ok,
      detail: report.nonDictatorship.ok ? 'No single voter always gets their way.' : `Voter ${report.nonDictatorship.dictator! + 1} is a dictator: society always copies them.`,
    },
  ];
  const broken = axioms.filter((a) => !a.ok).length;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block h-[300px] w-full cursor-pointer sm:h-[200px]"
        role="img"
        aria-label={`All 216 profiles of three voters. The rule fails to give a ranking on ${failures} of them. ${broken} of Arrow's four conditions fail.`}
        onPointerDown={onCanvasClick}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Kind of rule"
          options={[
            { value: 'pairwise', label: 'Decide each pair' },
            { value: 'scoring', label: 'Score positions' },
            { value: 'copeland', label: 'Count head-to-head wins' },
          ]}
          value={mode}
          onValueChange={(v) => {
            setMode(v);
            setPicked(null);
          }}
        />
        {mode === 'pairwise' && (
          <div className="grid gap-2 sm:grid-cols-3">
            {PAIRS.map(([a, b], k) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <span className="inline-flex shrink-0 items-center gap-1">
                  <CandidateChip c={a} className="h-5 w-5 text-[10px]" />
                  <span className="text-xs text-muted-foreground">vs</span>
                  <CandidateChip c={b} className="h-5 w-5 text-[10px]" />
                </span>
                <select
                  className="min-w-0 flex-1 rounded-md border bg-background px-2 py-1 text-sm"
                  value={methods[k]}
                  onChange={(e) => {
                    setMethods(methods.map((m, i) => (i === k ? (e.target.value as PairMethod) : m)));
                    setPicked(null);
                  }}
                  aria-label={`How to decide ${letter(a)} versus ${letter(b)}`}
                >
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m === 'first' ? `Always ${letter(a)}` : m === 'second' ? `Always ${letter(b)}` : PAIR_METHOD_NAMES[m]}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
        {mode === 'scoring' && (
          <LabeledSlider
            label="Points for second place (first gets 1, last 0)"
            value={second}
            displayValue={second === 0 ? '0 · plurality' : second === 0.5 ? '½ · Borda' : second === 1 ? '1 · anti-plurality' : second.toFixed(2)}
            min={0}
            max={1}
            step={0.05}
            onValueChange={(v) => {
              setSecond(v);
              setPicked(null);
            }}
          />
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          {axioms.map((a) => (
            <div key={a.key} className={cn('rounded-lg border p-3 text-sm', a.ok ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-rose-500/60 bg-rose-500/10')}>
              <div className="flex items-center gap-2 font-medium">
                {a.ok ? <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" /> : <X className="h-4 w-4 text-rose-400" aria-hidden="true" />}
                {a.name}
                <span className="sr-only">{a.ok ? 'passes' : 'fails'}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{a.detail}</p>
              {a.show && (
                <button type="button" className="mt-1 text-xs text-module hover:underline" onClick={() => setPicked(a.show!)}>
                  Inspect this profile
                </button>
              )}
            </div>
          ))}
        </div>
        {picked && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border p-3 text-sm">
            {picked.map((r, i) => (
              <span key={i} className="inline-flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Voter {i + 1}</span>
                <RankingChips ranking={r} />
              </span>
            ))}
            <span className="inline-flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Society</span>
              <span className="font-mono">{relationLabel(rule(picked))}</span>
            </span>
          </div>
        )}
        <DemoCallout tone={broken === 1 && !report.nonDictatorship.ok ? 'amber' : 'rose'}>
          {broken === 1 && !report.nonDictatorship.ok
            ? 'A perfect score on the first three conditions, and the only way to get it: hand all the power to one voter. That is Arrow’s theorem.'
            : broken === 1
              ? 'Only one condition breaks. Try to repair it without breaking another.'
              : `${broken} conditions break. Arrow proved that with three or more candidates, at least one always will, unless there is a dictator.`}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => apply(p)}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          Click any cell to inspect that profile. “Respects unanimity” is the weak Pareto condition: unanimous strict preference must give strict
          social preference. Social ties are allowed, but must themselves be transitive.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
