'use client';

import React, { useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { INK, drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { EXAMPLES, PROPERTIES, type ExampleId, type Property } from '@/lib/schemes/properties';
import { cn } from '@/lib/utils';

/**
 * A gallery of schemes that each break one property, with the valuative
 * criteria acted out. A map from the punctured disc Spec K (K = k((t))) is a
 * point moving as t → 0; separatedness asks that it have at most one limit,
 * properness that it have exactly one. The disc on the left is Spec R
 * (R = k[[t]]): its centre is the closed point the limit would fill in.
 */

const DURATION = 3.2;
const DISC_ANGLE = -0.6;

const LABEL: Record<Property, string> = {
  reduced: 'Reduced',
  irreducible: 'Irreducible',
  integral: 'Integral',
  separated: 'Separated',
  proper: 'Proper',
  smooth: 'Smooth',
};

interface Frame {
  cx: number;
  cy: number;
  U: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

type Pt = [number, number];

/** Position of the moving point at parameter t ∈ (0, 1], in canvas pixels. */
function image(id: ExampleId, t: number, f: Frame): Pt {
  const { cx, cy, U } = f;
  switch (id) {
    case 'fat-point':
      return [cx, cy];
    case 'crossing-lines':
    case 'affine-line':
      return [cx + (U * 0.45) / t, cy];
    case 'doubled-origin':
      return [cx + U * 1.5 * t, cy];
    case 'projective-line': {
      const theta = 2 * Math.atan(0.45 / t);
      return [cx + U * Math.sin(theta), cy + U * Math.cos(theta)];
    }
    case 'cusp': {
      const u = 0.55 / t;
      return [cx - U * 0.6 + U * 0.5 * u * u, cy - U * 0.5 * u * u * u];
    }
  }
}

function drawSpace(ctx: CanvasRenderingContext2D, id: ExampleId, f: Frame, done: boolean, limits: number) {
  const { cx, cy, U, left, right } = f;
  ctx.lineCap = 'round';
  const curve = (color: string, w = 3) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
  };
  const dot = (x: number, y: number, r: number, color: string) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const font = '13px ui-sans-serif, system-ui, sans-serif';

  switch (id) {
    case 'fat-point': {
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(253, 164, 175, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, U * 0.5, U * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // the nilpotent tangent direction
      curve('#fda4af', 2.5);
      ctx.beginPath();
      ctx.moveTo(cx - U * 0.42, cy);
      ctx.lineTo(cx + U * 0.42, cy);
      ctx.stroke();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * U * 0.42, cy);
        ctx.lineTo(cx + s * (U * 0.42 - 9), cy - 6);
        ctx.moveTo(cx + s * U * 0.42, cy);
        ctx.lineTo(cx + s * (U * 0.42 - 9), cy + 6);
        ctx.stroke();
      }
      glow(cx, cy, 26, 'rgba(251, 113, 133, 0.6)');
      dot(cx, cy, 7, '#fb7185');
      drawScreenText(ctx, 'one point, plus a tangent direction x with x² = 0', cx, cy + U * 0.3, { align: 'center', color: INK.muted, font });
      break;
    }
    case 'crossing-lines': {
      curve('#38bdf8');
      ctx.beginPath();
      ctx.moveTo(left, cy);
      ctx.lineTo(right, cy);
      ctx.stroke();
      curve('#a78bfa');
      ctx.beginPath();
      ctx.moveTo(cx, f.top);
      ctx.lineTo(cx, f.bottom);
      ctx.stroke();
      glow(cx, cy, 18, 'rgba(244, 63, 94, 0.7)');
      dot(cx, cy, 5, INK.bad);
      drawScreenText(ctx, 'V(y)', right - 8, cy + 8, { align: 'right', color: '#38bdf8', font });
      drawScreenText(ctx, 'V(x)', cx + 8, f.top + 4, { color: '#a78bfa', font });
      drawScreenText(ctx, 'node: both partials vanish', cx + 10, cy + 10, { color: INK.bad, font: '12px ui-sans-serif, system-ui, sans-serif' });
      break;
    }
    case 'doubled-origin': {
      curve('#38bdf8');
      ctx.beginPath();
      ctx.moveTo(left, cy);
      ctx.lineTo(cx - 12, cy);
      ctx.moveTo(cx + 12, cy);
      ctx.lineTo(right, cy);
      ctx.stroke();
      // the two origins, slightly above and below the gap
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy);
      ctx.quadraticCurveTo(cx, cy - 22, cx + 12, cy);
      ctx.moveTo(cx - 12, cy);
      ctx.quadraticCurveTo(cx, cy + 22, cx + 12, cy);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      const c1 = done && limits === 2 ? '#fde68a' : '#38bdf8';
      if (done && limits === 2) {
        glow(cx, cy - 14, 22, 'rgba(253, 230, 138, 0.8)');
        glow(cx, cy + 14, 22, 'rgba(253, 230, 138, 0.8)');
      }
      dot(cx, cy - 14, 6, c1);
      dot(cx, cy + 14, 6, c1);
      drawScreenText(ctx, '0₁', cx, cy - 26, { align: 'center', baseline: 'bottom', color: INK.text, font });
      drawScreenText(ctx, '0₂', cx, cy + 26, { align: 'center', color: INK.text, font });
      break;
    }
    case 'affine-line': {
      curve('#38bdf8');
      ctx.beginPath();
      ctx.moveTo(left, cy);
      ctx.lineTo(right, cy);
      ctx.stroke();
      dot(cx, cy, 4, INK.text);
      drawScreenText(ctx, '0', cx, cy + 10, { align: 'center', color: INK.muted, font });
      drawScreenText(ctx, 'no point at ∞', right - 4, cy - 12, { align: 'right', baseline: 'bottom', color: INK.muted, font });
      break;
    }
    case 'projective-line': {
      curve('#38bdf8');
      ctx.beginPath();
      ctx.arc(cx, cy, U, 0, Math.PI * 2);
      ctx.stroke();
      dot(cx, cy + U, 4, INK.text);
      drawScreenText(ctx, '0', cx, cy + U + 10, { align: 'center', color: INK.muted, font });
      const inf = done ? '#fde68a' : '#f472b6';
      if (done) glow(cx, cy - U, 24, 'rgba(253, 230, 138, 0.8)');
      dot(cx, cy - U, 6, inf);
      drawScreenText(ctx, '∞ = [0 : 1]', cx, cy - U - 12, { align: 'center', baseline: 'bottom', color: inf, font });
      break;
    }
    case 'cusp': {
      curve('#38bdf8');
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const u = -1.6 + (3.2 * i) / 200;
        const x = cx - U * 0.6 + U * 0.5 * u * u;
        const y = cy - U * 0.5 * u * u * u;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      glow(cx - U * 0.6, cy, 18, 'rgba(244, 63, 94, 0.7)');
      dot(cx - U * 0.6, cy, 5, INK.bad);
      drawScreenText(ctx, 'cusp: ∂/∂x = −3x², ∂/∂y = 2y vanish here', cx - U * 0.6 - 8, cy + 12, { color: INK.bad, font: '12px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, 'y² = x³', cx + U * 0.4, f.top + 4, { color: '#38bdf8', font });
      break;
    }
  }
}

export function ValuativeCriterionTheatre() {
  const [exampleId, setExampleId] = useState<ExampleId>('doubled-origin');
  const [focus, setFocus] = useState<Property>('separated');
  const [s, setS] = useState(0);
  const [running, setRunning] = useState(true);

  const example = EXAMPLES.find((e) => e.id === exampleId)!;
  const done = s >= 1;

  useAnimationFrame((dt) => {
    const next = Math.min(1, s + dt / DURATION);
    setS(next);
    if (next >= 1) setRunning(false);
  }, running);

  const choose = (id: ExampleId) => {
    const ex = EXAMPLES.find((e) => e.id === id)!;
    setExampleId(id);
    setFocus(ex.focus);
    setS(0);
    setRunning(true);
  };

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 560;
      const discR = wide ? 58 : 38;
      const discCx = wide ? 95 : 16 + discR;
      const discCy = wide ? height / 2 : 18 + discR;
      const frame: Frame = wide
        ? { left: 200, right: width - 20, top: 24, bottom: height - 24, cx: 200 + (width - 220) * 0.45, cy: height / 2, U: Math.min(width - 220, height) * 0.3 }
        : { left: 16, right: width - 16, top: 2 * discR + 40, bottom: height - 20, cx: width * 0.45, cy: (2 * discR + 40 + height) / 2, U: Math.min(width, height - 2 * discR - 40) * 0.3 };

      // Spec R: the disc. Its centre is the closed point, the rest the generic point Spec K
      const g = ctx.createRadialGradient(discCx, discCy, 0, discCx, discCy, discR);
      g.addColorStop(0, 'rgba(167, 139, 250, 0.35)');
      g.addColorStop(1, 'rgba(167, 139, 250, 0.08)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(discCx, discCy, discR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const t = Math.max(1 - s, 1e-3);
      const centreFilled = done && example.limits >= 1;
      ctx.beginPath();
      ctx.arc(discCx, discCy, 5, 0, Math.PI * 2);
      if (centreFilled) {
        ctx.fillStyle = '#fde68a';
        ctx.fill();
      } else {
        ctx.fillStyle = INK.background;
        ctx.fill();
        ctx.strokeStyle = done ? INK.bad : '#a78bfa';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      const mx = discCx + discR * 0.85 * t * Math.cos(DISC_ANGLE);
      const my = discCy + discR * 0.85 * t * Math.sin(DISC_ANGLE);
      if (!done) {
        ctx.beginPath();
        ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#f472b6';
        ctx.fill();
      }
      const small = '11px ui-sans-serif, system-ui, sans-serif';
      drawScreenText(ctx, 'Spec k[[t]]', discCx, discCy + discR + 8, { align: 'center', color: INK.muted, font: small });
      drawScreenText(ctx, done ? (example.limits === 0 ? 'centre: nowhere to go' : example.limits === 2 ? 'centre: two choices' : 'centre: filled in') : `t = ${t.toFixed(2)}`, discCx, discCy - discR - 6, {
        align: 'center',
        baseline: 'bottom',
        color: done ? (example.limits === 1 ? '#fde68a' : INK.bad) : INK.text,
        font: small,
      });

      // the space and the moving point
      ctx.save();
      ctx.beginPath();
      ctx.rect(frame.left - 10, 0, frame.right - frame.left + 20, height);
      ctx.clip();
      drawSpace(ctx, exampleId, frame, done, example.limits);

      // trail
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      const steps = 80;
      for (let i = 0; i <= steps; i++) {
        const ti = 1 - (s * i) / steps;
        const [x, y] = image(exampleId, Math.max(ti, 1e-3), frame);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      const [px, py] = image(exampleId, t, frame);
      const onScreen = px > frame.left - 5 && px < frame.right + 5 && py > -5 && py < height + 5;
      if (onScreen && !(done && example.limits === 2)) {
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#f472b6';
        ctx.fill();
        ctx.strokeStyle = INK.background;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();

      if (!onScreen) {
        const ex = Math.min(px, frame.right - 6);
        const ey = Math.max(Math.min(py, frame.bottom), frame.top);
        drawScreenText(ctx, '→ ∞: no limit here', ex, ey - 10, { align: 'right', baseline: 'bottom', color: INK.bad, font: '13px ui-sans-serif, system-ui, sans-serif' });
      }
      if (done && example.limits === 2) {
        drawScreenText(ctx, 'both 0₁ and 0₂ are limits', frame.cx, frame.cy + 48, { align: 'center', color: '#fde68a', font: '13px ui-sans-serif, system-ui, sans-serif' });
      }
    },
    [s, exampleId, example.limits, done]
  );

  const verdict = (() => {
    if (!done) return null;
    if (example.limits === 2)
      return 'The point t ↦ t has two limits, 0₁ and 0₂: the map from the punctured disc extends over the disc in two ways. Uniqueness fails, so the scheme is not separated.';
    if (example.limits === 0)
      return 'The point runs off to infinity and never arrives: the map from the punctured disc does not extend over the disc at all. Existence fails, so the scheme is not proper. Limits that exist are still unique, because it is separated.';
    if (exampleId === 'projective-line')
      return 'The same curve t ↦ 1/t that escaped from A¹ now lands at ∞ = [1 : 1/t] = [t : 1] → [0 : 1], exactly one limit. Every punctured disc in P¹ extends uniquely, so P¹ is proper.';
    return 'There is nowhere else for the point to go, so it has exactly one limit: the map extends uniquely. A finite scheme over k is proper.';
  })();

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 380 }} role="img" aria-label={`${example.name}: ${example.formula}, with a punctured disc mapping in`} />
      <DemoControls>
        <OptionGroup
          aria-label="Example"
          value={exampleId}
          onValueChange={choose}
          options={EXAMPLES.map((e) => ({ value: e.id, label: e.name }))}
        />
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="font-mono text-sm text-foreground">{example.formula}</div>
          <div className="flex gap-2">
            <ActionButton
              primary
              onClick={() => {
                setS(0);
                setRunning(true);
              }}
            >
              Run the valuative criterion
            </ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6" role="list" aria-label="Properties">
          {PROPERTIES.map((p) => {
            const ok = example.has[p];
            return (
              <button
                key={p}
                type="button"
                role="listitem"
                onClick={() => setFocus(p)}
                className={cn(
                  'rounded-md border px-2 py-1.5 text-left text-xs transition-colors',
                  ok ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-rose-500/40 bg-rose-500/10',
                  focus === p && 'ring-2 ring-primary'
                )}
              >
                <span className={cn('mr-1 font-bold', ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>{ok ? '✓' : '✗'}</span>
                {LABEL[p]}
              </button>
            );
          })}
        </div>
        <DemoCallout>
          <p>
            <strong>{LABEL[focus]}?</strong> {example.has[focus] ? 'Yes.' : 'No.'} {example.why[focus]}
          </p>
          {verdict && (focus === 'separated' || focus === 'proper') && <p className="mt-2">{verdict}</p>}
        </DemoCallout>
        <DemoNote>
          The disc is Spec k[[t]]: its centre is the closed point, everything else the generic point Spec k((t)). A point of X
          over the punctured disc is a curve approaching t = 0; filling in the centre means finding its limit. Click any
          property to see why it holds or fails.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
