'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import {
  decompose,
  evaluateAntiderivative,
  polyEval,
  polyFromRoots,
  type Decomposition,
  type Poly,
} from '@/lib/calculus/partialFractions';
import { MathText } from '@/components/shared/MathText';

/**
 * Partial fractions, built by hand. Drag the roots of the denominator along
 * the x-axis and set the numerator; the rational function P/Q (blue) splits
 * into simple pieces A/(x − r) (dashed) that add up to it, with the cover-up
 * coefficients A = P(r)/Q′(r). Slide two roots together and they merge into
 * a double root, where the form changes to A/(x − r) + B/(x − r)². The
 * antiderivative ∑ A ln|x − r| + … is drawn in indigo.
 */

const HEIGHT = 420;
const BOX = { xMin: -4.5, xMax: 4.5, yMin: -5, yMax: 5 };
const PIECE_COLORS = ['#a78bfa', '#34d399', '#fb923c', '#2dd4bf', '#e879f9'];

interface Preset {
  id: string;
  label: string;
  roots: number[];
  numer: Poly;
}

const PRESETS: Preset[] = [
  { id: 'basic', label: '1/(x² − 1)', roots: [-1, 1], numer: [1, 0, 0] },
  { id: 'three', label: '(3x + 5)/((x + 1)(x − 1)(x − 3))', roots: [-1, 1, 3], numer: [5, 3, 0] },
  { id: 'improper', label: '(x² + 1)/(x² − 1)', roots: [-1, 1], numer: [1, 0, 1] },
  { id: 'repeated', label: '1/(x(x − 1)²)', roots: [0, 1, 1], numer: [1, 0, 0] },
];

const SUPER: Record<string, string> = { '2': '²', '3': '³' };
const num = (v: number, d = 3) => {
  const r = Number(v.toFixed(d));
  return (Object.is(r, -0) ? 0 : r).toString().replace('-', '−');
};
const factor = (r: number) => (Math.abs(r) < 1e-9 ? 'x' : r > 0 ? `x − ${num(r)}` : `x + ${num(-r)}`);
const paren = (r: number, k = 1) => (Math.abs(r) < 1e-9 && k === 1 ? 'x' : `(${factor(r)})${k > 1 ? SUPER[k] ?? `^${k}` : ''}`);

function polyText(p: Poly): string {
  const parts: string[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const c = Number(p[i].toFixed(3));
    if (Math.abs(c) < 1e-9) continue;
    const mag = Math.abs(c);
    const body = i === 0 ? num(mag) : `${mag === 1 ? '' : num(mag)}x${i > 1 ? SUPER[i] ?? `^${i}` : ''}`;
    parts.push(parts.length ? `${c < 0 ? ' − ' : ' + '}${body}` : `${c < 0 ? '−' : ''}${body}`);
  }
  return parts.join('') || '0';
}

function signed(c: number, body: string, first: boolean): string {
  const mag = num(Math.abs(c));
  return `${first ? (c < 0 ? '−' : '') : c < 0 ? ' − ' : ' + '}${mag}${body}`;
}

function decompositionText(d: Decomposition): string {
  const parts: string[] = [];
  const q = d.quotient.some((c) => Math.abs(c) > 1e-9) ? polyText(d.quotient) : '';
  if (q) parts.push(q);
  d.terms.forEach((t) => {
    if (Math.abs(t.coeff) < 1e-9) return;
    parts.push(signed(t.coeff, `/${paren(t.root, t.power)}`, parts.length === 0));
  });
  return parts.join('') || '0';
}

function antiderivativeText(d: Decomposition): string {
  const parts: string[] = [];
  const q = d.quotient.some((c) => Math.abs(c) > 1e-9)
    ? polyText([0, ...d.quotient.map((c, i) => c / (i + 1))])
    : '';
  if (q) parts.push(q);
  d.terms.forEach((t) => {
    if (Math.abs(t.coeff) < 1e-9) return;
    if (t.power === 1) parts.push(signed(t.coeff, ` ln|${factor(t.root)}|`, parts.length === 0));
    else parts.push(signed(t.coeff / (1 - t.power), `/${paren(t.root, t.power - 1)}`, parts.length === 0));
  });
  return (parts.join('') || '0') + ' + C';
}

export function PartialFractions() {
  const [presetId, setPresetId] = useState('three');
  const [roots, setRoots] = useState<number[]>(PRESETS[1].roots);
  const [numer, setNumer] = useState<Poly>(PRESETS[1].numer);
  const [showPieces, setShowPieces] = useState(true);
  const [showAnti, setShowAnti] = useState(false);
  const [probe, setProbe] = useState<number | null>(2.2);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<number | null>(null);

  const d = useMemo(() => decompose(numer, roots, 1e-6), [numer, roots]);
  const Q = useMemo(() => polyFromRoots(roots), [roots]);
  const f = (x: number) => polyEval(numer, x) / polyEval(Q, x);
  const pieces = useMemo(() => {
    const list: { label: string; fn: (x: number) => number }[] = [];
    if (d.quotient.some((c) => Math.abs(c) > 1e-9)) {
      list.push({ label: polyText(d.quotient), fn: (x) => polyEval(d.quotient, x) });
    }
    for (const t of d.terms) {
      if (Math.abs(t.coeff) < 1e-9) continue;
      list.push({
        label: signed(t.coeff, `/${paren(t.root, t.power)}`, true),
        fn: (x) => t.coeff / (x - t.root) ** t.power,
      });
    }
    return list;
  }, [d]);
  const isRepeated = d.groups.some((g) => g.multiplicity > 1);
  const denomText = d.groups.map((g) => paren(g.root, g.multiplicity)).join('');

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView(BOX, width, height);
      viewRef.current = view;
      clear(ctx, { width, height });
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      for (const g of d.groups) {
        drawSegment(ctx, view, g.root, BOX.yMin, g.root, BOX.yMax, { color: 'rgba(148, 163, 184, 0.4)', dash: [4, 5], width: 1 });
      }
      if (showAnti) {
        drawFunction(ctx, view, (x) => evaluateAntiderivative(d, x), { color: INK.areaStrong, width: 2.4 });
      }
      if (showPieces) {
        pieces.forEach((p, i) =>
          drawFunction(ctx, view, p.fn, { color: PIECE_COLORS[i % PIECE_COLORS.length], width: 1.6, dash: [6, 4] })
        );
      }
      drawFunction(ctx, view, f, { color: INK.f, width: 2.8 });

      if (probe !== null) {
        drawSegment(ctx, view, probe, BOX.yMin, probe, BOX.yMax, { color: 'rgba(248, 250, 252, 0.25)', width: 1 });
        if (showPieces) {
          pieces.forEach((p, i) => {
            const y = p.fn(probe);
            if (Number.isFinite(y) && Math.abs(y) < 50) drawPoint(ctx, view, probe, y, { color: PIECE_COLORS[i % PIECE_COLORS.length], r: 4 });
          });
        }
        const y = f(probe);
        if (Number.isFinite(y) && Math.abs(y) < 50) drawPoint(ctx, view, probe, y, { color: INK.f, r: 5.5 });
      }
      // root handles
      for (const g of d.groups) {
        const px = view.sx(g.root);
        const py = view.sy(0);
        ctx.fillStyle = g.multiplicity > 1 ? INK.highlight : INK.white;
        ctx.strokeStyle = INK.background;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py - 9);
        ctx.lineTo(px + 7, py);
        ctx.lineTo(px, py + 9);
        ctx.lineTo(px - 7, py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (g.multiplicity > 1) drawScreenText(ctx, `double`, px + 9, py + 6, { color: INK.highlight });
      }
      drawScreenText(ctx, `P(x)/Q(x) = (${polyText(numer)}) / ${denomText}`, 10, 8, { color: INK.f });
      if (showAnti) drawScreenText(ctx, 'antiderivative (C = 0)', 10, 26, { color: INK.areaStrong });
    },
    [d, pieces, numer, Q, showPieces, showAnti, probe]
  );

  const setPreset = (id: string) => {
    const p = PRESETS.find((q) => q.id === id)!;
    setPresetId(id);
    setRoots(p.roots);
    setNumer(p.numer);
  };
  const setCoeff = (i: number, v: number) => {
    setPresetId('custom');
    setNumer((p) => p.map((c, j) => (j === i ? v : c)));
  };

  const probeValues = probe !== null ? pieces.map((p) => p.fn(probe)) : [];
  const probeSum = probeValues.reduce((s, v) => s + v, 0);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A rational function with draggable denominator roots on the x-axis, its partial-fraction pieces dashed, and optionally its antiderivative."
        className="block w-full touch-none cursor-crosshair"
        style={{ height: HEIGHT }}
        onPointerDown={(e) => {
          const view = viewRef.current;
          if (!view) return;
          const [px] = pointerPos(e);
          let best = -1;
          let dist = 14;
          roots.forEach((r, i) => {
            const dd = Math.abs(view.sx(r) - px);
            if (dd < dist) {
              dist = dd;
              best = i;
            }
          });
          if (best < 0) {
            setProbe(view.wx(px));
            return;
          }
          dragRef.current = best;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const view = viewRef.current;
          if (!view) return;
          const [px] = pointerPos(e);
          const i = dragRef.current;
          if (i === null) {
            if (e.pointerType === 'mouse') setProbe(view.wx(px));
            return;
          }
          // snap to a 0.05 grid, and onto a neighbouring root when close
          let r = Math.round(clamp(view.wx(px), -4, 4) * 20) / 20;
          for (let j = 0; j < roots.length; j++) if (j !== i && Math.abs(roots[j] - r) < 0.12) r = roots[j];
          // at most two roots may coincide
          if (roots.filter((q, j) => j !== i && q === r).length > 1) return;
          setPresetId('custom');
          setRoots((rs) => rs.map((q, j) => (j === i ? r : q)));
        }}
        onPointerUp={() => (dragRef.current = null)}
        onPointerCancel={() => (dragRef.current = null)}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Example"
          value={presetId}
          onValueChange={setPreset}
          options={[
            ...PRESETS.map((p) => ({ value: p.id, label: p.label })),
            { value: 'custom', label: 'Your own', disabled: presetId !== 'custom' },
          ]}
        />
        <DemoCallout>
          <div className="space-y-1 font-mono text-[13px]">
            <div>
              (<MathText>{polyText(numer)}</MathText>) / <MathText>{denomText}</MathText>
            </div>
            <div>= {decompositionText(d)}</div>
            <div className="text-muted-foreground">∫ = {antiderivativeText(d)}</div>
          </div>
        </DemoCallout>
        {probe !== null && showPieces && (
          <p className="font-mono text-xs text-muted-foreground">
            at x = {num(probe, 2)}: {probeValues.map((v) => num(v, 3)).join(' + ').replace(/\+ −/g, '− ')} ={' '}
            {num(probeSum, 3)}, and P/Q = {num(f(probe), 3)}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="numerator x² coefficient" value={numer[2]} min={-3} max={3} step={0.5} onValueChange={(v) => setCoeff(2, v)} />
          <LabeledSlider label="numerator x coefficient" value={numer[1]} min={-5} max={5} step={0.5} onValueChange={(v) => setCoeff(1, v)} />
          <LabeledSlider label="numerator constant" value={numer[0]} min={-5} max={5} step={0.5} onValueChange={(v) => setCoeff(0, v)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Number of roots in the denominator"
            value={roots.length}
            onValueChange={(k) => {
              setPresetId('custom');
              setRoots((rs) => (k === 2 ? rs.slice(0, 2) : rs.length === 2 ? [...rs, rs.includes(3) ? -3 : 3] : rs));
            }}
            options={[
              { value: 2, label: '2 roots' },
              { value: 3, label: '3 roots' },
            ]}
          />
          <ToggleButton pressed={showPieces} onPressedChange={setShowPieces}>
            Show the pieces
          </ToggleButton>
          <ToggleButton pressed={showAnti} onPressedChange={setShowAnti}>
            Show the antiderivative
          </ToggleButton>
        </div>
        <DemoNote>
          Drag the diamonds on the x-axis to move the roots of Q (they snap to steps of 0.05), and
          click elsewhere to move the probe. For a simple root the coefficient is the cover-up value
          P(r)/Q′(r). Drag one root onto another to make a double root{isRepeated ? ' (as now)' : ''}: then
          the pieces are A/(x − r) + B/(x − r)², with B = the cover-up value of (x − r)²·P/Q at r and A
          from its derivative. When deg P ≥ deg Q, long division first splits off a polynomial. The builder
          uses real roots only; an irreducible quadratic like x² + 1 would need a piece (Bx + C)/(x² + 1).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
