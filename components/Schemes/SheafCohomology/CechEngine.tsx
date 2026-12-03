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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { INK, drawScreenText, pointerPos, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { classify, exponentWindow, exponents, h0, h1, serreDual, type MonomialClass } from '@/lib/schemes/cech';

/**
 * The Čech complex of O(n) on P¹ with the cover U₀ ∪ U₁, made visible.
 * Each tile is a Laurent monomial t^j = x₀<sup>n−j</sup> x₁<sup>j</sup> on the overlap. The
 * top row holds the sections over U₀ (j ≥ 0), the bottom row those over U₁
 * (j ≤ n). Running the differential d(σ₀, σ₁) = σ₁ − σ₀ drops both rows onto
 * the overlap: a monomial hit by both is a global section (the kernel, H⁰),
 * one hit by neither cannot be written as a difference (the cokernel, H¹).
 */

const HEIGHT = 400;
const ANIM = 2.4;
const ROSE = '#fb7185';
const CYAN = '#22d3ee';
const GOLD = '#fde68a';
const VIOLET = '#a78bfa';

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const sup = (n: number) => String(n).split('').map((c) => SUP[c]).join('');
const pow = (base: string, e: number) => (e === 0 ? '' : e === 1 ? base : `${base}${sup(e)}`);
const monomial = (a: number, b: number) => pow('x₀', a) + pow('x₁', b) || '1';
const tPow = (j: number) => (j === 0 ? '1' : j === 1 ? 't' : `t${sup(j)}`);

function ease(x: number) {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
}

export function CechEngine() {
  const [n, setN] = useState(2);
  const [phase, setPhase] = useState(1);
  const [running, setRunning] = useState(false);
  const [showDual, setShowDual] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const tilesRef = useRef<{ j: number; x: number; y: number; w: number; h: number }[]>([]);

  const exps = useMemo(() => exponentWindow(n, 2), [n]);

  useAnimationFrame((dt) => {
    const next = Math.min(1, phase + dt / ANIM);
    setPhase(next);
    if (next >= 1) setRunning(false);
  }, running);

  const run = () => {
    setPhase(0);
    setRunning(true);
  };

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const narrow = width < 560;
      const labelW = narrow ? 0 : 92;
      const left = labelW + 12;
      const right = width - 12;
      const count = exps.length;
      const gap = 4;
      const tileW = (right - left - gap * (count - 1)) / count;
      const tileH = narrow ? 34 : 38;
      const xOf = (j: number) => left + (j - exps[0]) * (tileW + gap);

      // P¹ as two charts glued along the overlap
      const pTop = 16;
      const pMid = pTop + 34;
      const chartL = left;
      const chartR = right;
      const span = chartR - chartL;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
      ctx.beginPath();
      ctx.moveTo(chartL, pMid - 5);
      ctx.lineTo(chartL + span * 0.72, pMid - 5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.beginPath();
      ctx.moveTo(chartL + span * 0.28, pMid + 5);
      ctx.lineTo(chartR, pMid + 5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(253, 230, 138, 0.12)';
      ctx.fillRect(chartL + span * 0.28, pMid - 14, span * 0.44, 28);
      const small = '11px ui-sans-serif, system-ui, sans-serif';
      drawScreenText(ctx, 'U₀ = {x₀ ≠ 0} ∋ 0', chartL, pMid - 12, { baseline: 'bottom', color: ROSE, font: small });
      drawScreenText(ctx, '∞ ∈ U₁ = {x₁ ≠ 0}', chartR, pMid + 12, { align: 'right', color: CYAN, font: small });
      drawScreenText(ctx, 'overlap U₀₁ = Spec k[t, t⁻¹]', chartL + span * 0.5, pMid - 12, { align: 'center', baseline: 'bottom', color: GOLD, font: small });

      // rows
      const yU0 = pMid + 52;
      const yOv = yU0 + tileH + 70;
      const yU1 = yOv + tileH + 70;
      if (!narrow) {
        drawScreenText(ctx, 'over U₀', 10, yU0 + tileH / 2, { baseline: 'middle', color: ROSE, font: small });
        drawScreenText(ctx, 'on U₀₁', 10, yOv + tileH / 2, { baseline: 'middle', color: GOLD, font: small });
        drawScreenText(ctx, 'over U₁', 10, yU1 + tileH / 2, { baseline: 'middle', color: CYAN, font: small });
      }
      const e = ease(phase);
      const tiles: typeof tilesRef.current = [];

      const tile = (x: number, y: number, fill: string, stroke: string, text: string, sub?: string, alpha = 1) => {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, tileW, tileH, 6);
        ctx.fill();
        ctx.stroke();
        const big = tileW > 40 ? '13px ui-sans-serif, system-ui, sans-serif' : '11px ui-sans-serif, system-ui, sans-serif';
        ctx.font = big;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = INK.text;
        ctx.fillText(text, x + tileW / 2, y + (sub ? tileH * 0.36 : tileH / 2));
        if (sub) {
          ctx.font = '9px ui-sans-serif, system-ui, sans-serif';
          ctx.fillStyle = INK.muted;
          ctx.fillText(sub, x + tileW / 2, y + tileH * 0.74);
        }
        ctx.globalAlpha = 1;
      };

      const showSub = tileW > 50;
      // overlap row: the target C¹
      for (const j of exps) {
        const cls = classify(j, n);
        const x = xOf(j);
        let fill = 'rgba(148, 163, 184, 0.06)';
        let stroke = 'rgba(148, 163, 184, 0.35)';
        if (e >= 1) {
          if (cls === 'both') {
            fill = 'rgba(253, 230, 138, 0.22)';
            stroke = GOLD;
          } else if (cls === 'neither') {
            fill = 'rgba(167, 139, 250, 0.28)';
            stroke = VIOLET;
          } else {
            fill = cls === 'U0' ? 'rgba(251, 113, 133, 0.14)' : 'rgba(34, 211, 238, 0.14)';
            stroke = cls === 'U0' ? 'rgba(251, 113, 133, 0.6)' : 'rgba(34, 211, 238, 0.6)';
          }
        }
        const [a, b] = exponents(j, n);
        tile(x, yOv, fill, stroke, tPow(j), showSub ? monomial(a, b) : undefined);
        tiles.push({ j, x, y: yOv, w: tileW, h: tileH });
        if (picked === j) {
          ctx.strokeStyle = INK.white;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(x - 3, yOv - 3, tileW + 6, tileH + 6, 8);
          ctx.stroke();
        }
      }

      // the two source rows, falling onto the overlap as the differential runs
      for (const j of exps) {
        const cls = classify(j, n);
        const x = xOf(j);
        const [a, b] = exponents(j, n);
        const moving = e > 0 && e < 1;
        if (cls === 'both' || cls === 'U0') {
          tile(x, yU0, 'rgba(251, 113, 133, 0.22)', ROSE, tPow(j), showSub ? monomial(a, b) : undefined, moving ? 0.35 : 0.9);
          tiles.push({ j, x, y: yU0, w: tileW, h: tileH });
          if (moving) tile(x, yU0 + (yOv - yU0) * e, 'rgba(251, 113, 133, 0.35)', ROSE, `−${tPow(j)}`, undefined, 1 - 0.5 * e);
        }
        if (cls === 'both' || cls === 'U1') {
          tile(x, yU1, 'rgba(34, 211, 238, 0.22)', CYAN, tPow(j), showSub ? monomial(a, b) : undefined, moving ? 0.35 : 0.9);
          tiles.push({ j, x, y: yU1, w: tileW, h: tileH });
          if (moving) tile(x, yU1 - (yU1 - yOv) * e, 'rgba(34, 211, 238, 0.35)', CYAN, `+${tPow(j)}`, undefined, 1 - 0.5 * e);
        }
      }

      // after the run: brackets for H⁰ and H¹
      if (e >= 1) {
        const bracket = (js: number[], y: number, color: string, text: string, below: boolean) => {
          if (!js.length) return;
          const x0 = xOf(js[0]);
          const x1 = xOf(js[js.length - 1]) + tileW;
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          const yy = below ? y + tileH + 10 : y - 10;
          ctx.moveTo(x0, yy + (below ? -5 : 5));
          ctx.lineTo(x0, yy);
          ctx.lineTo(x1, yy);
          ctx.lineTo(x1, yy + (below ? -5 : 5));
          ctx.stroke();
          drawScreenText(ctx, text, (x0 + x1) / 2, below ? yy + 4 : yy - 4, { align: 'center', baseline: below ? 'top' : 'bottom', color, font: '12px ui-sans-serif, system-ui, sans-serif' });
        };
        const both = exps.filter((j) => classify(j, n) === 'both');
        const neither = exps.filter((j) => classify(j, n) === 'neither');
        bracket(both, yOv, GOLD, `H⁰: σ₀ = σ₁ on the overlap (${both.length})`, false);
        bracket(neither, yOv, VIOLET, `H¹: no chart reaches (${neither.length})`, true);
        if (!both.length && !neither.length) drawScreenText(ctx, 'every monomial is reached exactly once: H⁰ = H¹ = 0', (left + right) / 2, yOv - 14, { align: 'center', baseline: 'bottom', color: INK.muted, font: '12px ui-sans-serif, system-ui, sans-serif' });
        if (showDual && neither.length) {
          drawScreenText(ctx, `Serre dual: H⁰(O(${-n - 2})) = ${neither.map((j) => { const jd = serreDual(j, n); const [a, b] = exponents(jd, -n - 2); return monomial(a, b); }).join(', ')}`, (left + right) / 2, yU1 + 4, { align: 'center', color: VIOLET, font: '12px ui-sans-serif, system-ui, sans-serif' });
        }
      } else {
        drawScreenText(ctx, 'd(σ₀, σ₁) = σ₁ − σ₀', (left + right) / 2, yOv + tileH + 36, { align: 'center', color: INK.muted, font: '12px ui-sans-serif, system-ui, sans-serif' });
      }
      tilesRef.current = tiles;
    },
    [n, phase, exps, showDual, picked]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const hit = tilesRef.current.find((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h);
    setPicked(hit ? hit.j : null);
  };

  const h0n = h0(n);
  const h1n = h1(n);
  const pickedInfo = (() => {
    if (picked === null) return null;
    const [a, b] = exponents(picked, n);
    const cls: MonomialClass = classify(picked, n);
    const meaning: Record<MonomialClass, string> = {
      both: 'It is regular on both charts and the two agree: a global section, part of H⁰.',
      U0: 'It extends over U₀ only, so it lies in the image of d but is not a global section.',
      U1: 'It extends over U₁ only, so it lies in the image of d but is not a global section.',
      neither: 'Neither chart can supply it, so it is not of the form σ₁ − σ₀: it survives in H¹.',
    };
    return (
      <>
        <strong>{tPow(picked)} = {monomial(a, b)}.</strong> On U₀ it is x₀{sup(n)} · {tPow(picked)}, regular when j = {picked}{' '}
        ≥ 0 ({picked >= 0 ? 'yes' : 'no'}). On U₁, with s = 1/t, it is x₁{sup(n)} · {n - picked === 0 ? '1' : `s${sup(n - picked)}`}, regular
        when n − j = {n - picked} ≥ 0 ({n - picked >= 0 ? 'yes' : 'no'}). {meaning[cls]}
      </>
    );
  })();

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer"
        style={{ height: HEIGHT }}
        onPointerDown={onPointerDown}
        role="img"
        aria-label={`Čech complex of O(${n}) on P¹: h⁰ = ${h0n}, h¹ = ${h1n}`}
      />
      <DemoControls>
        <LabeledSlider
          label="Twist n in O(n)"
          value={n}
          min={-4}
          max={6}
          onValueChange={(v) => {
            setN(v);
            setPicked(null);
            run();
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={run}>
            Run the Čech differential
          </ActionButton>
          <ToggleButton pressed={showDual} onPressedChange={setShowDual}>
            Show the Serre dual
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={h0n} label="h⁰ = max(n+1, 0)" tone="amber" />
          <DemoStat value={h1n} label="h¹ = max(−n−1, 0)" tone="violet" />
          <DemoStat value={`${h0n} − ${h1n} = ${String(h0n - h1n).replace('-', '−')}`} label={`Riemann–Roch: n + 1 = ${String(n + 1).replace('-', '−')} ✓`} tone="emerald" />
          <DemoStat value={`${h1n} = ${h0(-n - 2)}`} label={`Serre: h¹(O(${String(n).replace('-', '−')})) = h⁰(O(${String(-n - 2).replace('-', '−')})) ✓`} tone="cyan" />
        </div>
        <DemoCallout>
          {pickedInfo ?? (
            <p>
              {n >= 0
                ? `For n = ${n} the rose and cyan rows overlap in ${h0n} monomials, x₀ⁿ, …, x₁ⁿ: the degree-${n} polynomials, which are the global sections. Together the rows cover every monomial, so nothing is left for H¹.`
                : n === -1
                  ? 'For n = −1 the rows meet nowhere and miss nothing: each monomial comes from exactly one chart. O(−1) has no cohomology at all.'
                  : `For n = ${String(n).replace('-', '−')} the rows are pulled apart and leave a gap of ${h1n} monomial${h1n > 1 ? 's' : ''} (${h1n > 1 ? `${tPow(n + 1)} … t⁻¹` : 't⁻¹'}) that neither chart can reach. Those are a basis of H¹. Click any tile for details.`}
            </p>
          )}
        </DemoCallout>
        <DemoNote>
          Tiles are monomials x₀<sup>n−j</sup> x₁<sup>j</sup> on the overlap, written t<sup>j</sup> with t = x₁/x₀. Rose tiles are the sections over U₀ (j ≥
          0), cyan the sections over U₁ (j ≤ n). Every Laurent polynomial is a finite sum of these, so the counts are the
          dimensions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
