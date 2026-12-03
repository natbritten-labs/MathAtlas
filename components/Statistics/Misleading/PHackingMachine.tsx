'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  ALL_LEVERS,
  HACK_ANALYSES,
  HACK_EXTRA,
  HACK_PLANNED,
  LEVERS,
  addResearcher,
  allPValues,
  bestAnalysis,
  differenceSe,
  drawHackStudy,
  falsePositiveRate,
  isAvailable,
  leverMask,
  newHackTally,
  runAnalysis,
  simulateLiterature,
  summariseLiterature,
  type HackAnalysis,
  type HackArm,
  type HackTally,
  type Lever,
} from '@/lib/statistics/power';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import { GROUP, INK, curvePoints, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { clamp, count, dashedLine, fixed, pEquals, pValue, percent, withAlpha } from './shared';

/**
 * The reader as a researcher with a null result. Top: one simulated study of
 * an effect that is exactly zero, and four levers that each open more ways to
 * analyse it. Middle: 2,000 researchers pulling the same levers. Bottom: 500
 * honest studies of a zero effect, before and after a publication filter.
 */

const ALPHA = 0.05;
const STUDY_HEIGHT = 350;
const RATE_HEIGHT = 270;
const FUNNEL_HEIGHT = 310;
const RESEARCHERS = 2000;
const PER_FRAME = 25;
const LITERATURE = 500;
const SIZES: [number, number] = [10, 200];
const P_FLOOR = 0.0005;
const P_TICKS = [1, 0.5, 0.2, 0.1, 0.05, 0.01, 0.001];

const LEVER_LABELS: Record<Lever, string> = {
  outcomes: 'Try the other outcome, or the average of the two',
  outliers: 'Drop “outliers” beyond 2 sd',
  subgroups: 'Analyse women only, or men only',
  moreData: `Collect ${HACK_EXTRA} more per group and test again`,
};
const LEVER_SHORT: Record<Lever, string> = {
  outcomes: 'other outcomes',
  outliers: 'dropping outliers',
  subgroups: 'subgroups',
  moreData: `${HACK_EXTRA} more per group`,
};

function describeAnalysis(a: HackAnalysis): string {
  const parts = [
    ['outcome A', 'outcome B', 'the average of outcomes A and B'][a.outcome],
    ['everyone', 'women only', 'men only'][a.subset],
    `${a.extended ? HACK_PLANNED + HACK_EXTRA : HACK_PLANNED} recruited per group`,
  ];
  if (a.dropOutliers) parts.push('values beyond 2 sd dropped');
  return parts.join(', ');
}

/** A repeatable vertical scatter for strip plots, in [−1, 1]. */
function jitter(i: number): number {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return 2 * (x - Math.floor(x)) - 1;
}

const logP = (p: number) => Math.log10(Math.max(P_FLOOR, p));

interface Crowd {
  rng: Rng;
  tally: HackTally;
  pending: number;
}

export function PHackingMachine() {
  const [seed, setSeed] = useState(10);
  const [mask, setMask] = useState(0);
  const [publishedSeed, setPublishedSeed] = useState<number | null>(null);
  const [crowdSeed, setCrowdSeed] = useState(1);
  const [literatureSeed, setLiteratureSeed] = useState(1);
  const [filter, setFilter] = useState(false);
  const [tick, setTick] = useState(0);

  // --- part 1: the reader's own study ---
  const study = useMemo(() => drawHackStudy(mulberry32(seed)), [seed]);
  const ps = useMemo(() => allPValues(study), [study]);
  const best = bestAnalysis(ps, mask);
  const analysis = HACK_ANALYSES[best.index];
  const result = useMemo(() => runAnalysis(study, HACK_ANALYSES[best.index]), [study, best.index]);
  const honestP = ps[0];
  const available = HACK_ANALYSES.filter((a) => isAvailable(a, mask)).length;
  const publishable = best.p < ALPHA;
  const published = publishedSeed === seed && publishable;
  const leversOn = LEVERS.filter((lever) => mask & leverMask([lever]));

  const toggleLever = (lever: Lever, on: boolean) => {
    const bit = leverMask([lever]);
    setMask((current) => (on ? current | bit : current & ~bit));
  };

  const studyRef = useCanvas(
    (ctx, width) => {
      // the data behind the analysis currently giving the smallest p-value
      const strips = makePlot(width, STUDY_HEIGHT, [-3.6, 3.6], [0, 2], { left: 14, right: 14, top: 30, bottom: 190 });
      drawAxes(ctx, strips, [-3, -2, -1, 0, 1, 2, 3], [], {
        xLabel: 'outcome score in the analysis shown (standard deviations)',
        fmtX: (v) => fixed(v, 0),
      });
      const band = strips.height / 2;
      const arms: [HackArm, string, string, number][] = [
        [result.control, GROUP.a, 'control', 0],
        [result.treatment, GROUP.b, 'treatment', 1],
      ];
      for (const [arm, colour, name, row] of arms) {
        const mid = strips.top + band * (row + 0.5);
        const spread = band * 0.3;
        arm.kept.forEach((v, i) => {
          disc(ctx, strips.x(clamp(v, -3.6, 3.6)), mid + spread * jitter(i + row * 97), 3.5, withAlpha(colour, 0.8));
        });
        ctx.strokeStyle = INK.bad;
        ctx.lineWidth = 1.5;
        arm.dropped.forEach((v, i) => {
          const px = strips.x(clamp(v, -3.6, 3.6));
          const py = mid + spread * jitter(i + 300 + row * 97);
          ctx.beginPath();
          ctx.moveTo(px - 4, py - 4);
          ctx.lineTo(px + 4, py + 4);
          ctx.moveTo(px + 4, py - 4);
          ctx.lineTo(px - 4, py + 4);
          ctx.stroke();
        });
        if (arm.kept.length) {
          const m = arm.kept.reduce((s, v) => s + v, 0) / arm.kept.length;
          ctx.strokeStyle = INK.estimate;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(strips.x(m), mid - band * 0.42);
          ctx.lineTo(strips.x(m), mid + band * 0.42);
          ctx.stroke();
        }
        label(ctx, `${name}, ${arm.kept.length} analysed`, strips.left + 6, mid - band * 0.5 + 9, colour);
      }
      label(
        ctx,
        `difference in means ${fixed(result.estimate, 2)}: ${pEquals(best.p)}`,
        strips.left + strips.width / 2,
        12,
        INK.estimate,
        'center',
      );

      // every analysis the levers allow, by its p-value
      const track = makePlot(width, STUDY_HEIGHT, [0, logP(0)], [0, 1], { left: 14, right: 14, top: 250, bottom: 40 });
      const narrow = width < 480;
      ctx.fillStyle = INK.badSoft;
      ctx.fillRect(track.x(logP(ALPHA)), track.top, track.left + track.width - track.x(logP(ALPHA)), track.height);
      drawAxes(ctx, track, (narrow ? P_TICKS.filter((p) => p !== 0.5 && p !== 0.2) : P_TICKS).map(logP), [], {
        xLabel: 'p-value of each analysis open to you (smaller to the right)',
        fmtX: (v) => String(Number(Math.pow(10, v).toPrecision(1))),
      });
      label(ctx, 'p < 0.05', track.left + track.width - 6, track.top + 10, INK.bad, 'right');
      HACK_ANALYSES.forEach((a, i) => {
        if (!isAvailable(a, mask) || i === best.index || i === 0) return;
        const py = track.top + 12 + (((i * 7) % 6) / 5) * (track.height - 24);
        disc(ctx, track.x(logP(ps[i])), py, 3, withAlpha(INK.estimate, 0.45));
      });
      const mid = track.top + track.height / 2;
      const honestX = track.x(logP(honestP));
      const bestX = track.x(logP(best.p));
      disc(ctx, honestX, mid, 6, INK.data);
      disc(ctx, honestX, mid, 2.5, INK.background);
      label(
        ctx,
        `planned analysis: ${pEquals(honestP)}`,
        clamp(honestX, track.left + 82, track.left + track.width - 82),
        track.top - 11,
        INK.data,
        'center',
      );
      if (best.index !== 0) {
        disc(ctx, bestX, mid, 6.5, INK.estimate);
        label(
          ctx,
          `smallest found: ${pEquals(best.p)}`,
          clamp(bestX, track.left + 76, track.left + track.width - 76),
          track.top - 28,
          INK.estimate,
          'center',
        );
      }
    },
    [result, ps, mask, best.index, best.p, honestP],
  );

  // --- part 2: many researchers with the same levers ---
  const crowd = useMemo<Crowd>(
    () => ({ rng: mulberry32(crowdSeed * 2011 + 5), tally: newHackTally(), pending: RESEARCHERS }),
    [crowdSeed],
  );

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let done = 0;
      while (crowd.pending > 0 && done < PER_FRAME && performance.now() - start < budgetMs) {
        addResearcher(crowd.tally, crowd.rng, ALPHA);
        crowd.pending--;
        done++;
      }
      setTick((t) => t + 1);
      return crowd.pending > 0;
    },
    crowd.pending > 0,
    { budgetMs: 8 },
  );

  const researchers = crowd.tally.researchers;
  const rate = (m: number) => (researchers ? falsePositiveRate(crowd.tally, m) : NaN);
  const rows: { name: string; mask: number; yours?: boolean }[] = [
    { name: 'planned analysis only', mask: 0 },
    ...LEVERS.map((lever) => ({ name: `+ ${LEVER_SHORT[lever]}`, mask: leverMask([lever]) })),
    { name: `your levers (${leversOn.length} on)`, mask, yours: true },
    { name: 'all four levers', mask: ALL_LEVERS },
  ];

  const rateRef = useCanvas(
    (ctx, width) => {
      const narrow = width < 480;
      const plot = makePlot(width, RATE_HEIGHT, [0, 0.55], [0, rows.length], {
        left: narrow ? 128 : 170,
        right: 16,
        top: 14,
        bottom: 40,
      });
      drawAxes(ctx, plot, narrow ? [0, 0.1, 0.2, 0.3, 0.4, 0.5] : [0, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5], [], {
        xLabel: 'researchers reporting p < 0.05 when the true effect is zero',
        fmtX: (v) => `${Math.round(100 * v)}%`,
      });
      rows.forEach((row, i) => {
        const y = plot.top + ((i + 0.5) * plot.height) / rows.length;
        const h = Math.min(20, plot.height / rows.length - 8);
        const value = rate(row.mask);
        label(ctx, row.name, plot.left - 8, y, row.yours ? INK.text : INK.dim, 'right');
        if (!Number.isFinite(value)) return;
        const x1 = plot.x(Math.min(value, 0.55));
        ctx.fillStyle = row.yours ? INK.bad : withAlpha(INK.bad, 0.45);
        ctx.fillRect(plot.left, y - h / 2, Math.max(1, x1 - plot.left), h);
        label(ctx, percent(value), x1 + 6, y, row.yours ? INK.bad : INK.dim);
      });
      const nominal = plot.x(ALPHA);
      dashedLine(ctx, nominal, plot.top, nominal, plot.top + plot.height, INK.null);
    },
    [crowd, tick, mask],
  );

  // --- part 3: a literature and its filter ---
  const literature = useMemo(() => simulateLiterature(mulberry32(literatureSeed), LITERATURE, SIZES, ALPHA), [literatureSeed]);
  const publishedStudies = useMemo(() => literature.filter((s) => s.published), [literature]);
  const everything = useMemo(() => summariseLiterature(literature), [literature]);
  const visible = useMemo(() => summariseLiterature(publishedStudies), [publishedStudies]);
  const shown = filter ? visible : everything;

  const funnelRef = useCanvas(
    (ctx, width) => {
      const lo = Math.log10(SIZES[0]);
      const hi = Math.log10(SIZES[1]);
      const plot = makePlot(width, FUNNEL_HEIGHT, [-1.25, 1.25], [lo - 0.04, hi + 0.04], {
        left: 46,
        right: 14,
        top: 44,
        bottom: 40,
      });
      drawAxes(ctx, plot, [-1, -0.5, 0, 0.5, 1], [10, 20, 50, 100, 200].map(Math.log10), {
        xLabel: 'estimated effect in each study (standard deviations)',
        yLabel: 'participants per group',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => count(Math.pow(10, v)),
      });
      // where 95% of honest studies of a zero effect fall
      for (const side of [-1, 1]) {
        drawCurve(
          ctx,
          plot,
          curvePoints((y) => y, lo, hi, 80).map(([y]) => [side * 1.96 * differenceSe(Math.pow(10, y)), y]),
          INK.null,
          1.25,
          [5, 4],
        );
      }
      for (const s of literature) {
        if (filter && !s.published) continue;
        const px = plot.x(clamp(s.estimate, -1.25, 1.25));
        const py = plot.y(Math.log10(s.n));
        if (s.published) disc(ctx, px, py, 3.5, INK.estimate);
        else disc(ctx, px, py, 2.5, withAlpha(INK.data, 0.5));
      }
      const zero = plot.x(0);
      dashedLine(ctx, zero, 22, zero, plot.top + plot.height, INK.truth);
      label(ctx, 'true effect 0', zero, 12, INK.truth, 'center');
      if (shown.count >= 2) {
        const mx = plot.x(shown.mean);
        ctx.fillStyle = INK.estimateSoft;
        ctx.fillRect(plot.x(shown.lo), plot.top, Math.max(1, plot.x(shown.hi) - plot.x(shown.lo)), plot.height);
        ctx.strokeStyle = INK.estimate;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx, plot.top);
        ctx.lineTo(mx, plot.top + plot.height);
        ctx.stroke();
        label(
          ctx,
          `average of the ${count(shown.count)} studies shown: ${fixed(shown.mean, 2)}`,
          clamp(mx, plot.left + 110, plot.left + plot.width - 110),
          32,
          INK.estimate,
          'center',
        );
      }
    },
    [literature, filter, shown],
  );

  const running = crowd.pending > 0;

  return (
    <DemoFrame>
      <canvas
        ref={studyRef}
        className="block w-full"
        style={{ height: STUDY_HEIGHT }}
        role="img"
        aria-label={`One simulated study with a true effect of zero. The planned analysis gives ${pEquals(honestP)}; the smallest p-value among the ${available} analyses open to you is ${pValue(best.p)}.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {LEVERS.map((lever) => (
            <ToggleButton
              key={lever}
              pressed={(mask & leverMask([lever])) !== 0}
              onPressedChange={(on) => toggleLever(lever, on)}
              tone="amber"
              className="h-auto min-h-8 whitespace-normal py-1 text-left"
            >
              {LEVER_LABELS[lever]}
            </ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            tone={publishable ? 'emerald' : undefined}
            disabled={!publishable || published}
            onClick={() => setPublishedSeed(seed)}
          >
            {published ? 'Published' : 'Publish!'}
          </ActionButton>
          <ActionButton onClick={() => setMask(mask === ALL_LEVERS ? 0 : ALL_LEVERS)}>
            {mask === ALL_LEVERS ? 'Release every lever' : 'Pull every lever'}
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New study</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value="0" label="true effect of the treatment in this simulated study" />
          <DemoStat value={pValue(honestP)} label="p-value of the one analysis that was planned" tone="teal" />
          <DemoStat
            value={pValue(best.p)}
            label="smallest p-value among the analyses the levers allow"
            tone="amber"
            alarming={publishable}
          />
          <DemoStat value={`${available} of ${HACK_ANALYSES.length}`} label="ways of analysing the same study now open to you" tone="amber" />
        </div>

        <DemoCallout tone={published ? 'rose' : publishable ? 'amber' : undefined}>
          {published ? (
            <>
              Published: “treatment changes {['outcome A', 'outcome B', 'the combined outcome'][analysis.outcome]}” (
              {pEquals(best.p)}). The paper describes one tidy analysis: {describeAnalysis(analysis)}. It does not
              mention the other {available - 1} you could have reported, or that the planned one gave{' '}
              {pEquals(honestP)}. The true effect was exactly zero.
            </>
          ) : publishable ? (
            <>
              The analysis shown is {describeAnalysis(analysis)}, and it gives {pEquals(best.p)}
              {best.index === 0
                ? '. This time the planned analysis itself is a false alarm, as it will be in 1 study in 20.'
                : `. Every step that led here could be defended in a methods section, and the true effect is still exactly zero. The planned analysis gave ${pEquals(honestP)}.`}
            </>
          ) : (
            <>
              The analysis shown is {describeAnalysis(analysis)}, giving {pEquals(best.p)}: nothing to report.{' '}
              {mask === ALL_LEVERS
                ? 'Even all four levers cannot rescue this one. Draw a new study and try again.'
                : 'Pull a lever and the machine tries every analysis it opens up, keeping the smallest p-value.'}
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <canvas
        ref={rateRef}
        className="block w-full border-t"
        style={{ height: RATE_HEIGHT }}
        role="img"
        aria-label={`Share of ${count(researchers)} simulated researchers who found p below 0.05 with no true effect: ${percent(rate(0))} with the planned analysis only, ${percent(rate(mask))} with your levers, ${percent(rate(ALL_LEVERS))} with all four.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setCrowdSeed((s) => s + 1)} disabled={running}>
            {running ? `Running… ${count(crowd.pending)} to go` : `Run ${count(RESEARCHERS)} new researchers`}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(researchers)} label="researchers, each with a fresh study of a zero effect" />
          <DemoStat value={percent(rate(0))} label="false positives when everyone reports the planned analysis" tone="cyan" />
          <DemoStat
            value={percent(rate(mask))}
            label={`false positives with your ${leversOn.length} ${leversOn.length === 1 ? 'lever' : 'levers'}, reporting the best p-value`}
            tone="rose"
          />
          <DemoStat value={percent(rate(ALL_LEVERS))} label="false positives with all four levers" tone="rose" />
        </div>
      </DemoControls>

      <canvas
        ref={funnelRef}
        className="block w-full border-t"
        style={{ height: FUNNEL_HEIGHT }}
        role="img"
        aria-label={`Funnel plot of ${count(shown.count)} simulated studies of a zero effect, estimate against sample size. Their average estimate is ${fixed(shown.mean, 2)}.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={filter} onPressedChange={setFilter} tone="amber" className="h-auto min-h-8 whitespace-normal py-1 text-left">
            Publication filter: keep only significant results in the hoped-for direction
          </ToggleButton>
          <ActionButton onClick={() => setLiteratureSeed((s) => s + 1)}>New literature</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${count(shown.count)} of ${count(LITERATURE)}`} label="studies a reader of the journals can see" />
          <DemoStat
            value={fixed(shown.mean, 2)}
            label="average estimated effect of those studies (the truth is 0)"
            tone="amber"
            alarming={filter}
          />
          <DemoStat
            value={shown.count >= 2 ? `${fixed(shown.lo, 2)} to ${fixed(shown.hi, 2)}` : '—'}
            label="95% confidence interval for that average"
            tone="amber"
          />
          <DemoStat
            value={shown.count >= 2 ? pValue(shown.p) : '—'}
            label="p-value testing whether that average is zero"
            tone="amber"
          />
        </div>
        <DemoCallout tone={filter ? 'rose' : 'emerald'}>
          {filter ? (
            <>
              Only {count(visible.count)} of the {count(LITERATURE)} studies survive, and every one reports a positive
              effect. Their average is {fixed(visible.mean, 2)} standard deviations, with a confidence interval well
              clear of zero. The published record is consistent and wrong: each study was run honestly, and the
              filter alone created the effect.
            </>
          ) : (
            <>
              All {count(LITERATURE)} studies, each one planned test of an effect that is exactly zero. They scatter
              evenly about zero, more widely when the sample is small, and they average {fixed(everything.mean, 2)}.
              Switch on the publication filter to see what reaches the journals.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Everything here is simulated, and the treatment never does anything. Top: sky dots are the control group and
          orange dots the treatment group in the analysis with the smallest p-value so far; amber bars are the group
          means and rose crosses are values dropped as outliers. On the track below, the teal ring is the planned
          analysis, each amber dot another analysis the levers allow, and the rose zone is p &lt; 0.05. Every test is
          Welch’s two-sample t test. Middle: each bar is the share of researchers whose best p-value fell below 0.05;
          the dashed sky line is the 5% the test promises. Bottom: each dot is one study; the dashed sky curves hold
          about 95% of honest studies of a zero effect, amber dots are significant and positive, and the amber line and band
          are the average of the studies shown with its 95% confidence interval.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
