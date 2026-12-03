'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  BERKELEY_STRATA,
  applicationShares,
  blendShares,
  isReversal,
  pooledCell,
  rate,
  standardisedRate,
  strataFavouring,
  vectorChain,
  type GroupKey,
  type Stratum,
} from '@/lib/statistics/causation';
import { GROUP, INK, disc, drawAxes, label, makePlot, useAnimationLoop, useCanvas, type Plot } from '../shared/canvas';
import { count, lerp, line, percent, signed, withAlpha } from './shared';

/**
 * The 1973 Berkeley admissions, three ways: bars that split from the pooled
 * rates into six departments, columns whose width is who applied where, and
 * the vector picture. A slider moves one sex's applications onto the other's
 * mix of departments. Below, a two-by-two-by-two table the reader can edit.
 */

type View = 'bars' | 'mosaic' | 'vectors';

const HEIGHT = 380;
const SANDBOX_HEIGHT = 270;
const SPLIT_SECONDS = 1.1;
const GROUPS: GroupKey[] = ['first', 'second'];
const COLOUR: Record<GroupKey, string> = { first: GROUP.a, second: GROUP.b };
const NAME: Record<GroupKey, string> = { first: 'men', second: 'women' };
const OTHER: Record<GroupKey, GroupKey> = { first: 'second', second: 'first' };

const ease = (t: number) => t * t * (3 - 2 * t);

interface Chain {
  points: [number, number][];
  colour: string;
  name: string;
  steps: string[];
  /** Which side of the chain the step letters sit on. */
  side: -1 | 1;
}

/** Vector chains on a plot of (number in the group, number of successes). */
function drawChains(ctx: CanvasRenderingContext2D, plot: Plot, chains: Chain[]) {
  for (const chain of chains) {
    const px = chain.points.map(([x, y]) => [plot.x(x), plot.y(y)] as const);
    const end = px[px.length - 1];
    line(ctx, px[0][0], px[0][1], end[0], end[1], withAlpha(chain.colour, 0.75), 1.5);
    ctx.save();
    ctx.strokeStyle = chain.colour;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    px.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.restore();
    px.forEach(([x, y]) => disc(ctx, x, y, 3, chain.colour));
    for (let k = 0; k + 1 < px.length; k++) {
      const dx = px[k + 1][0] - px[k][0];
      const dy = px[k + 1][1] - px[k][1];
      const length = Math.hypot(dx, dy);
      if (length < 16) continue;
      // offset along the normal to the segment
      const mx = (px[k][0] + px[k + 1][0]) / 2 + (chain.side * 10 * dy) / length;
      const my = (px[k][1] + px[k + 1][1]) / 2 - (chain.side * 10 * dx) / length;
      label(ctx, chain.steps[k], mx, my, chain.colour, 'center');
    }
    const last = chain.points[chain.points.length - 1];
    label(ctx, `${chain.name} ${percent(last[1] / last[0])}`, end[0] - 6, end[1] - 13, chain.colour, 'right');
  }
}

interface SandboxCell {
  total: number;
  pct: number;
}

// Made-up numbers: treatment 1 does better in both kinds of case and worse overall.
const SANDBOX_START: SandboxCell[] = [
  { total: 20, pct: 90 },
  { total: 80, pct: 80 },
  { total: 80, pct: 30 },
  { total: 20, pct: 20 },
];
const SANDBOX_STRATA = ['mild cases', 'severe cases'];
const SANDBOX_GROUPS: Record<GroupKey, string> = { first: 'Treatment 1', second: 'Treatment 2' };

export function SimpsonsParadox() {
  const [view, setView] = useState<View>('bars');
  const [split, setSplit] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mover, setMover] = useState<GroupKey>('second');
  const [moved, setMoved] = useState(0);
  const [cells, setCells] = useState<SandboxCell[]>(SANDBOX_START);

  const target = split ? 1 : 0;
  useAnimationLoop((dt) => {
    setProgress((p) => {
      const step = dt / SPLIT_SECONDS;
      return target > p ? Math.min(target, p + step) : Math.max(target, p - step);
    });
  }, progress !== target);

  // --- the Berkeley table, with one sex's applications moved part-way to the other's mix ---
  const model = useMemo(() => {
    const own = {
      first: applicationShares(BERKELEY_STRATA, 'first'),
      second: applicationShares(BERKELEY_STRATA, 'second'),
    };
    const shares = { ...own, [mover]: blendShares(own[mover], own[OTHER[mover]], moved) } as Record<GroupKey, number[]>;
    const pooled = {
      first: standardisedRate(BERKELEY_STRATA, 'first', shares.first),
      second: standardisedRate(BERKELEY_STRATA, 'second', shares.second),
    };
    const chains = {
      first: vectorChain(BERKELEY_STRATA, 'first', shares.first),
      second: vectorChain(BERKELEY_STRATA, 'second', shares.second),
    };
    return { shares, pooled, chains };
  }, [mover, moved]);

  const actual = { first: pooledCell(BERKELEY_STRATA, 'first'), second: pooledCell(BERKELEY_STRATA, 'second') };
  const lead = useMemo(() => strataFavouring(BERKELEY_STRATA), []);
  const gap = model.pooled.first - model.pooled.second;
  const actualGap = rate(actual.first) - rate(actual.second);

  const mainRef = useCanvas(
    (ctx, width) => {
      const narrow = width < 520;
      const wide = width >= 640;
      const K = BERKELEY_STRATA.length;

      if (view === 'bars') {
        const e = ease(progress);
        const plot = makePlot(width, HEIGHT, [0, 1], [0, 1], { left: 46, right: 12, top: 30, bottom: 48 });
        drawAxes(ctx, plot, [], [0, 0.2, 0.4, 0.6, 0.8, 1], {
          yLabel: 'share of applicants admitted',
          fmtY: (v) => `${Math.round(100 * v)}%`,
        });
        const slot = plot.width / K;
        GROUPS.forEach((g, gi) => {
          const regionX = plot.left + plot.width * (gi === 0 ? 0.1 : 0.56);
          const regionW = plot.width * 0.34;
          let cum = 0;
          BERKELEY_STRATA.forEach((s, k) => {
            const share = model.shares[g][k];
            const x = lerp(regionX + cum * regionW, plot.left + slot * (k + (gi === 0 ? 0.1 : 0.52)), e);
            const w = lerp(share * regionW, slot * 0.38, e);
            const h = lerp(model.pooled[g], rate(s[g]), e);
            cum += share;
            const top = plot.y(h);
            ctx.fillStyle = withAlpha(COLOUR[g], 0.85);
            ctx.fillRect(x, top, Math.max(1, w - (e > 0.02 ? 0 : 0.75)), plot.y(0) - top);
            if (e < 0.2 && w > 14) label(ctx, s.name, x + w / 2, plot.y(0) - 10, INK.text, 'center');
            if (e > 0.75) {
              const ahead = rate(s[g]) > rate(s[OTHER[g]]);
              label(
                ctx,
                `${Math.round(100 * rate(s[g]))}${narrow ? '' : '%'}`,
                x + w / 2,
                top - 9,
                ahead ? INK.text : INK.dim,
                'center',
                narrow ? '10px ui-sans-serif, system-ui, sans-serif' : undefined,
              );
            }
          });
          if (e < 0.25) {
            const moving = moved > 0 && g === mover;
            label(
              ctx,
              `${NAME[g]} ${percent(model.pooled[g])}`,
              regionX + regionW / 2,
              plot.y(model.pooled[g]) - 24,
              COLOUR[g],
              'center',
            );
            label(
              ctx,
              moving ? 'own rates, moved applications' : `${count(actual[g].successes)} of ${count(actual[g].total)}`,
              regionX + regionW / 2,
              plot.y(model.pooled[g]) - 9,
              INK.dim,
              'center',
            );
            if (moving) {
              const y = plot.y(rate(actual[g]));
              line(ctx, regionX, y, regionX + regionW, y, INK.truth, 1.5);
            }
          }
        });
        if (e > 0.75) {
          BERKELEY_STRATA.forEach((s, k) => {
            const cx = plot.left + slot * (k + 0.5);
            label(ctx, s.name, cx, plot.y(0) + 13, INK.text, 'center');
            if (wide) label(ctx, `${s.first.total} m, ${s.second.total} w`, cx, plot.y(0) + 30, INK.dim, 'center');
          });
          GROUPS.forEach((g, gi) => {
            const y = plot.y(model.pooled[g]);
            line(ctx, plot.left, y, plot.left + plot.width, y, withAlpha(COLOUR[g], 0.8), 1.25);
            label(
              ctx,
              `${NAME[g]} overall ${percent(model.pooled[g])}`,
              plot.left + plot.width - 6,
              y + (gi === 0 ? -9 : 10),
              COLOUR[g],
              'right',
            );
          });
          if (!wide) label(ctx, 'department', plot.left + plot.width / 2, plot.y(0) + 30, INK.dim, 'center');
        } else if (e < 0.25) {
          label(ctx, 'all six departments together', plot.left + plot.width / 2, plot.y(0) + 16, INK.dim, 'center');
        }
        return;
      }

      if (view === 'mosaic') {
        const left = 46;
        const right = 12;
        const w = width - left - right;
        const bandH = (HEIGHT - 124) / 2;
        GROUPS.forEach((g, gi) => {
          const top = 32 + gi * (bandH + 46);
          const bottom = top + bandH;
          label(
            ctx,
            `${NAME[g] === 'men' ? 'Men' : 'Women'}: ${count(actual[g].total)} applicants, ${percent(model.pooled[g])} admitted`,
            left,
            top - 14,
            COLOUR[g],
          );
          for (const tick of [0, 0.5, 1]) {
            label(ctx, `${Math.round(100 * tick)}%`, left - 6, bottom - tick * bandH, INK.dim, 'right');
          }
          let cum = 0;
          BERKELEY_STRATA.forEach((s, k) => {
            const share = model.shares[g][k];
            const x0 = left + cum * w;
            const cw = share * w;
            cum += share;
            const r = rate(s[g]);
            ctx.fillStyle = withAlpha(COLOUR[g], 0.12);
            ctx.fillRect(x0, top, cw, bandH);
            ctx.fillStyle = withAlpha(COLOUR[g], 0.85);
            ctx.fillRect(x0, bottom - r * bandH, cw, r * bandH);
            ctx.strokeStyle = INK.background;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x0, top, cw, bandH);
            if (cw > 13) label(ctx, s.name, x0 + cw / 2, top + 11, INK.text, 'center');
            if (cw > 32) label(ctx, `${Math.round(100 * r)}%`, x0 + cw / 2, bottom - r * bandH - 9, INK.dim, 'center');
          });
          const y = bottom - model.pooled[g] * bandH;
          line(ctx, left, y, left + w, y, INK.truth, 1.5);
          label(ctx, 'overall', left + w - 4, y - 9, INK.truth, 'right');
          label(ctx, 'column width = share of this sex’s applications', left + w / 2, bottom + 13, INK.dim, 'center');
        });
        return;
      }

      const plot = makePlot(width, HEIGHT, [0, 2900], [0, 1500], { left: 52, right: 14, top: 18, bottom: 40 });
      drawAxes(ctx, plot, narrow ? [0, 1000, 2000] : [0, 500, 1000, 1500, 2000, 2500], [0, 500, 1000, 1500], {
        xLabel: 'applicants, added up department by department',
        yLabel: 'admitted',
        fmtX: count,
        fmtY: count,
      });
      drawChains(
        ctx,
        plot,
        GROUPS.map((g, gi) => ({
          points: model.chains[g],
          colour: COLOUR[g],
          name: `${NAME[g]} overall`,
          steps: BERKELEY_STRATA.map((s) => s.name),
          side: gi === 0 ? -1 : 1,
        })),
      );
    },
    [view, progress, model, moved, mover],
  );

  // --- the sandbox ---
  const sandbox = useMemo<Stratum[]>(() => {
    const cell = (c: SandboxCell) => ({ successes: Math.round((c.total * c.pct) / 100), total: c.total });
    return SANDBOX_STRATA.map((name, k) => ({ name, first: cell(cells[2 * k]), second: cell(cells[2 * k + 1]) }));
  }, [cells]);
  const sandboxPooled = { first: pooledCell(sandbox, 'first'), second: pooledCell(sandbox, 'second') };
  const sandboxLead = strataFavouring(sandbox);
  const reversal = isReversal(sandbox);
  const setCell = (i: number, patch: Partial<SandboxCell>) =>
    setCells((current) => current.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  const sandboxRef = useCanvas(
    (ctx, width) => {
      const biggest = Math.max(sandboxPooled.first.total, sandboxPooled.second.total, 10);
      const plot = makePlot(width, SANDBOX_HEIGHT, [0, biggest * 1.08], [0, biggest * 1.08], {
        left: 46,
        right: 14,
        top: 16,
        bottom: 40,
      });
      const step = biggest <= 50 ? 10 : biggest <= 120 ? 25 : biggest <= 250 ? 50 : 100;
      const ticks = Array.from({ length: Math.floor((biggest * 1.08) / step) + 1 }, (_, i) => i * step);
      drawAxes(ctx, plot, ticks, ticks, {
        xLabel: 'patients, mild cases then severe cases',
        yLabel: 'recovered',
        fmtX: count,
        fmtY: count,
      });
      drawChains(
        ctx,
        plot,
        GROUPS.map((g, gi) => ({
          points: vectorChain(sandbox, g),
          colour: COLOUR[g],
          name: SANDBOX_GROUPS[g],
          steps: ['mild', 'severe'],
          side: gi === 0 ? -1 : 1,
        })),
      );
    },
    [sandbox],
  );

  const womenAhead = lead.second.length;
  const moverName = NAME[mover];
  const otherName = NAME[OTHER[mover]];

  return (
    <DemoFrame>
      <canvas
        ref={mainRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Berkeley graduate admissions, autumn 1973, six largest departments. Overall ${percent(model.pooled.first)} of men and ${percent(model.pooled.second)} of women admitted${moved > 0 ? ` after moving ${Math.round(100 * moved)}% of the way to the other sex’s mix of departments` : ''}. Women had the higher admission rate in departments ${lead.second.join(', ')}; men in ${lead.first.join(' and ')}.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<View>
            aria-label="Picture"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'bars', label: 'Admission rates' },
              { value: 'mosaic', label: 'Who applied where' },
              { value: 'vectors', label: 'Vectors' },
            ]}
          />
          <ToggleButton
            pressed={split}
            onPressedChange={(on) => {
              setSplit(on);
              setView('bars');
            }}
          >
            Split by department
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-end">
          <OptionGroup<GroupKey>
            aria-label="Whose applications to move"
            value={mover}
            onValueChange={(g) => setMover(g)}
            options={[
              { value: 'second', label: 'Move the women’s applications', tone: 'orange' },
              { value: 'first', label: 'Move the men’s', tone: 'cyan' },
            ]}
          />
          <LabeledSlider
            label={`What if ${moverName} had applied like ${otherName}? (each department keeps its own admission rate for ${moverName})`}
            value={Math.round(100 * moved)}
            displayValue={moved === 0 ? 'as it happened' : `${Math.round(100 * moved)}% of the way`}
            min={0}
            max={100}
            step={5}
            onValueChange={(v) => setMoved(v / 100)}
            tone={mover === 'second' ? 'orange' : 'cyan'}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={percent(model.pooled.first)}
            label={`of men admitted overall${moved > 0 && mover === 'first' ? ', with moved applications' : ` (${count(actual.first.successes)} of ${count(actual.first.total)})`}`}
            tone="cyan"
          />
          <DemoStat
            value={percent(model.pooled.second)}
            label={`of women admitted overall${moved > 0 && mover === 'second' ? ', with moved applications' : ` (${count(actual.second.successes)} of ${count(actual.second.total)})`}`}
            tone="orange"
          />
          <DemoStat
            value={`${signed(100 * gap, 1)} points`}
            label="men’s overall rate minus women’s"
            tone={gap > 0 ? 'cyan' : 'orange'}
          />
          <DemoStat
            value={`${womenAhead} of ${BERKELEY_STRATA.length}`}
            label={`departments where women had the higher rate (${lead.second.join(', ')})`}
            tone="orange"
          />
        </div>

        <DemoCallout tone={gap < 0 ? 'orange' : undefined}>
          {moved === 0 ? (
            view === 'bars' && !split ? (
              <>
                Pooled over the six departments, men were admitted at {percent(rate(actual.first))} and women at{' '}
                {percent(rate(actual.second))}: a gap of {(100 * actualGap).toFixed(0)} percentage points. Press
                “Split by department” to see where it comes from.
              </>
            ) : view === 'bars' ? (
              <>
                The gap is not in the departments. Women had the higher rate in {lead.second.join(', ')}, by{' '}
                {Math.round(100 * rate(BERKELEY_STRATA[0].second))}% to{' '}
                {Math.round(100 * rate(BERKELEY_STRATA[0].first))}% in A, and men were slightly ahead in{' '}
                {lead.first.join(' and ')}. No department shows anything like the pooled gap. Look at “Who applied
                where” for the reason.
              </>
            ) : view === 'mosaic' ? (
              <>
                Each column is a department: its width is the share of that sex’s applications it received and its
                filled height is the share admitted. {percent(model.shares.first[0] + model.shares.first[1], 0)} of the
                men applied to A and B, which admitted most applicants; only{' '}
                {percent(model.shares.second[0] + model.shares.second[1], 0)} of the women did. The dashed line is the
                average height, weighted by width.
              </>
            ) : (
              <>
                Each step is one department: across by its applicants, up by those admitted, so its steepness is the
                admission rate. The orange steps are steeper than the sky ones for A, B, D and F, yet the dashed
                orange line from start to finish is shallower, because most of the women’s chain is made of the
                shallow steps.
              </>
            )
          ) : (
            <>
              No department has changed its admission rate for either sex. Only where {moverName} applied has moved,{' '}
              {Math.round(100 * moved)}% of the way to the {otherName === 'men' ? 'men’s' : 'women’s'} mix, and the
              overall gap is now {signed(100 * gap, 1)} points
              {gap < 0 ? ': it has reversed, and women come out ahead.' : '.'}
              {moved === 1 && mover === 'second'
                ? ' With the same mix of departments as the men, women would have been admitted at the higher overall rate.'
                : ''}
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <canvas
        ref={sandboxRef}
        className="block w-full border-t"
        style={{ height: SANDBOX_HEIGHT }}
        role="img"
        aria-label={`Vector picture of a made-up table. Treatment 1 recovery rate ${percent(rate(sandboxPooled.first))} overall, treatment 2 ${percent(rate(sandboxPooled.second))}.`}
      />
      <DemoControls>
        <p className="text-sm font-medium">Build your own reversal (made-up numbers)</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {cells.map((cell, i) => {
            const g = GROUPS[i % 2];
            const stratum = SANDBOX_STRATA[i >> 1];
            return (
              <div key={i} className="space-y-2 rounded-lg border p-3">
                <p className="text-xs font-medium" style={{ color: COLOUR[g] }}>
                  {SANDBOX_GROUPS[g]}, {stratum}
                </p>
                <LabeledSlider
                  label="patients"
                  aria-label={`${SANDBOX_GROUPS[g]}, ${stratum}: number of patients`}
                  value={cell.total}
                  min={5}
                  max={200}
                  step={5}
                  onValueChange={(v) => setCell(i, { total: v })}
                  tone={g === 'first' ? 'cyan' : 'orange'}
                />
                <LabeledSlider
                  label="recovery rate"
                  aria-label={`${SANDBOX_GROUPS[g]}, ${stratum}: recovery rate`}
                  value={cell.pct}
                  displayValue={`${cell.pct}%`}
                  min={0}
                  max={100}
                  step={5}
                  onValueChange={(v) => setCell(i, { pct: v })}
                  tone={g === 'first' ? 'cyan' : 'orange'}
                />
              </div>
            );
          })}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-1 pr-3 font-medium">Recovered</th>
                <th className="py-1 pr-3 font-medium">Treatment 1</th>
                <th className="py-1 pr-3 font-medium">Treatment 2</th>
                <th className="py-1 font-medium">Higher rate</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {[...sandbox, { name: 'everyone', ...sandboxPooled }].map((s, i) => {
                const a = rate(s.first);
                const b = rate(s.second);
                return (
                  <tr key={s.name} className={i === sandbox.length ? 'border-t font-semibold' : undefined}>
                    <td className="py-1 pr-3 font-sans">{s.name}</td>
                    <td className="py-1 pr-3">
                      {s.first.successes} of {s.first.total} ({percent(a, 0)})
                    </td>
                    <td className="py-1 pr-3">
                      {s.second.successes} of {s.second.total} ({percent(b, 0)})
                    </td>
                    <td className="py-1 font-sans">{a > b ? 'Treatment 1' : b > a ? 'Treatment 2' : 'tie'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setCells(SANDBOX_START)}>Reset to the reversal</ActionButton>
          <ActionButton
            onClick={() => setCells((current) => current.map((c, i) => ({ ...c, total: current[i - (i % 2)].total })))}
          >
            Give both treatments the same mix of cases
          </ActionButton>
        </div>
        <DemoCallout tone={reversal ? 'rose' : undefined}>
          {reversal ? (
            <>
              A reversal: {sandboxLead.first.length ? 'Treatment 1' : 'Treatment 2'} has the higher recovery rate among
              mild cases and among severe cases, and the lower rate overall. It was given more of the cases that do
              badly whatever the treatment.
            </>
          ) : (
            <>
              No reversal at the moment: the treatment ahead overall is not behind in both kinds of case. A reversal
              needs the two treatments to have different mixes of mild and severe cases, and the kinds of case to
              differ in how well they do.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Top: real data, the six largest departments at Berkeley for autumn 1973. Sky is men and orange is women
          throughout. In “Who applied where” and “Vectors” the dashed lines are the overall rates. The slider is a
          thought experiment, direct standardisation: it keeps every department’s admission rate for each sex and
          changes only how one sex’s applications are spread over departments. Bottom: a made-up table of two
          treatments; each chain steps across by patients and up by recoveries, mild cases first.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
