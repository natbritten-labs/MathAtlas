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
import { histogram, mean, sd } from '@/lib/statistics/describe';
import { mulberry32 } from '@/lib/statistics/random';
import { heightPopulation, meanAt, regressionLines, strip, tail, testRetest } from '@/lib/statistics/regression';
import { GROUP, INK, disc, drawAxes, drawBars, drawCurve, label, makePlot, pointerPos, useCanvas, type Plot } from '../shared/canvas';
import { clamp, fixed, signed, strokeLine, yInv } from './shared';

/**
 * Regression to the mean, twice. First as Galton met it: a cloud of parent
 * and child heights, where the children of any band of parents average
 * closer to the middle than their parents did, and the parents of any band
 * of children do too. Then in its everyday disguise: two sittings of a test,
 * where the best scorers fall back and the worst improve with no cause at all.
 */

const SCATTER_HEIGHT = 400;
const VIOLET = '#a78bfa';

type View = 'heights' | 'tests';

/** A square plot, so that the SD line of two equal spreads runs at 45°. */
function squarePlot(width: number, height: number, range: [number, number]): Plot {
  const side = Math.max(60, Math.min(width - 62, height - 56));
  const left = Math.max(50, (width - side) / 2 + 16);
  return makePlot(width, height, range, range, { left, right: width - left - side, top: 12, bottom: height - 12 - side });
}

function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 6) return;
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - ux * 5, y1 - uy * 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * 8 - uy * 4, y1 - uy * 8 + ux * 4);
  ctx.lineTo(x1 - ux * 8 + uy * 4, y1 - uy * 8 - ux * 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, dash: number[] = []) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Heights
// ---------------------------------------------------------------------------

const H_RANGE: [number, number] = [146, 194];
const H_CENTRE = 170;
const H_SD = 7;
const H_N = 900;
const HALF_BAND = 1.5;
const H_TICKS = [150, 160, 170, 180, 190];

type Select = 'parents' | 'children';

function Heights() {
  const [r, setR] = useState(0.5);
  const [seed, setSeed] = useState(1886);
  const [select, setSelect] = useState<Select>('parents');
  const [centre, setCentre] = useState(182);
  const [everyStrip, setEveryStrip] = useState(false);

  const pop = useMemo(() => heightPopulation(mulberry32(seed), H_N, r, H_CENTRE, H_SD), [seed, r]);
  const lines = useMemo(() => regressionLines(pop.parent, pop.child), [pop]);
  const byParent = select === 'parents';
  const chosen = byParent ? pop.parent : pop.child;
  const other = byParent ? pop.child : pop.parent;
  const band = useMemo(() => strip(chosen, other, centre - HALF_BAND, centre + HALF_BAND), [chosen, other, centre]);
  const chosenMean = byParent ? lines.meanX : lines.meanY;
  const otherMean = byParent ? lines.meanY : lines.meanX;
  const activeColour = byParent ? INK.estimate : VIOLET;

  const stripMeans = useMemo(() => {
    const out: [number, number][] = [];
    for (let c = H_RANGE[0] + HALF_BAND; c < H_RANGE[1]; c += 2 * HALF_BAND) {
      const s = strip(chosen, other, c - HALF_BAND, c + HALF_BAND);
      if (s.count >= 4) out.push([s.meanSelected, s.meanOther]);
    }
    return out;
  }, [chosen, other]);

  const scatterRef = useCanvas(
    (ctx, w, h) => {
      const plot = squarePlot(w, h, H_RANGE);
      drawAxes(ctx, plot, H_TICKS, H_TICKS, { xLabel: 'parent’s height (cm)', yLabel: 'adult child’s height (cm)' });
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();

      // the band
      ctx.fillStyle = 'rgba(45, 212, 191, 0.13)';
      if (byParent) ctx.fillRect(plot.x(centre - HALF_BAND), plot.top, plot.x(centre + HALF_BAND) - plot.x(centre - HALF_BAND), plot.height);
      else ctx.fillRect(plot.left, plot.y(centre + HALF_BAND), plot.width, plot.y(centre - HALF_BAND) - plot.y(centre + HALF_BAND));

      // the overall means
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(lines.meanX), plot.top);
      ctx.lineTo(plot.x(lines.meanX), plot.top + plot.height);
      ctx.moveTo(plot.left, plot.y(lines.meanY));
      ctx.lineTo(plot.left + plot.width, plot.y(lines.meanY));
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < H_N; i++) {
        const inside = Math.abs(chosen[i] - centre) <= HALF_BAND;
        disc(ctx, plot.x(pop.parent[i]), plot.y(pop.child[i]), inside ? 2.8 : 2, inside ? INK.data : 'rgba(45, 212, 191, 0.3)');
      }
      ctx.restore();

      // the three lines through the centre
      strokeLine(ctx, plot, lines.sdLine, H_RANGE, INK.truth, 1.5, [6, 5]);
      strokeLine(ctx, plot, lines.yOnX, H_RANGE, INK.estimate, byParent ? 3 : 1.5);
      // the other regression line gives x for each y, so it is drawn from its two ends in y
      const xAt = (y: number) => lines.xOnY.intercept + lines.xOnY.slope * y;
      drawCurve(ctx, plot, [[xAt(H_RANGE[0]), H_RANGE[0]], [xAt(H_RANGE[1]), H_RANGE[1]]], VIOLET, byParent ? 1.5 : 3);

      if (everyStrip) {
        for (const [a, b] of stripMeans) {
          const px = plot.x(byParent ? a : b);
          const py = plot.y(byParent ? b : a);
          disc(ctx, px, py, 4.5, INK.background);
          ring(ctx, px, py, 4, activeColour);
        }
      }

      // the band's own average, and where it would be if it were as extreme as the people chosen
      if (band.count > 0) {
        const equal = otherMean + (band.meanSelected - chosenMean);
        const gx = plot.x(byParent ? band.meanSelected : equal);
        const gy = plot.y(byParent ? equal : band.meanSelected);
        const mx = plot.x(byParent ? band.meanSelected : band.meanOther);
        const my = plot.y(byParent ? band.meanOther : band.meanSelected);
        ring(ctx, gx, gy, 7, INK.truth, [3, 3]);
        arrow(ctx, gx, gy, mx, my, activeColour);
        disc(ctx, mx, my, 8, INK.background);
        disc(ctx, mx, my, 6, activeColour);
        ring(ctx, mx, my, 8, INK.truth);
      }

      const top = plot.top + 12;
      label(ctx, 'SD line (slope 1)', plot.left + 8, top, INK.truth);
      label(ctx, 'average child of each parent', plot.left + 8, top + 16, INK.estimate);
      label(ctx, 'average parent of each child', plot.left + 8, top + 32, VIOLET);
    },
    [pop, lines, centre, byParent, band, everyStrip, stripMeans],
  );

  const histRef = useCanvas(
    (ctx, w, h) => {
      const bins = 24;
      const selected = histogram(band.others, bins, H_RANGE[0], H_RANGE[1]);
      const everyone = histogram(other, bins, H_RANGE[0], H_RANGE[1]);
      const top = Math.max(4, ...selected.counts) * 1.25;
      const scale = Math.max(1, ...selected.counts) / Math.max(1, ...everyone.counts);
      const plot = makePlot(w, h, H_RANGE, [0, top], { left: 50, right: 16, top: 62, bottom: 38 });
      drawAxes(ctx, plot, H_TICKS, [], {
        xLabel: byParent ? 'height of the children in the band (cm)' : 'height of the parents in the band (cm)',
      });
      // everyone, as an outline scaled to the same height
      const outline: [number, number][] = [];
      everyone.counts.forEach((c, i) => {
        outline.push([everyone.edges[i], c * scale], [everyone.edges[i + 1], c * scale]);
      });
      drawCurve(ctx, plot, outline, INK.muted, 1.2, [3, 3]);
      drawBars(ctx, plot, selected.edges, selected.counts, INK.dataSoft, INK.data);

      const marker = (v: number, colour: string, dash: number[], text: string, row: number) => {
        const px = plot.x(clamp(v, H_RANGE[0], H_RANGE[1]));
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(px, 10 + row * 17 + 7);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        ctx.restore();
        const rightSide = px > plot.left + plot.width * 0.55;
        label(ctx, text, px + (rightSide ? -6 : 6), 10 + row * 17, colour, rightSide ? 'right' : 'left');
      };
      const who = byParent ? ['their parents', 'these children'] : ['the children chosen', 'their parents'];
      marker(otherMean, INK.truth, [5, 4], `everyone ${fixed(otherMean, 1)}`, 0);
      if (band.count > 0) {
        marker(band.meanSelected, INK.muted, [2, 3], `${who[0]} ${fixed(band.meanSelected, 1)}`, 1);
        marker(band.meanOther, activeColour, [], `${who[1]} ${fixed(band.meanOther, 1)}`, 2);
      }
    },
    [band, other, byParent, otherMean],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const [px, py] = pointerPos(e);
    const plot = squarePlot(e.currentTarget.clientWidth, SCATTER_HEIGHT, H_RANGE);
    const v = byParent ? plot.xInv(px) : yInv(plot, py, H_RANGE);
    setCentre(Math.round(clamp(v, 150, 190) * 2) / 2);
  };

  const dev = band.meanSelected - chosenMean;
  const back = band.meanOther - otherMean;
  const [chosenWord, otherWord] = byParent ? ['parents', 'children'] : ['children', 'parents'];
  const side = dev > 0 ? 'taller' : 'shorter';

  return (
    <>
      <div className="flex flex-col lg:flex-row">
        <canvas
          ref={scatterRef}
          className={`block w-full min-w-0 lg:flex-1 ${byParent ? 'touch-pan-y' : 'touch-none'}`}
          style={{ height: SCATTER_HEIGHT, cursor: byParent ? 'ew-resize' : 'ns-resize' }}
          aria-label="A scatter plot of simulated heights, parent against adult child, with the SD line, both regression lines and a draggable band that selects a group"
          onPointerDown={onPointer}
          onPointerMove={onPointer}
        />
        <canvas
          ref={histRef}
          className="block h-[260px] w-full border-t border-white/5 lg:h-[400px] lg:w-[360px] lg:border-l lg:border-t-0"
          aria-label="A histogram of the heights of the relatives of the selected group, with their average, the selected group’s average and the overall average marked"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Choose a band of</span>
            <OptionGroup<Select>
              aria-label="Which generation the band selects"
              value={select}
              onValueChange={setSelect}
              options={[
                { value: 'parents', label: 'parents', tone: 'amber' },
                { value: 'children', label: 'children', tone: 'violet' },
              ]}
            />
          </div>
          <ToggleButton pressed={everyStrip} onPressedChange={setEveryStrip}>
            Show the average of every band
          </ToggleButton>
          <ActionButton onClick={() => setSeed(seed + 1)}>New sample</ActionButton>
        </div>
        <LabeledSlider
          label="Correlation r between parent and child"
          value={r}
          displayValue={fixed(r, 2)}
          min={0}
          max={0.95}
          step={0.05}
          onValueChange={setR}
        />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          <DemoStat value={band.count} label={`${chosenWord} in the band`} tone="teal" />
          <DemoStat value={band.count ? `${signed(dev, 1)} cm` : '—'} label={`the ${chosenWord} chosen, against the average`} />
          <DemoStat
            value={band.count ? `${signed(back, 1)} cm` : '—'}
            label={`their ${otherWord}, against the average`}
            tone={byParent ? 'amber' : 'violet'}
          />
          <DemoStat value={fixed(lines.r, 2)} label="correlation in this sample" tone="teal" />
          <DemoStat value={`${fixed(lines.sdX, 1)} cm`} label="SD of the parents" tone="teal" />
          <DemoStat value={`${fixed(lines.sdY, 1)} cm`} label="SD of the children" tone="teal" />
        </div>
        <DemoCallout tone={byParent ? 'amber' : 'violet'}>
          {band.count < 4 ? (
            <>Hardly anyone is this far from the average. Drag the band back towards the middle of the cloud.</>
          ) : Math.abs(dev) < 1.5 ? (
            <>
              Average {chosenWord} have average {otherWord}: there is nothing to regress from. Drag the band well away
              from the centre.
            </>
          ) : (
            <>
              The {band.count} {chosenWord} in the band are {fixed(Math.abs(dev), 1)} cm {side} than average. Their{' '}
              {otherWord} are {side} than average too, but only by {fixed(Math.abs(back), 1)} cm: about{' '}
              {fixed((100 * back) / dev, 0)}% as far, and the correlation is {fixed(lines.r, 2)}.{' '}
              {byParent
                ? 'Now choose a band of children and look backwards in time: their parents are closer to the average than they are.'
                : 'Regression runs backwards in time as well as forwards, so it cannot be something heredity does to children.'}{' '}
              The two generations have the same spread, so nobody is converging on the average.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Simulated heights, in the spirit of Galton’s 1886 table but not his data: 900 parent and child pairs from a
          bivariate normal with the same mean and SD in both generations. Teal: the pairs, brighter inside the band;
          drag on the chart to move it. Dashed white: the SD line, which most people sketch by eye. Amber: the average
          child of each parent. Violet: the average parent of each child. The dashed ring is where the band’s
          relatives would average if they were as unusual as the people chosen; the arrow shows where they do.
        </DemoNote>
      </DemoControls>
    </>
  );
}

// ---------------------------------------------------------------------------
// Test and retest
// ---------------------------------------------------------------------------

const T_RANGE: [number, number] = [40, 160];
const T_TICKS = [40, 70, 100, 130, 160];
const T_N = 1000;
const LADDER_SHOWN = 45;

function Tests() {
  const [share, setShare] = useState(0.5);
  const [seed, setSeed] = useState(7);
  const [treat, setTreat] = useState(false);

  const data = useMemo(() => testRetest(mulberry32(seed), T_N, share), [seed, share]);
  const groups = useMemo(() => {
    const top = tail(data.test1, 0.1, 'top');
    const bottom = tail(data.test1, 0.1, 'bottom');
    // alternate down the ranking, so the two halves start equally badly
    const treated = bottom.filter((_, k) => k % 2 === 0);
    const control = bottom.filter((_, k) => k % 2 === 1);
    const summary = (idx: number[]) => ({ idx, first: meanAt(data.test1, idx), second: meanAt(data.test2, idx) });
    return { top: summary(top), bottom: summary(bottom), treated: summary(treated), control: summary(control) };
  }, [data]);
  const overall = useMemo(
    () => ({ m1: mean(data.test1), m2: mean(data.test2), s1: sd(data.test1), s2: sd(data.test2) }),
    [data],
  );
  const lines = useMemo(() => regressionLines(data.test1, data.test2), [data]);

  const shown = useMemo(() => {
    const low = treat
      ? [
          { ...groups.treated, name: 'worst tenth, treated', colour: GROUP.b },
          { ...groups.control, name: 'worst tenth, left alone', colour: GROUP.a },
        ]
      : [{ ...groups.bottom, name: 'worst tenth on test 1', colour: GROUP.b }];
    return [{ ...groups.top, name: 'best tenth on test 1', colour: VIOLET }, ...low];
  }, [groups, treat]);

  const scatterRef = useCanvas(
    (ctx, w, h) => {
      const plot = squarePlot(w, h, T_RANGE);
      drawAxes(ctx, plot, T_TICKS, T_TICKS, { xLabel: 'score on test 1', yLabel: 'score on test 2' });
      const colour = new Map<number, string>();
      for (const g of shown) for (const i of g.idx) colour.set(i, g.colour);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      for (let i = 0; i < T_N; i++) {
        if (!colour.has(i)) disc(ctx, plot.x(data.test1[i]), plot.y(data.test2[i]), 2, 'rgba(45, 212, 191, 0.3)');
      }
      for (const [i, c] of colour) disc(ctx, plot.x(data.test1[i]), plot.y(data.test2[i]), 2.6, c);
      ctx.restore();

      strokeLine(ctx, plot, { slope: 1, intercept: 0 }, T_RANGE, INK.truth, 1.5, [6, 5]);
      strokeLine(ctx, plot, lines.yOnX, T_RANGE, INK.estimate, 2.5);
      for (const g of shown) {
        const px = plot.x(g.first);
        ring(ctx, px, plot.y(g.first), 7, INK.truth, [3, 3]);
        arrow(ctx, px, plot.y(g.first), px, plot.y(g.second), g.colour);
        disc(ctx, px, plot.y(g.second), 8, INK.background);
        disc(ctx, px, plot.y(g.second), 6, g.colour);
        ring(ctx, px, plot.y(g.second), 8, INK.truth);
      }
      label(ctx, 'no change (test 2 = test 1)', plot.left + 8, plot.top + 12, INK.truth);
      label(ctx, 'average test 2 score for each test 1 score', plot.left + 8, plot.top + 28, INK.estimate);
    },
    [data, shown, lines],
  );

  const ladderRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 1], T_RANGE, { left: 50, right: 16, top: 16, bottom: 34 });
      drawAxes(ctx, plot, [], T_TICKS, {});
      const x1 = plot.x(0.22);
      const x2 = plot.x(0.78);
      label(ctx, 'test 1', x1, plot.top + plot.height + 16, INK.text, 'center');
      label(ctx, 'test 2', x2, plot.top + plot.height + 16, INK.text, 'center');
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      for (const g of shown) {
        ctx.strokeStyle = g.colour;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1;
        const every = Math.max(1, Math.floor(g.idx.length / LADDER_SHOWN));
        for (let k = 0; k < g.idx.length; k += every) {
          const i = g.idx[k];
          ctx.beginPath();
          ctx.moveTo(x1, plot.y(data.test1[i]));
          ctx.lineTo(x2, plot.y(data.test2[i]));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      // everyone
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, plot.y(overall.m1));
      ctx.lineTo(x2, plot.y(overall.m2));
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `everyone ${fixed(overall.m1, 0)}`, x1 - 10, plot.y(overall.m1), INK.truth, 'right');
      label(ctx, fixed(overall.m2, 0), x2 + 10, plot.y(overall.m2), INK.truth);
      shown.forEach((g, k) => {
        ctx.strokeStyle = g.colour;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(x1, plot.y(g.first));
        ctx.lineTo(x2, plot.y(g.second));
        ctx.stroke();
        disc(ctx, x1, plot.y(g.first), 5, g.colour);
        disc(ctx, x2, plot.y(g.second), 5, g.colour);
        // the two halves of the worst tenth start together, so stagger their labels
        const nudge = treat && k > 0 ? (k === 1 ? -9 : 9) : 0;
        label(ctx, fixed(g.first, 0), x1 - 10, plot.y(g.first) + nudge, g.colour, 'right');
        label(ctx, `${fixed(g.second, 0)} (${signed(g.second - g.first, 1)})`, x2 + 10, plot.y(g.second) + nudge, g.colour);
      });
    },
    [data, shown, overall, treat],
  );

  const top = groups.top;
  const bottom = groups.bottom;
  const kept = (top.second - overall.m2) / (top.first - overall.m1);

  return (
    <>
      <div className="flex flex-col lg:flex-row">
        <canvas
          ref={scatterRef}
          className="block w-full min-w-0 lg:flex-1"
          style={{ height: SCATTER_HEIGHT }}
          aria-label="A scatter plot of simulated scores on two sittings of a test, with the best and worst tenth on the first sitting highlighted and arrows showing how far each group’s average moved towards the overall average"
        />
        <canvas
          ref={ladderRef}
          className="block h-[280px] w-full border-t border-white/5 lg:h-[400px] lg:w-[360px] lg:border-l lg:border-t-0"
          aria-label="Lines joining each highlighted person’s first score to their second, with a thick line for each group’s average: the best group falls and the worst group rises"
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Share of the variation in scores that is lasting skill (the rest is luck on the day)"
          value={Math.round(share * 100)}
          displayValue={`${Math.round(share * 100)}%`}
          min={0}
          max={100}
          step={5}
          onValueChange={(v) => setShare(v / 100)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={treat} onPressedChange={setTreat} tone="orange">
            Give half of the worst scorers a treatment that does nothing
          </ToggleButton>
          <ActionButton onClick={() => setSeed(seed + 1)}>New sample</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={`${fixed(top.first, 1)} → ${fixed(top.second, 1)}`}
            label={`best tenth: change ${signed(top.second - top.first, 1)}`}
            tone="violet"
          />
          {treat ? (
            <>
              <DemoStat
                value={signed(groups.treated.second - groups.treated.first, 1)}
                label="worst scorers, treated: average change"
                tone="orange"
              />
              <DemoStat
                value={signed(groups.control.second - groups.control.first, 1)}
                label="worst scorers, left alone: average change"
                tone="cyan"
              />
            </>
          ) : (
            <DemoStat
              value={`${fixed(bottom.first, 1)} → ${fixed(bottom.second, 1)}`}
              label={`worst tenth: change ${signed(bottom.second - bottom.first, 1)}`}
              tone="orange"
            />
          )}
          <DemoStat value={`${fixed(overall.s1, 1)} and ${fixed(overall.s2, 1)}`} label="SD of all scores, test 1 and test 2" tone="teal" />
          {!treat && <DemoStat value={fixed(lines.r, 2)} label="correlation between the two tests" tone="amber" />}
        </div>
        <DemoCallout tone={treat ? 'orange' : 'violet'}>
          {treat ? (
            <>
              The {groups.treated.idx.length} treated scorers improved by {signed(groups.treated.second - groups.treated.first, 1)}{' '}
              points on average, while everyone as a whole did not move. It looks like proof that the treatment works.
              But the treatment does nothing at all in this simulation: the {groups.control.idx.length} equally poor
              scorers who were left alone changed by {signed(groups.control.second - groups.control.first, 1)}. The fair
              comparison is between those two groups, and there the only gap is chance.
            </>
          ) : share >= 0.999 ? (
            <>With no luck in the scores, test 2 repeats test 1 exactly and nobody regresses. Bring some luck back in.</>
          ) : (
            <>
              The best tenth were {fixed(top.first - overall.m1, 1)} points above average on test 1 and{' '}
              {fixed(top.second - overall.m2, 1)} above on test 2: they kept about {fixed(100 * kept, 0)}% of their
              lead, close to the {Math.round(share * 100)}% of the variation that is skill. Nobody got worse at
              anything. To come top you need skill and good luck together, and only the skill is still there the
              second time.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Simulated scores for 1,000 people: each score is a fixed skill plus fresh luck on the day, and nothing
          happens between the tests. Violet: the 100 best scorers on test 1. Orange: the 100 worst (with the
          treatment on, the 50 of them who receive it; sky blue marks the 50 left alone as a control group). Dashed
          white: no change. Amber: the average test 2 score at each test 1 score, the regression line. Dashed rings
          show where each group started; arrows show where its average went.
        </DemoNote>
      </DemoControls>
    </>
  );
}

export function RegressionToTheMean() {
  const [view, setView] = useState<View>('heights');
  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <OptionGroup<View>
          aria-label="Which example to show"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'heights', label: 'Parents and children' },
            { value: 'tests', label: 'Test and retest' },
          ]}
        />
      </div>
      {view === 'heights' ? <Heights /> : <Tests />}
    </DemoFrame>
  );
}
