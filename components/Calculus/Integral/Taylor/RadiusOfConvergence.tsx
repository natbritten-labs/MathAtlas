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
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, parse } from '@/lib/calculus/expr';
import {
  RADIUS_PRESETS,
  radiusFromCoefficients,
  radiusOfConvergence,
  taylorCoefficients,
  taylorEval,
  taylorEvalComplex,
} from '@/lib/calculus/taylor';
import { MathText } from '@/components/shared/MathText';

/**
 * Why does the Taylor series of 1/(1 + x²) stop converging at |x| = 1 when
 * the function is perfectly smooth on the whole real line? Look off the line.
 * On the left, the complex plane, domain-coloured (hue = argument, brightness
 * rings = modulus) with the poles at ±i glowing; the disc of convergence about
 * the centre a grows until it touches the nearest singularity, radius
 * √(a² + 1). On the right, the real graph with partial sums converging inside
 * (a − R, a + R) and flailing outside. Colour the plane by the partial sum
 * instead of f and the disc is where the two pictures agree.
 */

const N_MAX = 60;

type Colouring = 'f' | 'sum';

const RADIUS_TEXT: Record<string, (a: number) => string> = {
  runge: () => '√(a² + 1)',
  geometric: () => '|1 − a|',
  log: () => '1 + a',
  tan: (a) => (a >= 0 ? 'π/2 − a' : 'π/2 + a'),
  exp: () => '∞',
};

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) => String(n).split('').map((d) => SUB[+d]).join('');

function hsl(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h * 12) % 12;
  const A = s * Math.min(l, 1 - l);
  const f = (n: number) => l - A * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** Domain colouring: hue from the argument, soft modulus rings, poles bright and zeros dark. */
function colour(re: number, im: number): [number, number, number] {
  if (!Number.isFinite(re) || !Number.isFinite(im)) return [248, 250, 252];
  const m = Math.hypot(re, im);
  const h = (Math.atan2(im, re) / (2 * Math.PI) + 1) % 1;
  const lm = Math.log2(m || 1e-300);
  const ring = lm - Math.floor(lm);
  const q = m ** 0.35;
  const l = 0.1 + 0.52 * (q / (1 + q)) + 0.07 * ring;
  return hsl(h, 0.7, clamp(l, 0, 0.92));
}

function fmt(v: number, d = 3): string {
  if (!Number.isFinite(v)) return '∞';
  return v.toFixed(d).replace('-', '−');
}

export function RadiusOfConvergence() {
  const [presetId, setPresetId] = useState(RADIUS_PRESETS[0].id);
  const preset = RADIUS_PRESETS.find((p) => p.id === presetId) ?? RADIUS_PRESETS[0];
  const [a, setA] = useState(0);
  const [n, setN] = useState(8);
  const [colouring, setColouring] = useState<Colouring>('f');
  const [playing, setPlaying] = useState(false);
  const timer = useRef(0);

  const expr = useMemo(() => parse(preset.src), [preset]);
  const f = useMemo(() => compile1(expr), [expr]);
  const coeffs = useMemo(() => taylorCoefficients(expr, a, N_MAX).c, [expr, a]);
  const { R, nearest } = radiusOfConvergence(preset, a);
  const estimate = radiusFromCoefficients(coeffs);
  const S = (x: number) => taylorEval(coeffs, a, n, x);

  const xr = preset.id === 'tan' ? 3.8 : 3.2;
  const complexBox = { xMin: -xr, xMax: xr, yMin: -2.3, yMax: 2.3 };
  const realBox = { xMin: -xr, xMax: xr, yMin: preset.yRange[0], yMax: preset.yRange[1] };

  useAnimationFrame((dt) => {
    timer.current += dt;
    if (timer.current < 0.22) return;
    timer.current = 0;
    setN((v) => {
      if (v >= N_MAX) {
        setPlaying(false);
        return v;
      }
      return v + 1;
    });
  }, playing);

  // ---- the complex plane
  const cache = useRef<{ key: string; canvas: HTMLCanvasElement | null }>({ key: '', canvas: null });
  const complexView = useRef<PlotView | null>(null);
  const plane = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const view = makeView(complexBox, width, height, { equal: true });
      complexView.current = view;

      // domain colouring, at half resolution, cached
      const step = 2;
      const w = Math.ceil(width / step);
      const h = Math.ceil(height / step);
      const key = `${preset.id}|${colouring}|${colouring === 'sum' ? `${a}|${n}` : ''}|${w}x${h}`;
      if (cache.current.key !== key || !cache.current.canvas) {
        const off = cache.current.canvas ?? document.createElement('canvas');
        off.width = w;
        off.height = h;
        const octx = off.getContext('2d');
        if (octx) {
          const img = octx.createImageData(w, h);
          for (let j = 0; j < h; j++) {
            const im = view.wy((j + 0.5) * step);
            for (let i = 0; i < w; i++) {
              const re = view.wx((i + 0.5) * step);
              let vr: number;
              let vi: number;
              if (colouring === 'f') {
                const z = preset.complex({ re, im });
                vr = z.re;
                vi = z.im;
              } else {
                [vr, vi] = taylorEvalComplex(coeffs, a, n, re, im);
              }
              const [r, g, b] = colour(vr, vi);
              const o = 4 * (j * w + i);
              img.data[o] = r;
              img.data[o + 1] = g;
              img.data[o + 2] = b;
              img.data[o + 3] = 255;
            }
          }
          octx.putImageData(img, 0, 0);
        }
        cache.current = { key, canvas: off };
      }
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(cache.current.canvas!, 0, 0, w * step, h * step);
      ctx.restore();

      // dim everything outside the disc
      const cx = view.sx(a);
      const cy = view.sy(0);
      const rad = R * view.scaleX;
      ctx.save();
      ctx.fillStyle = 'rgba(10, 10, 26, 0.45)';
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      if (Number.isFinite(R)) ctx.arc(cx, cy, rad, 0, 2 * Math.PI, true);
      if (Number.isFinite(R)) ctx.fill('evenodd');
      ctx.restore();

      drawAxes(ctx, view, { grid: false, xLabel: 'Re z', yLabel: 'Im z' });

      if (Number.isFinite(R)) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = INK.areaStrong;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, 2 * Math.PI);
        ctx.stroke();
        // the interval of convergence on the real axis
        ctx.strokeStyle = INK.white;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(view.sx(a - R), cy);
        ctx.lineTo(view.sx(a + R), cy);
        ctx.stroke();
      }
      if (nearest) {
        drawSegment(ctx, view, a, 0, nearest.re, nearest.im, { color: INK.highlight, width: 1.8, dash: [5, 4] });
        const mx = (a + nearest.re) / 2;
        const my = nearest.im / 2;
        drawScreenText(ctx, `R = ${fmt(R)}`, view.sx(mx) + 8, view.sy(my) - 8, { color: INK.highlight, baseline: 'bottom' });
      }
      // the singularities
      for (const s of preset.singularities(a)) {
        const px = view.sx(s.re);
        const py = view.sy(s.im);
        if (px < -10 || px > width + 10 || py < -10 || py > height + 10) continue;
        ctx.strokeStyle = INK.bad;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px - 6, py - 6);
        ctx.lineTo(px + 6, py + 6);
        ctx.moveTo(px + 6, py - 6);
        ctx.lineTo(px - 6, py + 6);
        ctx.stroke();
      }
      if (preset.id === 'runge') {
        drawScreenText(ctx, 'i', view.sx(0) + 10, view.sy(1) - 8, { color: INK.bad, font: 'italic 13px ui-serif, Georgia, serif' });
        drawScreenText(ctx, '−i', view.sx(0) + 10, view.sy(-1) - 8, { color: INK.bad, font: 'italic 13px ui-serif, Georgia, serif' });
      }
      if (preset.id === 'log') drawScreenText(ctx, 'branch cut', view.sx(-1) - 8, cy + 8, { color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
      // centre handle
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, 2 * Math.PI);
      ctx.fillStyle = INK.areaStrong;
      ctx.fill();
      ctx.strokeStyle = INK.white;
      ctx.lineWidth = 2;
      ctx.stroke();
      drawScreenText(ctx, 'a', cx + 9, cy + 6, { color: INK.white, font: 'italic 13px ui-serif, Georgia, serif' });
      drawScreenText(ctx, colouring === 'f' ? `colour = f(z) = ${preset.label.replace('x', 'z')}` : `colour = S${sub(n)}(z), the partial sum`, 10, 8, { color: INK.text });
      if (!Number.isFinite(R)) drawScreenText(ctx, 'R = ∞: the disc is the whole plane', 10, 26, { color: INK.areaStrong });
    },
    [preset, a, n, colouring, R, nearest, coeffs]
  );

  // ---- the real line
  const realView = useRef<PlotView | null>(null);
  const line = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const view = makeView(realBox, width, height);
      realView.current = view;
      if (Number.isFinite(R)) {
        ctx.fillStyle = 'rgba(129, 140, 248, 0.12)';
        const x0 = view.sx(Math.max(a - R, realBox.xMin));
        const x1 = view.sx(Math.min(a + R, realBox.xMax));
        ctx.fillRect(x0, 0, x1 - x0, height);
        for (const x of [a - R, a + R]) drawSegment(ctx, view, x, realBox.yMin, x, realBox.yMax, { color: 'rgba(129, 140, 248, 0.6)', dash: [5, 4], width: 1.2 });
      } else {
        ctx.fillStyle = 'rgba(129, 140, 248, 0.08)';
        ctx.fillRect(0, 0, width, height);
      }
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      drawFunction(ctx, view, f, { color: INK.f, width: 2.6 });
      for (let k = Math.max(0, n - 6); k < n; k++) {
        const alpha = 0.08 + (0.22 * (k - (n - 6))) / 6;
        drawFunction(ctx, view, (x) => taylorEval(coeffs, a, k, x), { color: `rgba(129, 140, 248, ${alpha.toFixed(3)})`, width: 1.2 });
      }
      drawFunction(ctx, view, S, { color: INK.areaStrong, width: 2.4 });
      const fa = f(a);
      ctx.beginPath();
      ctx.arc(view.sx(a), clamp(view.sy(Number.isFinite(fa) ? fa : 0), 0, height), 6, 0, 2 * Math.PI);
      ctx.fillStyle = INK.areaStrong;
      ctx.fill();
      ctx.strokeStyle = INK.white;
      ctx.lineWidth = 2;
      ctx.stroke();
      drawScreenText(ctx, `f(x) = ${preset.label}`, 10, 8, { color: INK.f });
      drawScreenText(ctx, `S${sub(n)}(x), the partial sum about a`, 10, 26, { color: INK.areaStrong });
      drawScreenText(ctx, Number.isFinite(R) ? `converges on (${fmt(a - R, 2)}, ${fmt(a + R, 2)})` : 'converges everywhere', width - 10, height - 22, { color: INK.areaStrong, align: 'right' });
    },
    [preset, a, n, f, coeffs, R]
  );

  const dragging = useRef(false);
  const handlers = (viewRef: React.RefObject<PlotView | null>) => {
    const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const view = viewRef.current;
      if (!dragging.current || !view) return;
      const [px] = pointerPos(e);
      setA(Number(clamp(view.wx(px), preset.aRange[0], preset.aRange[1]).toFixed(2)));
    };
    const up = () => {
      dragging.current = false;
    };
    return {
      onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      },
      onPointerMove: move,
      onPointerUp: up,
      onPointerCancel: up,
    };
  };

  const callout = (() => {
    if (!nearest) return `eˣ has no singularities anywhere in the complex plane, so its Taylor series about any centre converges for every x. The coefficients eᵃ/k! shrink faster than any geometric sequence.`;
    const where = nearest.im !== 0 ? `the pole at ${nearest.im > 0 ? 'i' : '−i'}` : preset.id === 'log' ? 'the branch point at −1' : `the pole at ${fmt(nearest.re, 3)}`;
    const smooth = preset.id === 'runge' ? `, though ${preset.label} is perfectly smooth on the whole real line` : '';
    return `About a = ${fmt(a, 2)} the nearest trouble is ${where}, at distance R = ${RADIUS_TEXT[preset.id](a)} = ${fmt(R)}. So the series converges on (${fmt(a - R, 2)}, ${fmt(a + R, 2)}) and diverges beyond${smooth}.`;
  })();

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <canvas
          ref={plane.canvasRef}
          role="img"
          aria-label={`The complex plane coloured by ${colouring === 'f' ? 'f' : 'the partial sum'}, with the disc of convergence about ${fmt(a, 2)} of radius ${fmt(R)}`}
          className="block h-[340px] w-full cursor-ew-resize md:h-[420px]"
          style={{ touchAction: 'none' }}
          {...handlers(complexView)}
        />
        <canvas
          ref={line.canvasRef}
          role="img"
          aria-label={`The real graph of ${preset.label} and its degree ${n} Taylor partial sum about ${fmt(a, 2)}`}
          className="block h-[300px] w-full cursor-ew-resize border-t md:h-[420px] md:border-l md:border-t-0"
          style={{ touchAction: 'none' }}
          {...handlers(realView)}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Function"
          value={presetId}
          onValueChange={(id) => {
            setPresetId(id);
            setA(0);
          }}
          options={RADIUS_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(R)} label={`radius R = ${RADIUS_TEXT[preset.id](a)}`} />
          <DemoStat value={Number.isFinite(estimate) ? fmt(estimate) : '—'} label={<MathText>{`from the coefficients: |c_${N_MAX}|^(−1/${N_MAX})`}</MathText>} />
          <DemoStat value={Number.isFinite(R) ? `(${fmt(a - R, 2)}, ${fmt(a + R, 2)})` : '(−∞, ∞)'} label="interval of convergence" />
          <DemoStat value={n} label="terms in the partial sum" />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="centre a" value={a} min={preset.aRange[0]} max={preset.aRange[1]} step={0.01} onValueChange={setA} displayValue={fmt(a, 2)} />
          <LabeledSlider label="degree n" value={n} min={0} max={N_MAX} step={1} onValueChange={(v) => { setPlaying(false); setN(v); }} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && n >= N_MAX) setN(0);
              setPlaying((v) => !v);
            }}
          >
            {playing ? 'Pause' : 'Add terms'}
          </ActionButton>
          <OptionGroup<Colouring>
            aria-label="Colour the plane by"
            value={colouring}
            onValueChange={setColouring}
            options={[
              { value: 'f', label: 'Colour by f(z)' },
              { value: 'sum', label: 'Colour by Sₙ(z)' },
            ]}
          />
        </div>
        <DemoNote>
          Drag on either picture to move the centre a along the real axis. In the plane, hue shows the argument of the
          value and the soft rings mark each doubling of its size; poles glow white, zeros go dark. Coloured by the
          partial sum, the plane matches f inside the disc and turns to bands of wild colour outside it. The estimate
          |c₆₀|<sup>−1/60</sup> is the root test applied to the 60th coefficient; for eˣ it grows without bound as the degree
          does.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
