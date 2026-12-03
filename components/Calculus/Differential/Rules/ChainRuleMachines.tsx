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
} from '@/components/shared/DemoControls';
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import {
  INK,
  clamp,
  clear,
  drawScreenText,
  pointerPos,
  useAnimationFrame,
  useCanvas,
} from '@/components/Calculus/shared/plot';
import { compile1, diff, formatNumber, parse, substitute, toText, type Expr } from '@/lib/calculus/expr';
import { niceStep } from '@/lib/calculus/numeric';
import { MathText } from '@/components/shared/MathText';

/**
 * The chain rule as two machines in a row. Three number lines carry x,
 * u = g(x) and y = f(u). A small interval around x is carried by g to an
 * interval on the u-line and then by f to one on the y-line; fibres join
 * each point to its images. Each machine stretches lengths by its own
 * derivative, so the total stretch is the product g′(x)·f′(g(x)).
 */

const HEIGHT = 430;
const PAD = 30;
const FIBRES = 21;
const BACKGROUND_FIBRES = 41;

type PresetId = 'sinx2' | 'power' | 'esin' | 'sqrt' | 'custom';

const PRESETS: Record<Exclude<PresetId, 'custom'>, { label: string; g: string; f: string; range: [number, number]; x0: number }> = {
  sinx2: { label: 'sin(x²)', g: 'x^2', f: 'sin(u)', range: [-2.2, 2.2], x0: 1.2 },
  power: { label: '(3x + 1)⁵', g: '3x + 1', f: 'u^5', range: [-1, 0.4], x0: 0.1 },
  esin: { label: 'e^(sin x)', g: 'sin(x)', f: 'e^u', range: [-Math.PI, Math.PI], x0: 0.8 },
  sqrt: { label: '√(1 + x²)', g: '1 + x^2', f: 'sqrt(u)', range: [-2, 2], x0: 1 },
};

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : '—');

/** sky → violet → pink across an interval, so its orientation is visible after each map */
function fibreColor(t: number, alpha: number): string {
  const a = [56, 189, 248];
  const b = [167, 139, 250];
  const c = [244, 114, 182];
  const [p, q, s] = t < 0.5 ? [a, b, t * 2] : [b, c, (t - 0.5) * 2];
  return `rgba(${[0, 1, 2].map((k) => Math.round(p[k] + s * (q[k] - p[k]))).join(', ')}, ${alpha})`;
}

function rangeOf(values: number[]): [number, number] {
  const finite = values.filter(Number.isFinite);
  if (!finite.length) return [-1, 1];
  let lo = Math.min(...finite);
  let hi = Math.max(...finite);
  if (hi - lo < 1e-9) {
    lo -= 1;
    hi += 1;
  }
  const pad = (hi - lo) * 0.08;
  return [lo - pad, hi + pad];
}

export function ChainRuleMachines() {
  const [preset, setPreset] = useState<PresetId>('sinx2');
  const [gSrc, setGSrc] = useState(PRESETS.sinx2.g);
  const [fSrc, setFSrc] = useState(PRESETS.sinx2.f);
  const [gExpr, setGExpr] = useState<Expr>(() => parse(PRESETS.sinx2.g));
  const [fExpr, setFExpr] = useState<Expr>(() => parse(PRESETS.sinx2.f, ['u']));
  const [range, setRange] = useState<[number, number]>(PRESETS.sinx2.range);
  const [x0, setX0] = useState(PRESETS.sinx2.x0);
  const [logW, setLogW] = useState(-0.7);
  const [shrinking, setShrinking] = useState(false);
  const dragRef = useRef(false);
  const w = 10 ** logW;

  const m = useMemo(() => {
    const g = compile1(gExpr);
    const f = compile1(fExpr, 'u');
    const dg = compile1(diff(gExpr));
    const df = compile1(diff(fExpr, 'u'), 'u');
    const composed = substitute(fExpr, 'u', gExpr);
    const xs: number[] = [];
    for (let i = 0; i <= 400; i++) xs.push(range[0] + ((range[1] - range[0]) * i) / 400);
    const uRange = rangeOf(xs.map(g));
    // f only needs to be shown where g actually sends points
    const yRange = rangeOf(xs.map((x) => f(g(x))));
    return {
      g, f, dg, df, uRange, yRange,
      composedText: toText(composed),
      dComposedText: toText(diff(composed)),
    };
  }, [gExpr, fExpr, range]);

  useAnimationFrame((dt) => {
    const next = logW - 0.5 * dt;
    if (next <= -3) {
      setLogW(-3);
      setShrinking(false);
    } else setLogW(next);
  }, shrinking);

  const xa = x0 - w / 2;
  const xb = x0 + w / 2;
  const ua = m.g(xa);
  const ub = m.g(xb);
  const ya = m.f(ua);
  const yb = m.f(ub);
  const stretchG = (ub - ua) / w;
  const stretchF = (yb - ya) / (ub - ua);
  const total = (yb - ya) / w;
  const u0 = m.g(x0);
  const exactG = m.dg(x0);
  const exactF = m.df(u0);
  const exact = exactG * exactF;

  const lineYs = (height: number) => [height * 0.14, height * 0.5, height * 0.86];

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const [Y1, Y2, Y3] = lineYs(height);
      const map = ([lo, hi]: [number, number]) => (v: number) => PAD + ((v - lo) / (hi - lo)) * (width - 2 * PAD);
      const X = map(range);
      const U = map(m.uRange);
      const Yv = map(m.yRange);

      // number lines with ticks
      const line = (y: number, [lo, hi]: [number, number], to: (v: number) => number, name: string, color: string) => {
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(PAD - 10, y);
        ctx.lineTo(width - PAD + 10, y);
        ctx.stroke();
        const step = niceStep(hi - lo, width / 70);
        ctx.fillStyle = INK.muted;
        ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) {
          const px = to(t);
          ctx.fillRect(px - 0.5, y - 3, 1, 6);
          ctx.fillText(formatNumber(Number(t.toPrecision(6))).replace('-', '−'), px, y + 6);
        }
        drawScreenText(ctx, name, 8, y - 22, { color, font: 'italic 13px ui-serif, Georgia, serif' });
      };
      line(Y1, range, X, 'x', INK.white);
      line(Y2, m.uRange, U, 'u = g(x)', INK.violet);
      line(Y3, m.yRange, Yv, 'y = f(u)', INK.df);

      // background fibres: the whole map, faintly
      ctx.lineWidth = 1;
      for (let i = 0; i <= BACKGROUND_FIBRES; i++) {
        const x = range[0] + ((range[1] - range[0]) * i) / BACKGROUND_FIBRES;
        const u = m.g(x);
        const y = m.f(u);
        if (!Number.isFinite(u)) continue;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
        ctx.beginPath();
        ctx.moveTo(X(x), Y1);
        ctx.lineTo(U(u), Y2);
        if (Number.isFinite(y)) ctx.lineTo(Yv(y), Y3);
        ctx.stroke();
      }

      // the interval and its images
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < FIBRES; k++) {
        const t = k / (FIBRES - 1);
        const x = xa + t * w;
        const u = m.g(x);
        const y = m.f(u);
        if (!Number.isFinite(u)) continue;
        ctx.strokeStyle = fibreColor(t, 0.55);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(X(x), Y1);
        ctx.lineTo(U(u), Y2);
        if (Number.isFinite(y)) ctx.lineTo(Yv(y), Y3);
        ctx.stroke();
      }
      ctx.restore();

      const bar = (y: number, p: number, q: number, label: string) => {
        const lo = Math.min(p, q);
        const hi = Math.max(p, q);
        ctx.save();
        ctx.shadowColor = INK.highlight;
        ctx.shadowBlur = 10;
        ctx.fillStyle = 'rgba(253, 230, 138, 0.9)';
        ctx.fillRect(lo, y - 3.5, Math.max(2, hi - lo), 7);
        ctx.restore();
        // end caps coloured by which end is which
        ctx.fillStyle = fibreColor(0, 1);
        ctx.fillRect(p - 1.5, y - 8, 3, 16);
        ctx.fillStyle = fibreColor(1, 1);
        ctx.fillRect(q - 1.5, y - 8, 3, 16);
        const mid = (lo + hi) / 2;
        drawScreenText(ctx, label, clamp(mid, 60, width - 60), y - 12, {
          align: 'center', baseline: 'bottom', color: INK.highlight, font: '12px ui-sans-serif, system-ui, sans-serif',
        });
      };
      bar(Y1, X(xa), X(xb), `Δx = ${fmt(w, 3)}`);
      if (Number.isFinite(ua) && Number.isFinite(ub)) bar(Y2, U(ua), U(ub), `Δu = ${fmt(ub - ua, 3)}`);
      if (Number.isFinite(ya) && Number.isFinite(yb)) bar(Y3, Yv(ya), Yv(yb), `Δy = ${fmt(yb - ya, 3)}`);

      // the stretch factors between the lines
      drawScreenText(ctx, `× ${fmt(stretchG, 3)}   (g′(x) = ${fmt(exactG, 3)})`, width - 10, (Y1 + Y2) / 2, {
        align: 'right', baseline: 'middle', color: INK.violet,
      });
      drawScreenText(ctx, `× ${fmt(stretchF, 3)}   (f′(u) = ${fmt(exactF, 3)})`, width - 10, (Y2 + Y3) / 2, {
        align: 'right', baseline: 'middle', color: INK.df,
      });
    },
    [m, range, xa, xb, w, ua, ub, ya, yb, stretchG, stretchF, exactG, exactF]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onPointerMove(e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const width = e.currentTarget.clientWidth;
    const [px] = pointerPos(e);
    const t = (px - PAD) / (width - 2 * PAD);
    setX0(clamp(range[0] + t * (range[1] - range[0]), range[0], range[1]));
  };

  const choosePreset = (id: PresetId) => {
    setPreset(id);
    if (id === 'custom') return;
    const p = PRESETS[id];
    setGSrc(p.g);
    setFSrc(p.f);
    setGExpr(parse(p.g));
    setFExpr(parse(p.f, ['u']));
    setRange(p.range);
    setX0(p.x0);
  };

  const agree = Math.abs(total - exact) < 1e-3 * (1 + Math.abs(exact));

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Three number lines for x, u = g(x) and y = f(u), with fibres carrying an interval of width ${fmt(w, 3)} around x = ${fmt(x0, 3)} through both maps`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (dragRef.current = false)}
        onPointerCancel={() => (dragRef.current = false)}
      />
      <DemoControls>
        <OptionGroup<PresetId>
          aria-label="Composite function"
          value={preset}
          onValueChange={choosePreset}
          options={[
            ...(Object.keys(PRESETS) as Exclude<PresetId, 'custom'>[]).map((k) => ({ value: k as PresetId, label: <MathText>{PRESETS[k].label}</MathText> })),
            { value: 'custom', label: 'Type your own' },
          ]}
        />
        {preset === 'custom' && (
          <div className="grid gap-3 md:grid-cols-2">
            <FunctionInput
              label="u = g(x) ="
              value={gSrc}
              onChange={(src, e) => {
                setGSrc(src);
                setGExpr(e);
              }}
            />
            <FunctionInput
              label="y = f(u) ="
              vars={['u']}
              value={fSrc}
              onChange={(src, e) => {
                setFSrc(src);
                setFExpr(e);
              }}
            />
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="x"
            value={x0}
            min={range[0]}
            max={range[1]}
            step={(range[1] - range[0]) / 400}
            onValueChange={setX0}
            displayValue={fmt(x0, 3)}
          />
          <LabeledSlider
            label="interval width Δx"
            value={logW}
            min={-3}
            max={0}
            step={0.01}
            onValueChange={(v) => {
              setShrinking(false);
              setLogW(v);
            }}
            displayValue={fmt(w, 3)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(exactG)} label="g′(x)" tone="violet" />
          <DemoStat value={fmt(exactF)} label="f′(g(x))" tone="rose" />
          <DemoStat value={fmt(exact)} label="product f′(g(x))·g′(x)" tone="amber" />
          <DemoStat value={fmt(total)} label="measured stretch Δy/Δx" tone={agree ? 'emerald' : undefined} />
        </div>
        <DemoCallout>
          <p>
            y = f(g(x)) = <span className="font-mono"><MathText>{m.composedText}</MathText></span>. The first machine stretches the interval by{' '}
            {fmt(stretchG, 4)}, the second by {fmt(stretchF, 4)}; stretches multiply, so the whole trip stretches it by{' '}
            <strong>{fmt(total, 5)}</strong>. As Δx shrinks this settles on g′(x)·f′(g(x)) = <strong>{fmt(exact, 5)}</strong>
            {agree ? ' (they now agree to three decimal places).' : '.'}
            {stretchG < 0 && ' g′ is negative here: the fibres cross, because g reverses the interval.'}
          </p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">dy/dx = <MathText>{m.dComposedText}</MathText></p>
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (logW <= -2.99) setLogW(-0.3);
              setShrinking((s) => !s);
            }}
          >
            {shrinking ? 'Pause' : 'Shrink Δx → 0'}
          </ActionButton>
        </div>
        <DemoNote>
          Drag on the picture to move x. The measured stretches use the endpoints of the interval, so they are difference
          quotients; the exact values come from differentiating g and f symbolically. Where g′(x) = 0 the u-interval
          collapses and the middle ratio is a 0/0 that only the limit can settle.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
