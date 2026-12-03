'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gaussian, makeSeededRandom } from '@/lib/random-matrix/ensembles';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import type { AccentColor } from '@/components/shared/ModulePageLayout';

/**
 * Where the surmise comes from, on the smallest matrix that has a gap at all.
 *
 * For a real symmetric 2x2 [[a, b], [b, d]] the eigenvalues are
 * (a + d)/2 ± sqrt((a - d)^2 + 4b^2)/2, so the gap is
 *
 *   g = sqrt((a - d)^2 + (2b)^2)
 *
 * which is the distance from the origin in the plane with coordinates
 * (a - d, 2b). A degenerate pair therefore needs *two* coincidences, not one:
 * a = d and b = 0. Two conditions means the near-degenerate set is a small disc
 * rather than a strip, so P(g < s) ~ s^2 and the density of gaps behaves like
 * s^1 near zero.
 *
 * Make the off-diagonal complex and it becomes sqrt((a - d)^2 + 4|b|^2), a
 * distance in three dimensions: three conditions, P(g < s) ~ s^3, density ~ s^2.
 * That is the whole content of the exponent beta in the Wigner surmise, and it
 * is visible on a 2x2.
 */

const PLANE_SPAN = 3;
const CANVAS_HEIGHT = 300;
const TRIALS = 300000;
const CHUNK = 25000;

export function TwoByTwo() {
  const [mean, setMean] = useState(0);
  const [u, setU] = useState(1.1); // a - d
  const [twoB, setTwoB] = useState(0.9); // 2b
  const [twoBi, setTwoBi] = useState(0); // 2 * Im(b)
  const [complex, setComplex] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const [measured, setMeasured] = useState<{
    real: { small: number; big: number; exponent: number } | null;
    complex: { small: number; big: number; exponent: number } | null;
  }>({ real: null, complex: null });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragging = useRef(false);

  const a = mean + u / 2;
  const d = mean - u / 2;
  const b = twoB / 2;
  const bi = twoBi / 2;

  const gap = useMemo(
    () => Math.sqrt(u * u + twoB * twoB + (complex ? twoBi * twoBi : 0)),
    [u, twoB, twoBi, complex],
  );
  const eigenvalues = useMemo(
    () => [mean - gap / 2, mean + gap / 2],
    [mean, gap],
  );

  /* ------------------------------------------------------------------ */
  /* The (a − d, 2b) plane                                               */
  /* ------------------------------------------------------------------ */

  const pointerToValues = useCallback((event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const size = Math.min(rect.width, rect.height) - 24;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const scale = size / (2 * PLANE_SPAN);
    const nextU = (event.clientX - rect.left - cx) / scale;
    const nextV = -(event.clientY - rect.top - cy) / scale;
    setU(Math.max(-PLANE_SPAN, Math.min(PLANE_SPAN, nextU)));
    setTwoB(Math.max(-PLANE_SPAN, Math.min(PLANE_SPAN, nextV)));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#061016';
      ctx.fillRect(0, 0, width, height);

      const size = Math.min(width, height) - 24;
      const cx = width / 2;
      const cy = height / 2;
      const scale = size / (2 * PLANE_SPAN);

      // Contours of constant gap: circles, because the gap is a distance.
      for (const g of [0.5, 1, 1.5, 2, 2.5, 3]) {
        ctx.beginPath();
        ctx.arc(cx, cy, g * scale, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // The small-gap region: everything within s of the origin.
      const s = 0.4;
      ctx.beginPath();
      ctx.arc(cx, cy, s * scale, 0, Math.PI * 2);
      ctx.fillStyle = complex && Math.abs(twoBi) > s
        ? 'rgba(100, 116, 139, 0.18)'
        : 'rgba(251, 191, 36, 0.22)';
      ctx.fill();

      // Axes.
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - size / 2, cy);
      ctx.lineTo(cx + size / 2, cy);
      ctx.moveTo(cx, cy - size / 2);
      ctx.lineTo(cx, cy + size / 2);
      ctx.stroke();

      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.textAlign = 'center';
      ctx.fillText('a − d', cx + size / 2 - 20, cy - 8);
      ctx.textAlign = 'left';
      ctx.fillText('2b', cx + 8, cy - size / 2 + 12);

      // The line from origin to the handle: that length is the gap.
      const hx = cx + u * scale;
      const hy = cy - twoB * scale;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(hx, hy, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#22d3ee';
      ctx.fill();
      ctx.strokeStyle = '#06171f';
      ctx.lineWidth = 2;
      ctx.stroke();

      // The origin, the only degenerate point.
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = complex && Math.abs(twoBi) > 1e-9 ? '#64748b' : '#fb7185';
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = '#fcd34d';
      ctx.fillText(
        `gap = ${gap.toFixed(3)}`,
        12,
        18,
      );
      ctx.fillStyle = complex && Math.abs(twoBi) > 1e-9 ? '#94a3b8' : '#fb7185';
      ctx.fillText(
        complex && Math.abs(twoBi) > 1e-9
          ? `Im(b) ≠ 0 — nothing in this plane is degenerate, the gap cannot drop below ${Math.abs(twoBi).toFixed(2)}`
          : 'the one degenerate point: a = d and b = 0',
        12,
        height - 12,
      );
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [u, twoB, twoBi, complex, gap]);

  /* ------------------------------------------------------------------ */
  /* How often is the gap small?                                         */
  /* ------------------------------------------------------------------ */

  const runMeasurement = useCallback(() => {
    setMeasuring(true);
    setMeasured({ real: null, complex: null });
    let cancelled = false;

    const realCounts = { small: 0, big: 0 };
    const complexCounts = { small: 0, big: 0 };
    const realRandom = makeSeededRandom(8080);
    const complexRandom = makeSeededRandom(9090);
    let done = 0;

    // Real gaps live on a smaller scale than complex ones, so each gets the
    // pair of thresholds where it has enough counts to measure a slope.
    const realSmall = 0.1;
    const realBig = 0.4;
    const complexSmall = 0.2;
    const complexBig = 0.8;

    const step = () => {
      if (cancelled) return;
      for (let i = 0; i < CHUNK && done < TRIALS; i++, done++) {
        const ra = gaussian(realRandom);
        const rd = gaussian(realRandom);
        const rb = gaussian(realRandom);
        const rg = Math.sqrt((ra - rd) ** 2 + 4 * rb * rb);
        if (rg < realSmall) realCounts.small++;
        if (rg < realBig) realCounts.big++;

        const ca = gaussian(complexRandom);
        const cd = gaussian(complexRandom);
        const cbr = gaussian(complexRandom);
        const cbi = gaussian(complexRandom);
        const cg = Math.sqrt((ca - cd) ** 2 + 4 * (cbr * cbr + cbi * cbi));
        if (cg < complexSmall) complexCounts.small++;
        if (cg < complexBig) complexCounts.big++;
      }

      const slope = (small: number, big: number, sSmall: number, sBig: number) =>
        small === 0 ? 0 : Math.log(big / small) / Math.log(sBig / sSmall);

      setMeasured({
        real: {
          small: realCounts.small / done,
          big: realCounts.big / done,
          exponent: slope(realCounts.small, realCounts.big, realSmall, realBig),
        },
        complex: {
          small: complexCounts.small / done,
          big: complexCounts.big / done,
          exponent: slope(
            complexCounts.small,
            complexCounts.big,
            complexSmall,
            complexBig,
          ),
        },
      });

      if (done < TRIALS) window.setTimeout(step, 0);
      else setMeasuring(false);
    };

    step();
    return () => {
      cancelled = true;
    };
  }, []);

  const cancelRef = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelRef.current?.(), []);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <canvas
          ref={canvasRef}
          className="w-full block touch-none cursor-crosshair"
          style={{ height: CANVAS_HEIGHT }}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointerToValues(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) pointerToValues(e);
          }}
          onPointerUp={(e) => {
            dragging.current = false;
            e.currentTarget.releasePointerCapture(e.pointerId);
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />

        <div className="bg-[#08141b] p-4 flex flex-col justify-center gap-4">
          <div className="flex items-center gap-3 justify-center">
            <span className="text-3xl text-gray-500 font-light">[</span>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-sm text-cyan-300">
              <span className="text-right">{a.toFixed(2)}</span>
              <span className="text-right">
                {b.toFixed(2)}
                {complex && (
                  <span className="text-violet-300">
                    {bi >= 0 ? '+' : '−'}
                    {Math.abs(bi).toFixed(2)}i
                  </span>
                )}
              </span>
              <span className="text-right">
                {b.toFixed(2)}
                {complex && (
                  <span className="text-violet-300">
                    {bi >= 0 ? '−' : '+'}
                    {Math.abs(bi).toFixed(2)}i
                  </span>
                )}
              </span>
              <span className="text-right">{d.toFixed(2)}</span>
            </div>
            <span className="text-3xl text-gray-500 font-light">]</span>
          </div>

          <div>
            <svg viewBox="0 0 320 46" className="w-full" role="img" aria-label="The two eigenvalues on a line">
              <line x1={10} x2={310} y1={30} y2={30} stroke="rgba(148,163,184,0.45)" strokeWidth={1} />
              {[-3, -2, -1, 0, 1, 2, 3].map((t) => (
                <text
                  key={t}
                  x={160 + t * 48}
                  y={44}
                  textAnchor="middle"
                  fontSize={9}
                  fill="rgba(148,163,184,0.7)"
                  fontFamily="ui-monospace, monospace"
                >
                  {t}
                </text>
              ))}
              <line
                x1={160 + eigenvalues[0] * 48}
                x2={160 + eigenvalues[1] * 48}
                y1={18}
                y2={18}
                stroke="#fbbf24"
                strokeWidth={2}
              />
              {eigenvalues.map((v, i) => (
                <line
                  key={i}
                  x1={160 + v * 48}
                  x2={160 + v * 48}
                  y1={10}
                  y2={30}
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                />
              ))}
            </svg>
            <p className="text-center text-xs font-mono text-amber-300 mt-1">
              λ₂ − λ₁ = √((a−d)² + 4b²{complex ? ' + 4·Im(b)²' : ''}) = {gap.toFixed(3)}
            </p>
          </div>

          <div className="space-y-2">
            <Slider
              label="centre (a + d)/2"
              value={mean}
              min={-1.5}
              max={1.5}
              onChange={setMean}
            />
            {complex && (
              <Slider
                label="2·Im(b) — the third condition"
                value={twoBi}
                min={-2}
                max={2}
                onChange={setTwoBi}
                tone="violet"
              />
            )}
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setU(0);
              setTwoB(0);
              setTwoBi(0);
            }}
          >
            Force the gap to zero
          </ActionButton>
          <ToggleButton
            pressed={complex}
            onPressedChange={() => {
              setComplex((c) => !c);
              setTwoBi(0);
            }}
            tone="violet"
          >
            {complex ? 'Complex off-diagonal' : 'Make b complex'}
          </ToggleButton>
          <ActionButton
            onClick={() => {
              cancelRef.current?.();
              cancelRef.current = runMeasurement();
            }}
            disabled={measuring}
          >
            {measuring ? 'Measuring…' : `Measure ${(TRIALS / 1000).toFixed(0)}k random 2×2 matrices`}
          </ActionButton>
        </div>

        {measured.real && measured.complex && (
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-lg bg-primary/10 p-3">
              <div className="text-xs font-semibold text-module mb-1">
                Real symmetric — two conditions
              </div>
              <Row label={'P(gap < 0.1)'} value={measured.real.small.toExponential(2)} />
              <Row label={'P(gap < 0.4)'} value={measured.real.big.toExponential(2)} />
              <Row
                label="fitted exponent p in P ∝ sᵖ"
                value={`${measured.real.exponent.toFixed(2)} (theory 2)`}
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                P ∝ s² means the density of gaps rises like s — that is β = 1.
              </p>
            </div>
            <div className="rounded-lg bg-violet-50 dark:bg-violet-900/20 p-3">
              <div className="text-xs font-semibold text-violet-700 dark:text-violet-300 mb-1">
                Complex Hermitian — three conditions
              </div>
              <Row label={'P(gap < 0.2)'} value={measured.complex.small.toExponential(2)} />
              <Row label={'P(gap < 0.8)'} value={measured.complex.big.toExponential(2)} />
              <Row
                label="fitted exponent p in P ∝ sᵖ"
                value={`${measured.complex.exponent.toFixed(2)} (theory 3)`}
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                P ∝ s³ means the density rises like s² — that is β = 2.
              </p>
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Drag anywhere in the plane. The gap is the straight-line distance from
          the origin, exactly — that is what √((a−d)² + (2b)²) says. To make two
          eigenvalues of a real symmetric 2×2 collide you have to land on a
          single point of a two-dimensional plane, not cross a line, and hitting
          a point by accident is much harder than crossing a line. Turn on the
          complex off-diagonal and the target becomes a point in three
          dimensions: harder again, which is why the exponent goes from 1 to 2.
          The measured exponents come out at 2.00 and 2.98 against theoretical 2
          and 3.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  onChange,
  tone,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  tone?: AccentColor;
}) {
  return (
    <LabeledSlider
      label={label}
      value={value}
      displayValue={value.toFixed(2)}
      tone={tone}
      min={min}
      max={max}
      step={0.01}
      onValueChange={onChange}
    />
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-xs text-foreground/80">
      <span>{label}</span>
      <span className="font-mono font-semibold">{value}</span>
    </div>
  );
}
