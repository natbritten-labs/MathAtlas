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
  INK,
  clear,
  drawAxes,
  drawFunction,
  drawLabel,
  drawPoint,
  drawScreenText,
  makeView,
  useAnimationFrame,
  useCanvas,
  zoomBox,
  type PlotBox,
} from '@/components/Calculus/shared/plot';
import { formatNumber } from '@/lib/calculus/expr';
import type { Fn1 } from '@/lib/calculus/numeric';
import { checkDelta, fillRemovable, largestDelta, twoSidedLimit } from '@/lib/calculus/limits';

/**
 * The ε–δ definition as a construction. Choose the tolerance ε around the
 * claimed limit L (the horizontal band); the demo finds the largest δ (the
 * vertical strip around a) that keeps the whole graph inside the band, apart
 * from x = a itself. Green is inside, red escapes. When L is wrong, or the
 * function jumps, small enough ε leaves no δ at all.
 */

const HEIGHT = 420;
const EPS_MIN = -3;
const EPS_MAX = 0.3;

type CaseId = 'square' | 'sqrt' | 'hole' | 'wiggle' | 'wrong' | 'jump';

interface DeltaCase {
  label: string;
  formula: string;
  f: Fn1;
  a: number;
  L: number;
  box: PlotBox;
  /** the size of ε at which `box` is the natural view */
  eps0: number;
}

const step: Fn1 = (x) => (x < 0 ? 1 + x / 3 : 2 + x / 3);

const CASES: Record<CaseId, DeltaCase> = {
  square: { label: 'x² at 1', formula: 'f(x) = x²', f: (x) => x * x, a: 1, L: 1, box: { xMin: -0.5, xMax: 2.5, yMin: -1.5, yMax: 3.5 }, eps0: 1 },
  sqrt: { label: '√x at 4', formula: 'f(x) = √x', f: Math.sqrt, a: 4, L: 2, box: { xMin: 0, xMax: 8, yMin: 0.5, yMax: 3.5 }, eps0: 0.6 },
  hole: {
    label: 'A hole',
    formula: 'f(x) = (x² − 1)/(x − 1)',
    f: (x) => (x * x - 1) / (x - 1),
    a: 1,
    L: 2,
    box: { xMin: -0.5, xMax: 2.5, yMin: 0, yMax: 4 },
    eps0: 1,
  },
  wiggle: {
    label: 'x sin(1/x) at 0',
    formula: 'f(x) = x sin(1/x)',
    f: fillRemovable((x) => x * Math.sin(1 / x)),
    a: 0,
    L: 0,
    box: { xMin: -1, xMax: 1, yMin: -1, yMax: 1 },
    eps0: 0.6,
  },
  wrong: { label: 'A wrong claim', formula: 'f(x) = x², claimed L = 1.25', f: (x) => x * x, a: 1, L: 1.25, box: { xMin: -0.5, xMax: 2.5, yMin: -1.25, yMax: 3.75 }, eps0: 1 },
  jump: { label: 'A jump', formula: 'f(x) = 1 + x/3 (x < 0), 2 + x/3 (x ≥ 0)', f: step, a: 0, L: 1.5, box: { xMin: -2, xMax: 2, yMin: -0.5, yMax: 3.5 }, eps0: 1 },
};

const fmt = (v: number, d = 4) => formatNumber(v, d).replace('-', '−');
const N_INSET = 44;

export function EpsilonDelta() {
  const [caseId, setCaseId] = useState<CaseId>('square');
  const [L, setL] = useState(1);
  const [epsExp, setEpsExp] = useState(-0.3);
  const [manual, setManual] = useState(false);
  const [deltaExp, setDeltaExp] = useState(-0.7);
  const [follow, setFollow] = useState(true);
  const [shrinking, setShrinking] = useState(false);
  const c = CASES[caseId];
  const { f, a } = c;
  const eps = 10 ** epsExp;
  const deltaMax = Math.min(a - c.box.xMin, c.box.xMax - a);

  const truth = useMemo(() => twoSidedLimit(f, a).limit, [f, a]);
  const best = useMemo(() => largestDelta(f, a, L, eps, deltaMax), [f, a, L, eps, deltaMax]);
  const delta = manual ? Math.min(deltaMax, 10 ** deltaExp) : best.delta;
  const check = useMemo(() => checkDelta(f, a, L, eps, delta), [f, a, L, eps, delta]);
  const works = manual ? check.works && delta <= best.delta * (1 + 1e-9) : best.delta > 0;

  // δ as a function of ε, for the inset
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= N_INSET; i++) {
      const e = 10 ** (EPS_MIN + ((EPS_MAX - EPS_MIN) * i) / N_INSET);
      pts.push([e, largestDelta(f, a, L, e, deltaMax).delta]);
    }
    return pts;
  }, [f, a, L, deltaMax]);

  // the largest sampled ε with no working δ, if any
  const failsBelow = useMemo(() => {
    const i = curve.reduce((m, [, d], k) => (d === 0 ? k : m), -1);
    if (i < 0) return 0;
    if (i === curve.length - 1) return curve[i][0];
    // refine the threshold between the last failing ε and the next sample
    let lo = curve[i][0];
    let hi = curve[i + 1][0];
    for (let k = 0; k < 20; k++) {
      const mid = Math.sqrt(lo * hi);
      if (largestDelta(f, a, L, mid, deltaMax).delta === 0) lo = mid;
      else hi = mid;
    }
    return lo;
  }, [curve, f, a, L, deltaMax]);

  useAnimationFrame((dt) => {
    const next = epsExp - dt * 0.45;
    if (next <= EPS_MIN) {
      setEpsExp(EPS_MIN);
      setShrinking(false);
    } else setEpsExp(next);
  }, shrinking);

  const box = follow ? zoomBox(c.box, a, L, Math.max(1e-3, Math.min(1, eps / c.eps0))) : c.box;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView(box, width, height);
      clear(ctx, view);
      // ε band
      const yTop = view.sy(L + eps);
      const yBot = view.sy(L - eps);
      ctx.fillStyle = 'rgba(253, 230, 138, 0.10)';
      ctx.fillRect(0, yTop, width, yBot - yTop);
      // δ strip
      const xLeft = view.sx(a - delta);
      const xRight = view.sx(a + delta);
      ctx.fillStyle = 'rgba(167, 139, 250, 0.13)';
      ctx.fillRect(xLeft, 0, xRight - xLeft, height);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.75)';
      ctx.beginPath();
      ctx.moveTo(0, yTop);
      ctx.lineTo(width, yTop);
      ctx.moveTo(0, yBot);
      ctx.lineTo(width, yBot);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.8)';
      ctx.beginPath();
      ctx.moveTo(xLeft, 0);
      ctx.lineTo(xLeft, height);
      ctx.moveTo(xRight, 0);
      ctx.lineTo(xRight, height);
      ctx.stroke();
      ctx.setLineDash([]);

      drawFunction(ctx, view, f, { color: 'rgba(56, 189, 248, 0.55)', samples: caseId === 'wiggle' ? 3000 : undefined });
      // the graph inside the δ strip, green where it stays in the band and red where it escapes
      if (delta > 0) {
        const n = 900;
        ctx.lineWidth = 3.25;
        ctx.lineCap = 'round';
        let prev: [number, number] | null = null;
        for (let i = -n; i <= n; i++) {
          const x = a + (delta * i) / n;
          if (i === 0) {
            prev = null;
            continue;
          }
          const y = f(x);
          if (!Number.isFinite(y)) {
            prev = null;
            continue;
          }
          if (prev && Math.abs(view.sy(y) - view.sy(prev[1])) < height) {
            const inside = Math.abs((y + prev[1]) / 2 - L) < eps && Math.abs(y - L) < eps;
            ctx.strokeStyle = inside ? INK.good : INK.bad;
            ctx.beginPath();
            ctx.moveTo(view.sx(prev[0]), view.sy(prev[1]));
            ctx.lineTo(view.sx(x), view.sy(y));
            ctx.stroke();
          }
          prev = [x, y];
        }
      }
      // the claimed limit, and f(a) if it exists
      drawPoint(ctx, view, a, L, { color: INK.highlight, r: 5.5, hollow: true });
      const fa = f(a);
      if (Number.isFinite(fa) && Math.abs(fa - L) > 1e-12) drawPoint(ctx, view, a, fa, { color: INK.f, r: 4.5 });
      if (manual && !check.works) drawPoint(ctx, view, check.worstX, f(check.worstX), { color: INK.bad, r: 6 });
      drawLabel(ctx, view, 'L + ε', view.xMin, L + eps, { color: INK.highlight, dx: 6, dy: -3 });
      drawLabel(ctx, view, 'L − ε', view.xMin, L - eps, { color: INK.highlight, dx: 6, dy: 14 });
      if (xRight - xLeft > 40) drawLabel(ctx, view, `a ± δ`, a + delta, view.yMin, { color: INK.violet, dx: 4, dy: -6 });
      drawScreenText(ctx, c.formula, 10, 8, { color: INK.f });

      // inset: δ against ε on log–log axes
      const iw = Math.min(170, width * 0.38);
      const ih = 112;
      const ix = width - iw - 10;
      const iy = 10;
      ctx.fillStyle = 'rgba(15, 15, 36, 0.92)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.fillRect(ix, iy, iw, ih);
      ctx.strokeRect(ix + 0.5, iy + 0.5, iw - 1, ih - 1);
      const lx = (e: number) => ix + 26 + ((Math.log10(e) - EPS_MIN) / (EPS_MAX - EPS_MIN)) * (iw - 34);
      const dMinExp = Math.log10(deltaMax) - 4;
      const ly = (d: number) => iy + ih - 18 - ((Math.log10(d) - dMinExp) / 4) * (ih - 30);
      ctx.strokeStyle = INK.violet;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      let started = false;
      for (const [e, d] of curve) {
        if (d <= 0) {
          started = false;
          ctx.fillStyle = INK.bad;
          ctx.fillRect(lx(e) - 1, iy + ih - 18, 2, 5);
          continue;
        }
        const yy = Math.max(iy + 4, Math.min(iy + ih - 18, ly(d)));
        if (started) ctx.lineTo(lx(e), yy);
        else ctx.moveTo(lx(e), yy);
        started = true;
      }
      ctx.stroke();
      if (delta > 0) {
        ctx.fillStyle = INK.highlight;
        ctx.beginPath();
        ctx.arc(lx(eps), Math.max(iy + 4, Math.min(iy + ih - 18, ly(delta))), 3.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      drawScreenText(ctx, 'δ', ix + 8, iy + 6, { color: INK.violet, font: 'italic 12px Georgia, serif' });
      drawScreenText(ctx, 'ε →', ix + iw - 8, iy + ih - 14, { color: INK.highlight, align: 'right', font: 'italic 11px Georgia, serif' });
      drawScreenText(ctx, 'log–log', ix + 26, iy + 6, { color: INK.muted, font: '9px ui-sans-serif, system-ui, sans-serif' });
    },
    [box, f, a, L, eps, delta, curve, manual, check, caseId, c.formula]
  );

  let callout: React.ReactNode;
  if (manual) {
    callout = works ? (
      <>
        δ = {fmt(delta)} works: every x in the strip, other than a itself, gives f(x) inside the band. Any δ up to{' '}
        {fmt(best.delta)} would do.
      </>
    ) : (
      <>
        δ = {fmt(delta)} fails: at x = {fmt(check.worstX, 6)} the graph is {fmt(check.worstGap)} away from L, more than
        ε = {fmt(eps)}. {best.delta > 0 ? `Shrink δ to ${fmt(best.delta)} or less.` : 'No smaller δ helps either.'}
      </>
    );
  } else if (best.delta > 0 && failsBelow > 0) {
    callout = (
      <>
        For this generous ε = {fmt(eps)} a δ exists ({fmt(best.delta)}), but that is not enough: the definition demands
        one for every ε. Shrink ε below about {fmt(failsBelow, 2)} (the red ticks in the inset) and no δ works at all, so{' '}
        {fmt(L)} is not the limit.
      </>
    );
  } else if (best.delta > 0) {
    callout = (
      <>
        For ε = {fmt(eps)} the largest δ that works is {fmt(best.delta)}
        {Math.abs(best.left - best.right) > 1e-3 * best.delta
          ? ` (the left side allows ${fmt(best.left)}, the right ${fmt(best.right)}; δ must suit both)`
          : ''}
        . Shrink ε and δ shrinks with it, but it never reaches zero. That is exactly what lim f(x) = {fmt(L)} means.
      </>
    );
  } else {
    callout =
      caseId === 'jump' ? (
        <>
          No δ works. Arbitrarily close to 0 the graph takes values near 1 on the left and near 2 on the right, and a band
          of half-width {fmt(eps)} cannot hold both. Any band narrower than ½ fails for every choice of L: there is no
          limit.
        </>
      ) : (
        <>
          No δ works for ε = {fmt(eps)}: arbitrarily close to a the graph sits outside the band. The function is heading
          for {truth?.kind === 'finite' ? fmt(truth.value) : 'something else'}, not {fmt(L)}. Drag L to the true limit and every ε has a δ again.
        </>
      );
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Epsilon band around L = ${fmt(L)} and delta strip around a = ${fmt(a)} on the graph of ${c.formula}`}
      />
      <DemoControls>
        <OptionGroup<CaseId>
          aria-label="Example"
          value={caseId}
          onValueChange={(id) => {
            setCaseId(id);
            setL(CASES[id].L);
            setShrinking(false);
            setEpsExp(id === 'jump' ? -0.1 : -0.3);
          }}
          options={(Object.keys(CASES) as CaseId[]).map((k) => ({ value: k, label: CASES[k].label }))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="ε, the tolerance around L"
            value={epsExp}
            displayValue={fmt(eps)}
            min={EPS_MIN}
            max={EPS_MAX}
            step={0.01}
            tone="amber"
            onValueChange={(v) => {
              setShrinking(false);
              setEpsExp(v);
            }}
          />
          <LabeledSlider
            label="Claimed limit L"
            value={L}
            displayValue={fmt(L)}
            min={c.L - 1}
            max={c.L + 1}
            step={0.01}
            onValueChange={setL}
          />
        </div>
        {manual && (
          <LabeledSlider
            label="δ, your choice"
            value={deltaExp}
            displayValue={fmt(delta)}
            min={Math.log10(deltaMax) - 4}
            max={Math.log10(deltaMax)}
            step={0.01}
            tone="violet"
            onValueChange={setDeltaExp}
          />
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(eps)} label="ε" tone="amber" />
          <DemoStat value={best.delta > 0 ? fmt(best.delta) : 'none'} label="largest δ that works" tone="violet" alarming={best.delta === 0} />
          <DemoStat value={works ? 'holds' : 'fails'} label={manual ? 'your δ' : 'the definition'} alarming={!works} tone="emerald" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setShrinking((s) => !s)}>
            {shrinking ? 'Stop' : 'Shrink ε'}
          </ActionButton>
          <ToggleButton
            pressed={manual}
            onPressedChange={(on) => {
              setManual(on);
              if (on) setDeltaExp(Math.log10(Math.max(best.delta, deltaMax * 1e-4)) + 0.25);
            }}
          >
            Choose δ myself
          </ToggleButton>
          <ToggleButton pressed={follow} onPressedChange={setFollow}>
            Zoom with ε
          </ToggleButton>
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The largest δ is found by scanning outward from a on both sides and pinning down the first escape by bisection,
          so a spike narrower than the scan could slip through. The inset plots that δ against ε on logarithmic axes; red
          ticks along its floor mark tolerances with no δ at all. With “Zoom with ε” on, the view shrinks with ε, so a
          working limit looks the same at every scale while a failing one drifts out of the band.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
