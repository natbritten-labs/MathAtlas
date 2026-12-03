'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { formatReal, inDomain, REAL_RELATIONS, realVerdict, type RealRelationId } from '@/lib/set-theory/products';
import { drawCurve, INK, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Demo 3, second view: relations between real numbers drawn as sets of points in the plane, with a
 * vertical line x = c the reader drags. The relation is a function from its domain exactly when every
 * vertical line over the domain meets it once. The circle x² + y² = 4 fails (two points over most x),
 * its upper half passes; x = y² fails the same way, and y = √x on all of ℝ fails because negative x
 * have no partner at all. Verdicts and witnesses come from realVerdict in products.ts.
 */

const ORDER: RealRelationId[] = ['circle', 'upper', 'parabola', 'sideways', 'sqrt'];
const Y_HALF = 3;
const C_RANGE: [number, number] = [-3, 3];
const MARGIN = { left: 30, right: 12, top: 12, bottom: 26 };

/** Points of the relation over the window, as polylines (each branch a run of points). */
function branches(id: RealRelationId, xHalf: number): [number, number][][] {
  const rel = REAL_RELATIONS[id];
  const steps = 600;
  const out: [number, number][][] = [[], []];
  // Sample evenly, plus the points where branches meet or end, so the curves close up exactly.
  const xs = Array.from({ length: steps + 1 }, (_, k) => -xHalf + (2 * xHalf * k) / steps);
  xs.push(-2, 0, 2);
  xs.sort((p, q) => p - q);
  for (const x of xs) {
    const ys = rel.ys(x);
    if (ys.length === 0) {
      out[0].push([NaN, NaN]);
      out[1].push([NaN, NaN]);
    } else if (ys.length === 1) {
      out[0].push([x, ys[0]]);
      out[1].push([x, ys[0]]);
    } else {
      out[0].push([x, ys[0]]);
      out[1].push([x, ys[1]]);
    }
  }
  return out;
}

export function VerticalLinePanel() {
  const [id, setId] = useState<RealRelationId>('circle');
  const [c, setC] = useState(1);
  const dragging = useRef(false);
  const plotRef = useRef<ReturnType<typeof makePlot> | null>(null);

  const rel = REAL_RELATIONS[id];
  const verdict = useMemo(() => realVerdict(id), [id]);
  const ys = rel.ys(c);
  const inD = inDomain(rel.domain, c);
  const ok = !inD || ys.length === 1;

  const canvasRef = useCanvas(
    (ctx, w, h) => {
      const plotH = Math.max(1, h - MARGIN.top - MARGIN.bottom);
      const plotW = Math.max(1, w - MARGIN.left - MARGIN.right);
      // Equal scales on both axes, so the circle looks round.
      const xHalf = (Y_HALF * plotW) / plotH;
      const plot = makePlot(w, h, [-xHalf, xHalf], [-Y_HALF, Y_HALF], MARGIN);
      plotRef.current = plot;
      const X = plot.x;
      const Y = plot.y;

      // Grid and axes.
      ctx.save();
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let t = Math.ceil(-xHalf); t <= Math.floor(xHalf); t++) {
        ctx.beginPath();
        ctx.moveTo(X(t), plot.top);
        ctx.lineTo(X(t), plot.top + plot.height);
        ctx.stroke();
        if (t !== 0) label(ctx, t < 0 ? `−${-t}` : String(t), X(t), Y(0) + 13, INK.dim, 'center');
      }
      for (let t = -Y_HALF; t <= Y_HALF; t++) {
        ctx.beginPath();
        ctx.moveTo(plot.left, Y(t));
        ctx.lineTo(plot.left + plot.width, Y(t));
        ctx.stroke();
        if (t !== 0) label(ctx, t < 0 ? `−${-t}` : String(t), X(0) - 6, Y(t) + 4, INK.dim, 'right');
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, Y(0));
      ctx.lineTo(plot.left + plot.width, Y(0));
      ctx.moveTo(X(0), plot.top);
      ctx.lineTo(X(0), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();

      // The domain along the x-axis.
      const lo = Math.max(rel.domain.lo, -xHalf);
      const hi = Math.min(rel.domain.hi, xHalf);
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(X(lo), Y(0));
      ctx.lineTo(X(hi), Y(0));
      ctx.stroke();
      ctx.restore();

      // The relation's points.
      for (const b of branches(id, xHalf)) drawCurve(ctx, plot, b, INK.text, 2.4);

      // The witness of failure, ringed.
      if (verdict.witness) {
        const wx = verdict.witness.x;
        ctx.save();
        ctx.strokeStyle = INK.bad;
        ctx.lineWidth = 2;
        if (verdict.witness.ys.length === 0) {
          ctx.beginPath();
          ctx.arc(X(wx), Y(0), 8, 0, 2 * Math.PI);
          ctx.stroke();
        } else
          for (const y of verdict.witness.ys) {
            ctx.beginPath();
            ctx.arc(X(wx), Y(y), 8, 0, 2 * Math.PI);
            ctx.stroke();
          }
        ctx.restore();
      }

      // The vertical line x = c and where it meets the relation.
      const colour = !inD ? INK.muted : ys.length === 1 ? INK.good : INK.bad;
      ctx.save();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      if (!inD) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(X(c), plot.top);
      ctx.lineTo(X(c), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      for (const y of ys) {
        ctx.fillStyle = INK.result;
        ctx.beginPath();
        ctx.arc(X(c), Y(y), 6, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = INK.background;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      const side = c > 0 ? 'right' : 'left';
      label(ctx, `x = ${formatReal(c)}`, X(c) + (side === 'right' ? -6 : 6), plot.top + 14, colour, side);
      label(ctx, rel.label, plot.left + plot.width - 6, plot.top + plot.height - 8, INK.text, 'right');
    },
    [id, c, ys.length, inD, verdict],
  );

  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const plot = plotRef.current;
    if (!plot) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = plot.xInv(e.clientX - r.left);
    setC(Math.round(Math.max(C_RANGE[0], Math.min(C_RANGE[1], x)) * 20) / 20);
  };

  const ysText = ys.length === 0 ? 'none' : ys.map((y) => `y = ${formatReal(y)}`).join(' and ');
  const lineText = !inD
    ? `x = ${formatReal(c)} is not in the domain ${rel.domain.label}, so it needs no partner.`
    : ys.length === 1
      ? `x = ${formatReal(c)} has exactly one partner, ${ysText}.`
      : ys.length === 0
        ? `x = ${formatReal(c)} is in the domain but has no partner: no y makes ${rel.label} true.`
        : `x = ${formatReal(c)} has two partners, ${ysText}: f(${formatReal(c)}) would be ambiguous.`;

  const w = verdict.witness;
  const verdictText = verdict.isFunction
    ? `A function from ${rel.domain.label} to ℝ: every vertical line over the domain meets it exactly once.`
    : w!.ys.length === 0
      ? `Not a function on ${rel.domain.label}: x = ${formatReal(w!.x)} has no y at all (ringed on the axis).`
      : `Not a function on ${rel.domain.label}: x = ${formatReal(w!.x)} has two partners, y = ${formatReal(w!.ys[0])} and y = ${formatReal(w!.ys[1])} (ringed).`;

  return (
    <>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:p-4">
        <canvas
          ref={canvasRef}
          className="h-[320px] w-full touch-none rounded-lg"
          role="img"
          aria-label={`The relation ${rel.label} in the plane with the vertical line x = ${formatReal(c)}, which meets it ${ys.length === 0 ? 'nowhere' : ys.length === 1 ? 'once' : 'twice'}`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setFromPointer(e);
          }}
          onPointerMove={(e) => dragging.current && setFromPointer(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
        />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={String(ys.length)} label={`points on the line x = ${formatReal(c)}`} alarming={inD && ys.length !== 1} />
            <DemoStat value={rel.domain.label} label="domain (the x that need a partner)" />
          </div>
          <DemoCallout tone={ok ? 'emerald' : 'rose'}>{lineText}</DemoCallout>
          <DemoCallout tone={verdict.isFunction ? 'emerald' : 'rose'}>{verdictText}</DemoCallout>
        </div>
      </div>
      <DemoControls>
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Relation</div>
          <OptionGroup
            aria-label="Choose the relation"
            value={id}
            onValueChange={setId}
            options={ORDER.map((r) => ({ value: r, label: <MathText>{REAL_RELATIONS[r].label}</MathText> }))}
          />
        </div>
        <LabeledSlider label="Position of the line, x = c" value={c} min={C_RANGE[0]} max={C_RANGE[1]} step={0.05} displayValue={formatReal(c)} onValueChange={setC} />
        <Legend>
          <Key colour={INK.a}>domain</Key>
          <Key colour={INK.result}>points on the line</Key>
          <Key colour={INK.good}>exactly one: fine</Key>
          <Key colour={INK.bad}>none or two: not a function</Key>
        </Legend>
        <DemoNote>
          Drag on the picture or use the slider to move the line. A relation between real numbers is a set of points (x, y); it is a function from its domain to ℝ
          when every vertical line over the domain meets it exactly once. Lines outside the domain are dashed: those x need no partner.
        </DemoNote>
      </DemoControls>
    </>
  );
}
