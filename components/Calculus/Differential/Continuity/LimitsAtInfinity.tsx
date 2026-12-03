'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import {
  INK,
  clear,
  drawAxes,
  drawFunction,
  drawLine,
  drawScreenText,
  makeView,
  useAnimationFrame,
  useCanvas,
  type PlotBox,
} from '@/components/Calculus/shared/plot';
import { compile1, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { asymptoteOf, dominantTerms, polyText, rationalFromExpr, type Asymptote } from '@/lib/calculus/asymptotics';
import { autoRange } from '@/lib/calculus/limits';
import { MathText } from '@/components/shared/MathText';

/**
 * Zooming out. Widen the window up to a million units and watch what
 * survives: horizontal and slant asymptotes for rational functions (read off
 * the leading terms of the formula itself), and the race between logarithms,
 * powers and exponentials — where eˣ/x¹⁰ seems to die away before it
 * explodes.
 */

const MAIN_H = 360;
const RACE_H = 250;
const W_MIN = 1;
const W_MAX = 6;

type Frame = 'centred' | 'right';

interface Preset {
  label: string;
  value: string;
  frame: Frame;
  /** fixed y-range, or null to scale y with the window */
  y: [number, number] | null;
  /** asymptote for non-rational presets, as x → +∞ */
  asymptote?: Asymptote;
  note: string;
}

const PRESETS: Preset[] = [
  {
    label: '(2x² + 1)/(x² − 4)',
    value: '(2x^2 + 1)/(x^2 - 4)',
    frame: 'centred',
    y: [-6, 10],
    note: 'Near the origin the poles at x = ±2 dominate the picture; from far away only the horizontal line y = 2 is left.',
  },
  {
    label: '(x² + 1)/x',
    value: '(x^2 + 1)/x',
    frame: 'centred',
    y: null,
    note: '(x² + 1)/x = x + 1/x. The 1/x part fades, so the graph hugs the slant line y = x.',
  },
  {
    label: 'x/eˣ',
    value: 'x/e^x',
    frame: 'right',
    y: [-1, 1],
    asymptote: { kind: 'horizontal', y: 0 },
    note: 'For x > 0 the exponential in the denominator wins: x/eˣ peaks at 1/e when x = 1, then dies away to 0.',
  },
  {
    label: 'sin(x)/x',
    value: 'sin(x)/x',
    frame: 'centred',
    y: [-0.4, 1.2],
    asymptote: { kind: 'horizontal', y: 0 },
    note: 'Not a ratio of polynomials, but squeezed: |sin(x)/x| ≤ 1/|x|, so the wiggles are crushed onto y = 0. It crosses its asymptote infinitely often, which asymptotes are allowed to do.',
  },
  {
    label: 'eˣ/x¹⁰',
    value: 'e^x/x^10',
    frame: 'right',
    y: [-0.5, 4],
    note: 'Who wins eventually? From x = 1 to 10 the x¹⁰ races ahead and the ratio plunges to about 2 × 10⁻⁶. Past x ≈ 35.8 the exponential overtakes for good and the ratio explodes.',
  },
];

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : '—');
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const lineText = (m: number, b: number) =>
  `${m === 1 ? '' : m === -1 ? '−' : fmt(m)}x${Math.abs(b) < 1e-12 ? '' : `${b < 0 ? ' − ' : ' + '}${fmt(Math.abs(b))}`}`;
const sup = (n: number) => String(n).replace(/\d/g, (c) => SUP[+c]).replace('-', '⁻');

/** A number given by its log₁₀, written plainly or as m × 10ᵏ. */
function fromLog(l: number): string {
  if (l < 5 && l > -3) return fmt(10 ** l, 4);
  const k = Math.floor(l);
  const m = 10 ** (l - k);
  return `${m.toFixed(2)} × 10${sup(k)}`;
}

const RACERS: { name: string; color: string; log10: (x: number) => number }[] = [
  { name: 'ln x', color: INK.white, log10: (x) => Math.log10(Math.log(x)) },
  { name: 'x⁰·¹', color: INK.ddf, log10: (x) => 0.1 * Math.log10(x) },
  { name: '√x', color: INK.good, log10: (x) => 0.5 * Math.log10(x) },
  { name: 'x', color: INK.f, log10: (x) => Math.log10(x) },
  { name: 'x³', color: INK.violet, log10: (x) => 3 * Math.log10(x) },
  { name: 'eˣ', color: INK.df, log10: (x) => x * Math.LOG10E },
];

export function LimitsAtInfinity() {
  const [source, setSource] = useState(PRESETS[0].value);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].value));
  const [wExp, setWExp] = useState(1);
  const [zooming, setZooming] = useState(false);
  const preset = PRESETS.find((p) => p.value === source);
  const W = 10 ** wExp;

  const { f, rational, asymptote } = useMemo(() => {
    const r = rationalFromExpr(expr);
    return { f: compile1(expr), rational: r, asymptote: r ? asymptoteOf(r) : null };
  }, [expr]);
  const shownAsymptote = asymptote ?? preset?.asymptote ?? null;

  // a y-range for typed functions, chosen once from the formula
  const customY = useMemo<[number, number] | null>(() => {
    if (preset) return preset.y;
    if (asymptote?.kind === 'horizontal') return [asymptote.y - 4, asymptote.y + 4];
    if (asymptote) return null;
    return autoRange(f, -10, 10);
  }, [preset, asymptote, f]);

  useAnimationFrame((dt) => {
    const next = wExp + dt * 0.55;
    if (next >= W_MAX) {
      setWExp(W_MAX);
      setZooming(false);
    } else setWExp(next);
  }, zooming);

  const frame: Frame = preset?.frame ?? 'centred';
  const box: PlotBox = useMemo(() => {
    const [xMin, xMax] = frame === 'right' ? [-0.1 * W, 0.9 * W] : [-W / 2, W / 2];
    const y = customY ?? [-0.4 * W, 0.4 * W];
    return { xMin, xMax, yMin: y[0], yMax: y[1] };
  }, [W, frame, customY]);

  const main = useCanvas(
    (ctx, width, height) => {
      const view = makeView(box, width, height);
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      if (shownAsymptote?.kind === 'horizontal') drawLine(ctx, view, 0, shownAsymptote.y, 0, { color: INK.highlight, width: 1.5, dash: [7, 6] });
      if (shownAsymptote?.kind === 'slant') drawLine(ctx, view, 0, shownAsymptote.b, shownAsymptote.m, { color: INK.highlight, width: 1.5, dash: [7, 6] });
      drawFunction(ctx, view, f, { samples: 3000 });
      drawScreenText(ctx, `window ${fmt(box.xMax - box.xMin, 3)} wide`, 10, 8, { color: INK.highlight });
      drawScreenText(ctx, `f(x) = ${toText(expr)}`, width - 10, 8, { color: INK.f, align: 'right' });
    },
    [box, f, shownAsymptote, expr]
  );

  // the race: log–log, x from 1 to the window size
  const X = Math.max(10, W);
  const race = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const padL = 38;
      const padB = 22;
      const padT = 10;
      const padR = 64;
      const lx = Math.log10(X);
      const yTop = Math.max(3, 3 * lx + 0.5);
      const yBot = -1;
      const sx = (l: number) => padL + (l / lx) * (width - padL - padR);
      const sy = (l: number) => padT + ((yTop - l) / (yTop - yBot)) * (height - padT - padB);
      // decade grid
      ctx.strokeStyle = INK.grid;
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.lineWidth = 1;
      const xStep = Math.max(1, Math.round(lx / 6));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let k = 0; k <= lx + 1e-9; k += xStep) {
        ctx.beginPath();
        ctx.moveTo(sx(k), padT);
        ctx.lineTo(sx(k), height - padB);
        ctx.stroke();
        ctx.fillText(`10${sup(k)}`, sx(k), height - padB + 4);
      }
      const yStep = Math.max(1, Math.round((yTop - yBot) / 6));
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let k = 0; k <= yTop; k += yStep) {
        ctx.beginPath();
        ctx.moveTo(padL, sy(k));
        ctx.lineTo(width - padR, sy(k));
        ctx.stroke();
        ctx.fillText(`10${sup(k)}`, padL - 4, sy(k));
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, padT, width - padL - padR, height - padT - padB);
      ctx.clip();
      for (const r of RACERS) {
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i <= 400; i++) {
          const l = (lx * i) / 400;
          const v = r.log10(10 ** l);
          if (!Number.isFinite(v)) continue;
          const py = sy(Math.max(yBot - 1, Math.min(yTop + 1, v)));
          if (started) ctx.lineTo(sx(l), py);
          else ctx.moveTo(sx(l), py);
          started = true;
        }
        ctx.stroke();
      }
      ctx.restore();
      // labels at the right edge, nudged apart
      const ends = RACERS.map((r) => ({ r, y: sy(Math.max(yBot, Math.min(yTop, r.log10(X)))) })).sort((p, q) => p.y - q.y);
      for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 12);
      for (const { r, y } of ends) drawScreenText(ctx, r.name, width - padR + 6, y, { color: r.color, baseline: 'middle', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [X]
  );

  // what the formula says about infinity
  let dominant: React.ReactNode = null;
  if (rational && asymptote) {
    const d = dominantTerms(rational);
    const lead = (
      <>
        For large |x| only the leading terms matter: f(x) ≈ <span className="font-mono">{d.num}</span> / <span className="font-mono">{d.den}</span>{' '}
        = <span className="font-mono">{d.ratio}</span>.
      </>
    );
    if (asymptote.kind === 'horizontal')
      dominant = (
        <>
          {lead} So f(x) → {fmt(asymptote.y)} as x → ±∞: the horizontal asymptote y = {fmt(asymptote.y)}.
        </>
      );
    else if (asymptote.kind === 'slant')
      dominant = (
        <>
          {lead} The top has degree one more than the bottom; long division gives f(x) = <MathText>{lineText(asymptote.m, asymptote.b)}</MathText> + (a remainder
          that → 0), so the graph approaches the slant asymptote y = <MathText>{lineText(asymptote.m, asymptote.b)}</MathText>.
        </>
      );
    else
      dominant = (
        <>
          {lead} The top wins by {asymptote.power} degrees, so f grows like a polynomial and has no straight-line
          asymptote.
        </>
      );
  }

  const xFar = frame === 'right' ? 0.9 * W : W / 2;
  const fFar = f(xFar);
  const lead = RACERS.reduce((best, r) => (r.log10(X) > best.log10(X) ? r : best));
  const lnVsTenth = RACERS[0].log10(X) > RACERS[1].log10(X);

  return (
    <DemoFrame>
      <canvas
        ref={main.canvasRef}
        className="block w-full"
        style={{ height: MAIN_H }}
        role="img"
        aria-label={`Graph of ${toText(expr)} in a window ${fmt(box.xMax - box.xMin, 3)} units wide, with its asymptote dashed`}
      />
      <canvas
        ref={race.canvasRef}
        className="block w-full border-t"
        style={{ height: RACE_H }}
        role="img"
        aria-label="Log-log race between ln x, x to the 0.1, square root of x, x, x cubed and e to the x"
      />
      <DemoControls>
        <FunctionInput
          value={source}
          presets={PRESETS}
          onChange={(src, e) => {
            setSource(src);
            setExpr(e);
          }}
        />
        <LabeledSlider
          label="Window width (log scale)"
          value={wExp}
          displayValue={fmt(W, 3)}
          min={W_MIN}
          max={W_MAX}
          step={0.01}
          onValueChange={(v) => {
            setZooming(false);
            setWExp(v);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (zooming) setZooming(false);
              else {
                if (wExp >= W_MAX) setWExp(W_MIN);
                setZooming(true);
              }
            }}
          >
            {zooming ? 'Stop' : 'Zoom out to 10⁶'}
          </ActionButton>
        </div>
        <DemoCallout>
          <p>
            {dominant ?? preset?.note ?? 'This formula is not a ratio of polynomials, so there are no leading terms to read off; zoom out and see what it does.'}
          </p>
          <p className="mt-1 text-muted-foreground">
            At x = {fmt(xFar, 3)}, f(x) = {fmt(fFar, 6)}
            {shownAsymptote?.kind === 'horizontal' && Number.isFinite(fFar) ? `, ${fmt(Math.abs(fFar - shownAsymptote.y), 3)} from the asymptote` : ''}
            {shownAsymptote?.kind === 'slant' && Number.isFinite(fFar)
              ? `, ${fmt(Math.abs(fFar - (shownAsymptote.m * xFar + shownAsymptote.b)), 3)} from the asymptote`
              : ''}
            .{rational && preset ? ` ${preset.note}` : ''}
          </p>
        </DemoCallout>
        {rational && (
          <p className="font-mono text-xs text-muted-foreground">
            numerator <MathText>{polyText(rational.num)}</MathText>; denominator <MathText>{polyText(rational.den)}</MathText>
          </p>
        )}
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-xs tabular-nums sm:grid-cols-3">
          {RACERS.map((r) => (
            <div key={r.name} className="flex justify-between gap-2">
              <span style={{ color: r.color }}>{r.name}</span>
              <span>{fromLog(r.log10(X))}</span>
            </div>
          ))}
        </div>
        <DemoNote>
          The lower panel races six functions from x = 1 to x = {fmt(X, 3)} on log–log axes, where every power xᵖ is a
          straight line of slope p and eˣ curves away upward; the values listed are at the right edge. {lead.name} leads.
          {lnVsTenth
            ? ' ln x is still ahead of x⁰·¹, and stays ahead until x ≈ 3.4 × 10¹⁵: every positive power beats the logarithm eventually, however small.'
            : ''}{' '}
          A typed function is checked for being a ratio of polynomials straight from its formula; other formulas are just
          plotted.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
