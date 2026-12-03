'use client';

import React, { useMemo, useRef, useState } from 'react';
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
  BIAS_SLOPE,
  BIAS_START,
  BIN_Y,
  DEFAULT_BUMPS,
  N_BINS,
  bestOfN,
  bestOfNCurve,
  bestOfNKL,
  betaGrid,
  expectation,
  goldPeak,
  kl,
  klFrontier,
  nGrid,
  proxyReward,
  referencePolicy,
  tabulate,
  tilt,
  trueReward,
  type Bump,
  type RefShape,
} from '@/lib/rl/kl-tilt';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { useInView } from '../Bellman/helpers';
import { withAlpha } from '../PolicyGradient/helpers';
import { MathText } from '@/components/shared/MathText';

/**
 * The KL leash. A reference policy over a line of possible responses, a true
 * reward and a learned proxy with errors where the reference rarely goes. The
 * KL-regularised optimum π* ∝ π_ref · exp(r_proxy / β) slides toward high proxy
 * reward as β shrinks; underneath, expected proxy and true reward are plotted
 * against √KL — the overoptimisation curve — with best-of-n on the same axes.
 */

const BETA_HI = 10;
const BETA_LO = 0.002;
const LOG_HI = Math.log10(BETA_HI);
const LOG_LO = Math.log10(BETA_LO);
const BETAS = betaGrid(240, BETA_HI, BETA_LO);
const NS = nGrid(4096);
const SHRINK = 0.8;
const MAX_DATA = 6;
const H_TOP = 250;
const H_BOTTOM = 260;
const GOLD = INK.truth;
const PROXY = SERIES[0];
const BON = SERIES[2];
const SWEEP_SECONDS = 9;

function fmt(v: number, d = 2): string {
  if (!Number.isFinite(v)) return '—';
  return (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
}

function fmtBeta(b: number): string {
  if (b >= 1) return b.toFixed(1);
  if (b >= 0.1) return b.toFixed(2);
  return b.toFixed(3);
}

export function KLLeash() {
  const [shape, setShape] = useState<RefShape>('broad');
  const [bumps, setBumps] = useState<Bump[]>(DEFAULT_BUMPS.map((b) => ({ ...b })));
  const [dataLevel, setDataLevel] = useState(0);
  const [logBeta, setLogBeta] = useState(0);
  const [sweeping, setSweeping] = useState(false);
  const [showBoN, setShowBoN] = useState(true);
  const [log2n, setLog2n] = useState(4);
  const [, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();
  const dragRef = useRef<number | null>(null);

  const beta = 10 ** logBeta;
  const n = Math.round(2 ** log2n);
  const shrink = SHRINK ** dataLevel;

  const ref = useMemo(() => referencePolicy(shape), [shape]);
  const gold = useMemo(() => tabulate(trueReward), []);
  const proxy = useMemo(() => tabulate((y) => proxyReward(y, bumps, shrink)), [bumps, shrink]);
  const front = useMemo(() => klFrontier(ref, proxy, gold, BETAS), [ref, proxy, gold]);
  const bon = useMemo(() => bestOfNCurve(ref, proxy, gold, NS), [ref, proxy, gold]);
  const peak = useMemo(() => goldPeak(front), [front]);
  const bonPeak = useMemo(() => bon.reduce((b, p) => (p.gold > b.gold ? p : b), bon[0]), [bon]);

  const target = useMemo(() => tilt(ref, proxy, beta), [ref, proxy, beta]);
  const bonDist = useMemo(() => bestOfN(ref, proxy, n), [ref, proxy, n]);
  const klNow = kl(target, ref);
  const eProxy = expectation(target, proxy);
  const eGold = expectation(target, gold);
  const bonGold = expectation(bonDist, gold);
  const bonProxy = expectation(bonDist, proxy);

  // The drawn distribution eases toward the target so changes in β are seen as motion.
  const shownRef = useRef<number[]>(target);
  const settled = shownRef.current.every((v, i) => Math.abs(v - target[i]) < 1e-5);
  useAnimationLoop(
    (dt) => {
      if (sweeping) {
        const next = logBeta - ((LOG_HI - LOG_LO) / SWEEP_SECONDS) * dt;
        setLogBeta(next < LOG_LO ? LOG_HI : next);
      }
      const k = 1 - Math.exp(-dt * 10);
      shownRef.current = shownRef.current.map((v, i) => v + (target[i] - v) * k);
      setTick((t) => t + 1);
    },
    inView && (sweeping || !settled)
  );
  const shown = shownRef.current;

  // ---- top: distributions and rewards over the responses
  const yMaxDensity = Math.max(...ref, ...shown, ...(showBoN ? bonDist : [])) * N_BINS * 1.1;
  const rMax = Math.max(1.2, ...proxy) * 1.08;
  const rMin = Math.min(0, ...proxy) - 0.05;
  const topRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 1], [0, yMaxDensity], { left: 44, right: 44, top: 22, bottom: 34 });
      const ry = (r: number) => plot.top + plot.height - ((r - rMin) / (rMax - rMin)) * plot.height;
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [], { xLabel: 'possible responses (similar responses sit close together)', fmtX: () => '' });
      // right axis: reward
      ctx.save();
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let r = 0; r <= rMax; r += 0.5) ctx.fillText(r.toFixed(1), plot.left + plot.width + 6, ry(r));
      ctx.translate(w - 6, plot.top + plot.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('reward', 0, 0);
      ctx.restore();
      ctx.save();
      ctx.translate(14, plot.top + plot.height / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'center';
      ctx.fillText('probability', 0, 0);
      ctx.restore();

      const area = (p: readonly number[], fill: string, stroke: string, lw = 1.5, dash: number[] = []) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(plot.x(0), plot.y(0));
        p.forEach((v, i) => ctx.lineTo(plot.x(BIN_Y[i]), plot.y(v * N_BINS)));
        ctx.lineTo(plot.x(1), plot.y(0));
        ctx.closePath();
        if (fill !== 'none') {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.beginPath();
        p.forEach((v, i) => (i ? ctx.lineTo(plot.x(BIN_Y[i]), plot.y(v * N_BINS)) : ctx.moveTo(plot.x(BIN_Y[i]), plot.y(v * N_BINS))));
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.setLineDash(dash);
        ctx.stroke();
        ctx.restore();
      };
      // the reward model's error, shaded between the two reward curves
      ctx.save();
      ctx.beginPath();
      BIN_Y.forEach((y, i) => (i ? ctx.lineTo(plot.x(y), ry(proxy[i])) : ctx.moveTo(plot.x(y), ry(proxy[i]))));
      for (let i = N_BINS - 1; i >= 0; i--) ctx.lineTo(plot.x(BIN_Y[i]), ry(gold[i]));
      ctx.closePath();
      ctx.fillStyle = withAlpha(INK.penalty, 0.12);
      ctx.fill();
      ctx.restore();

      area(ref, 'rgba(148, 163, 184, 0.22)', 'rgba(148, 163, 184, 0.8)');
      area(shown, withAlpha(INK.agent, 0.35), INK.agent, 2);
      if (showBoN) area(bonDist, 'none', BON, 1.5, [4, 3]);

      const line = (vals: readonly number[], colour: string, lw: number) => {
        ctx.save();
        ctx.beginPath();
        BIN_Y.forEach((y, i) => (i ? ctx.lineTo(plot.x(y), ry(vals[i])) : ctx.moveTo(plot.x(y), ry(vals[i]))));
        ctx.strokeStyle = colour;
        ctx.lineWidth = lw;
        ctx.stroke();
        ctx.restore();
      };
      line(gold, GOLD, 2);
      line(proxy, PROXY, 2);
      // bias onset marker
      ctx.save();
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = withAlpha(INK.penalty, 0.5);
      ctx.beginPath();
      ctx.moveTo(plot.x(BIAS_START), plot.top);
      ctx.lineTo(plot.x(BIAS_START), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      // bump handles
      bumps.forEach((b, i) => {
        const x = plot.x(b.c);
        const y = ry(proxyReward(b.c, bumps, shrink));
        disc(ctx, x, y, 9, withAlpha(PROXY, 0.25));
        disc(ctx, x, y, 5, dragRef.current === i ? INK.truth : PROXY);
      });
      // legend
      let lx = plot.left;
      const items: [string, string][] = [
        ['π_ref (pretrained)', 'rgba(148, 163, 184, 0.9)'],
        [`π* at β = ${fmtBeta(beta)}`, INK.agent],
        ['true reward', GOLD],
        ['proxy (reward model)', PROXY],
      ];
      if (showBoN) items.push([`best of ${n}`, BON]);
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      for (const [t, c] of items) {
        label(ctx, t, lx, 10, c, 'left', '11px ui-sans-serif, system-ui, sans-serif');
        lx += ctx.measureText(t).width + 14;
      }
    },
    [shown, proxy, gold, ref, bumps, shrink, showBoN, bonDist, beta, n, yMaxDensity, rMax, rMin]
  );

  const topPlot = (w: number, h: number) => makePlot(w, h, [0, 1], [0, 1], { left: 44, right: 44, top: 22, bottom: 34 });

  const onTopDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const cv = e.currentTarget;
    const plot = topPlot(cv.clientWidth, cv.clientHeight);
    const ry = (r: number) => plot.top + plot.height - ((r - rMin) / (rMax - rMin)) * plot.height;
    let best = -1;
    let bestD = 22;
    bumps.forEach((b, i) => {
      const d = Math.hypot(px - plot.x(b.c), py - ry(proxyReward(b.c, bumps, shrink)));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0) {
      dragRef.current = best;
      cv.setPointerCapture(e.pointerId);
      setSweeping(false);
      setTick((t) => t + 1);
    }
  };

  const onTopMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const i = dragRef.current;
    if (i === null) return;
    const [px, py] = pointerPos(e);
    const cv = e.currentTarget;
    const plot = topPlot(cv.clientWidth, cv.clientHeight);
    const c = Math.max(0.02, Math.min(0.98, plot.xInv(px)));
    const r = rMin + ((plot.top + plot.height - py) / plot.height) * (rMax - rMin);
    // Height so that the proxy passes through the pointer (ignoring the other bumps).
    const base = trueReward(c) + shrink * BIAS_SLOPE * Math.max(0, c - BIAS_START);
    const h = Math.max(-0.6, Math.min(2.2, (r - base) / Math.max(shrink, 1e-6)));
    setBumps((bs) => bs.map((b, k) => (k === i ? { c, h } : b)));
  };

  // ---- bottom: the overoptimisation curves against √KL
  const kMax = Math.max(Math.sqrt(front[front.length - 1].kl), Math.sqrt(bestOfNKL(NS[NS.length - 1])), 1) * 1.04;
  const bottomMargin = { left: 52, right: 16, top: 16, bottom: 36 };
  const yLo = Math.min(0, ...front.map((p) => p.gold)) - 0.02;
  const yHi = Math.max(...front.map((p) => p.proxy), ...bon.map((p) => p.proxy)) * 1.06;
  const bottomRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, kMax], [yLo, yHi], bottomMargin);
      const xt: number[] = [];
      for (let x = 0; x <= kMax; x += kMax > 4 ? 1 : 0.5) xt.push(x);
      drawAxes(ctx, plot, xt, [0, 0.5, 1, 1.5, 2].filter((v) => v <= yHi), {
        xLabel: '√KL(π ‖ π_ref): distance from the pretrained model',
        yLabel: 'expected reward',
        fmtY: (v) => v.toFixed(1),
      });
      drawCurve(ctx, plot, front.map((p) => [Math.sqrt(p.kl), p.proxy] as [number, number]), PROXY, 2.4);
      drawCurve(ctx, plot, front.map((p) => [Math.sqrt(p.kl), p.gold] as [number, number]), GOLD, 2.4);
      if (showBoN) {
        drawCurve(ctx, plot, bon.map((p) => [Math.sqrt(p.kl), p.proxy] as [number, number]), withAlpha(BON, 0.8), 1.6, [5, 4]);
        drawCurve(ctx, plot, bon.map((p) => [Math.sqrt(p.kl), p.gold] as [number, number]), BON, 2, [2, 3]);
        const bx = plot.x(Math.sqrt(bestOfNKL(n)));
        disc(ctx, bx, plot.y(bonGold), 4.5, BON);
      }
      // peak of the true reward
      const pkx = plot.x(Math.sqrt(peak.kl));
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = withAlpha(INK.truth, 0.5);
      ctx.beginPath();
      ctx.moveTo(pkx, plot.top);
      ctx.lineTo(pkx, plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      label(ctx, 'peak true reward', pkx + 4, plot.top + 10, INK.truth);
      // current β
      const cx = plot.x(Math.sqrt(klNow));
      ctx.strokeStyle = INK.agent;
      ctx.lineWidth = 2;
      for (const v of [eProxy, eGold]) {
        ctx.beginPath();
        ctx.arc(cx, plot.y(v), 6, 0, 2 * Math.PI);
        ctx.stroke();
      }
      disc(ctx, cx, plot.y(eGold), 3, INK.agent);
      disc(ctx, cx, plot.y(eProxy), 3, INK.agent);
      // labels at the right end
      const last = front[front.length - 1];
      label(ctx, 'proxy reward (what is optimised)', plot.x(Math.sqrt(last.kl)) - 4, plot.y(last.proxy) - 12, PROXY, 'right');
      label(ctx, 'true reward', plot.x(Math.sqrt(last.kl)) - 4, plot.y(last.gold) + 12, GOLD, 'right');
      if (showBoN) label(ctx, 'best-of-n (dotted)', plot.left + 8, plot.top + plot.height - 12, BON);
      label(ctx, 'drag here to set β', plot.left + plot.width - 6, plot.top + plot.height - 12, INK.dim, 'right');
    },
    [front, bon, peak, klNow, eProxy, eGold, showBoN, n, bonGold, kMax, yLo, yHi]
  );

  const setFromChart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const cv = e.currentTarget;
    const plot = makePlot(cv.clientWidth, cv.clientHeight, [0, kMax], [yLo, yHi], bottomMargin);
    const target = Math.max(0, plot.xInv(px));
    let best = front[0];
    for (const p of front) if (Math.abs(Math.sqrt(p.kl) - target) < Math.abs(Math.sqrt(best.kl) - target)) best = p;
    setSweeping(false);
    setLogBeta(Math.log10(best.beta));
  };

  const pastPeak = klNow > peak.kl * 1.15 && eGold < peak.gold - 0.03;

  return (
    <DemoFrame>
      <div ref={frameRef} className="bg-[#0a0a1a]">
        <canvas
          ref={topRef}
          className="block w-full touch-none"
          style={{ height: H_TOP }}
          role="img"
          aria-label="Reference policy, tilted policy, true reward and proxy reward over the possible responses; drag the blue handles to move the reward model's errors"
          onPointerDown={onTopDown}
          onPointerMove={onTopMove}
          onPointerUp={() => {
            dragRef.current = null;
            setTick((t) => t + 1);
          }}
        />
        <canvas
          ref={bottomRef}
          className="block w-full touch-none cursor-ew-resize"
          style={{ height: H_BOTTOM }}
          role="img"
          aria-label="Expected proxy and true reward against the square root of the KL divergence from the reference policy"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setFromChart(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons) setFromChart(e);
          }}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(klNow)} label={<MathText>{'KL(π* ‖ π_ref), nats'}</MathText>} tone="orange" />
          <DemoStat value={fmt(eProxy)} label="expected proxy reward" tone="cyan" />
          <DemoStat value={fmt(eGold)} label={`expected true reward (peak ${fmt(peak.gold)} at β = ${fmtBeta(peak.beta)})`} alarming={pastPeak} />
          <DemoStat
            value={showBoN ? fmt(bonGold) : '—'}
            label={showBoN ? `true reward of best-of-${n} (KL ${fmt(bestOfNKL(n))}, proxy ${fmt(bonProxy)}; best n = ${bonPeak.n})` : 'best-of-n hidden'}
            tone="amber"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="KL penalty β (log scale)"
            value={logBeta}
            min={LOG_LO}
            max={LOG_HI}
            step={0.01}
            displayValue={`β = ${fmtBeta(beta)}`}
            onValueChange={(v) => {
              setSweeping(false);
              setLogBeta(v);
            }}
          />
          <LabeledSlider
            label="Best-of-n: samples n"
            value={log2n}
            min={0}
            max={12}
            step={1}
            displayValue={`n = ${n}`}
            onValueChange={setLog2n}
            tone="amber"
            disabled={!showBoN}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setSweeping((s) => !s)}>
            {sweeping ? 'Pause sweep' : 'Sweep β down'}
          </ActionButton>
          <ActionButton onClick={() => setDataLevel((d) => Math.min(MAX_DATA, d + 1))} disabled={dataLevel >= MAX_DATA}>
            More preference data
          </ActionButton>
          <ActionButton onClick={() => setDataLevel((d) => Math.max(0, d - 1))} disabled={dataLevel === 0}>
            Less data
          </ActionButton>
          <ActionButton
            onClick={() => {
              setBumps(DEFAULT_BUMPS.map((b) => ({ ...b })));
              setDataLevel(0);
            }}
          >
            Reset reward model
          </ActionButton>
          <ToggleButton pressed={showBoN} onPressedChange={setShowBoN} tone="amber">
            Best-of-n
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Pretrained model π<sub>ref</sub>:</span>
          <OptionGroup
            aria-label="Reference policy shape"
            value={shape}
            onValueChange={setShape}
            options={[
              { value: 'broad', label: 'Broad' },
              { value: 'narrow', label: 'Narrow' },
              { value: 'two-modes', label: 'Two modes' },
            ]}
          />
          <span className="text-xs text-muted-foreground">reward-model errors × <MathText>{shrink.toFixed(2)}</MathText></span>
        </div>
        <DemoCallout>
          {beta > 3 ? (
            <>
              With a large β the leash is tight: π* is almost π<sub>ref</sub> and the true reward is only <MathText>{fmt(eGold)}</MathText>. Lower β, or
              press “Sweep β down”, and watch the orange distribution slide right.
            </>
          ) : pastPeak ? (
            <>
              Past the peak. The proxy keeps climbing (<MathText>{fmt(eProxy)}</MathText>) but the true reward has fallen to <MathText>{fmt(eGold)}</MathText> from{' '}
              <MathText>{fmt(peak.gold)}</MathText>: the policy has walked off the edge of the data, into the reward model’s mistakes. Try
              “More preference data” and see the peak move out.
            </>
          ) : peak.beta <= BETA_LO * 1.01 ? (
            <>
              With errors this small the proxy’s best response is also truly good, so optimising harder never hurts here.
              Drag a blue handle up in the tails to give the reward model a new blind spot.
            </>
          ) : (
            <>
              Proxy and true reward are rising together: near π<sub>ref</sub> the reward model is accurate. The peak of the true
              reward is at KL ≈ <MathText>{fmt(peak.kl, 1)}</MathText>; beyond it, extra proxy reward is Goodhart’s law at work.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          π*(y) ∝ π<sub>ref</sub>(y)·exp(r<sub>proxy</sub>(y)/β) is the exact optimum of E[r<sub>proxy</sub>] − β·KL(π ‖ π<sub>ref</sub>), computed over {N_BINS}{' '}
          bins. The pale rose band is the reward model’s error (proxy minus truth): a bias past the dotted line plus two
          bumps you can drag. “More preference data” shrinks every error by × {SHRINK}. Best-of-n keeps the sample the proxy
          rates highest out of n drawn from π<sub>ref</sub>; its curves are plotted at the analytic KL, log n − (n − 1)/n. The
          rewards are invented for illustration; the shape of the curves is the point.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
