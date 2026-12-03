'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { formatReal, formatUnit, stairInverse, stairMap, tanInverse, tanMap } from '@/lib/set-theory/diagonal';
import { INK, arrow, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Demo 3, first tab: (0, 1) and the whole line ℝ have the same size. The open interval is drawn
 * above the line; a fan of guide points shows where each goes, and the reader drags a point on the
 * interval (or uses the arrow keys, or the "halfway to the end" buttons) and watches its image run
 * off towards ±∞ as it nears an end. Two bijections: x ↦ tan(π(x − ½)), and a piecewise-linear one
 * with infinitely many pieces.
 */

const H = 300;
const MARGIN = 28;
const TOP_Y = 70;
const LINE_Y = 228;
const VIEW = 6; // the line is drawn from −VIEW to VIEW
const LIMIT = 1e-12; // closest approach to an end

type MapKind = 'tan' | 'stairs';

export function StretchPanel() {
  const [kind, setKind] = useState<MapKind>('tan');
  const [x, setX] = useState(0.8);
  const dragging = useRef(false);

  const f = kind === 'tan' ? tanMap : stairMap;
  const fInv = kind === 'tan' ? tanInverse : stairInverse;
  const y = f(x);
  const back = y === null ? null : fInv(y);

  const ref = useCanvas(
    (ctx, width) => {
      const left = MARGIN;
      const right = width - MARGIN;
      const ix = (t: number) => left + t * (right - left);
      const lx = (v: number) => (left + right) / 2 + (v / VIEW) * ((right - left) / 2);

      // The interval (0, 1).
      ctx.strokeStyle = INK.a;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ix(0), TOP_Y);
      ctx.lineTo(ix(1), TOP_Y);
      ctx.stroke();
      for (const end of [0, 1]) {
        ctx.fillStyle = INK.background;
        ctx.strokeStyle = INK.a;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ix(end), TOP_Y, 5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
      label(ctx, '0', ix(0), TOP_Y - 12, INK.muted, 'center');
      label(ctx, '1', ix(1), TOP_Y - 12, INK.muted, 'center');
      label(ctx, '(0, 1): ends left out', (left + right) / 2, TOP_Y - 26, INK.a, 'center');

      // The line ℝ.
      ctx.strokeStyle = INK.b;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(left - 8, LINE_Y);
      ctx.lineTo(right + 8, LINE_Y);
      ctx.stroke();
      arrow(ctx, right, LINE_Y, 16, 0, INK.b, 2);
      arrow(ctx, left, LINE_Y, -16, 0, INK.b, 2);
      for (let v = -VIEW; v <= VIEW; v++) {
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx(v), LINE_Y - 4);
        ctx.lineTo(lx(v), LINE_Y + 4);
        ctx.stroke();
        if (v % 2 === 0) label(ctx, v < 0 ? `−${-v}` : String(v), lx(v), LINE_Y + 20, INK.muted, 'center');
      }
      label(ctx, 'ℝ, the whole line', (left + right) / 2, LINE_Y + 40, INK.b, 'center');

      // The fan of guide points: twentieths for the tangent, piece boundaries for the stairs.
      const guides: number[] = [];
      if (kind === 'tan') for (let k = 1; k < 20; k++) guides.push(k / 20);
      else
        for (let k = 1; k <= 8; k++) {
          guides.push(Math.pow(2, -k));
          guides.push(1 - Math.pow(2, -k));
        }
      for (const g of guides) {
        const v = f(g);
        if (v === null) continue;
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ix(g), TOP_Y);
        // A far-away image: the line heads off the side of the picture, and the canvas clips it.
        ctx.lineTo(lx(Math.max(-1e4, Math.min(1e4, v))), LINE_Y);
        ctx.stroke();
        disc(ctx, ix(g), TOP_Y, 2.5, INK.a);
        if (Math.abs(v) <= VIEW) disc(ctx, lx(v), LINE_Y, 2.5, INK.b);
      }

      // The reader's point and its image.
      const px = ix(x);
      ctx.strokeStyle = INK.result;
      ctx.lineWidth = 2;
      if (y !== null && Math.abs(y) <= VIEW) {
        ctx.beginPath();
        ctx.moveTo(px, TOP_Y);
        ctx.lineTo(lx(y), LINE_Y);
        ctx.stroke();
        disc(ctx, lx(y), LINE_Y, 6, INK.result);
        label(ctx, `f(x) = ${formatReal(y, 2)}`, lx(y), LINE_Y - 12, INK.result, 'center');
      } else if (y !== null) {
        const edge = y > 0 ? right : left;
        ctx.beginPath();
        ctx.moveTo(px, TOP_Y);
        ctx.lineTo(edge, LINE_Y - 22);
        ctx.stroke();
        arrow(ctx, edge - (y > 0 ? 18 : -18), LINE_Y - 22, y > 0 ? 18 : -18, 0, INK.result, 2.5);
        label(ctx, `f(x) = ${formatReal(y, 2)}, off the picture`, edge, LINE_Y - 34, INK.result, y > 0 ? 'right' : 'left');
      }
      disc(ctx, px, TOP_Y, 9, INK.handle);
      disc(ctx, px, TOP_Y, 4, INK.background);
      label(ctx, `x = ${formatUnit(x)}`, px, TOP_Y + 26, INK.text, 'center');
    },
    [kind, x],
  );

  const fromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const w = e.currentTarget.getBoundingClientRect().width;
    const t = (px - MARGIN) / (w - 2 * MARGIN);
    setX(Math.min(1 - 0.0005, Math.max(0.0005, t)));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const stepSize = e.shiftKey ? 0.001 : 0.01;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setX((v) => Math.min(1 - 0.0005, v + stepSize));
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setX((v) => Math.max(0.0005, v - stepSize));
    else return;
    e.preventDefault();
  };

  const nearEnd = Math.min(x, 1 - x);

  return (
    <>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose the bijection"
          options={[
            { value: 'tan', label: 'Tangent: tan(π(x − ½))' },
            { value: 'stairs', label: 'Straight pieces, infinitely many' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="block w-full cursor-grab touch-none"
          style={{ height: H }}
          tabIndex={0}
          role="slider"
          aria-label="A point x in the open interval from 0 to 1; drag it or use the arrow keys"
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={x}
          aria-valuetext={`x = ${x}, f(x) = ${y === null ? 'undefined' : formatReal(y)}`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            fromPointer(e);
          }}
          onPointerMove={(e) => dragging.current && fromPointer(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onKeyDown={onKey}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setX((v) => v / 2)} disabled={x < LIMIT}>
            Halfway to 0
          </ActionButton>
          <ActionButton onClick={() => setX(0.5)}>Back to ½</ActionButton>
          <ActionButton onClick={() => setX((v) => (1 + v) / 2)} disabled={1 - x < LIMIT}>
            Halfway to 1
          </ActionButton>
        </div>
        <DemoCallout>
          {y === null
            ? 'x must lie strictly between 0 and 1.'
            : nearEnd < 1e-3
              ? `x is within ${nearEnd < 1e-4 ? formatUnit(nearEnd) : formatReal(nearEnd, 4)} of an end, and its image is already ${formatReal(y, 2)}. Keep halving: the image runs off as far as you like, but no point of the open interval goes to ±∞, because ±∞ is not a number on the line.`
              : `x = ${formatReal(x, 4)} goes to ${formatReal(y, 3)}, and the inverse sends ${formatReal(y, 3)} back to ${back === null ? '—' : formatUnit(back)}. Every point of the interval has one image, and every point of the line has one point that goes to it.`}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatUnit(x)} label="x in (0, 1)" />
          <DemoStat value={y === null ? '—' : formatReal(y, 3)} label="f(x) on the line" />
          <DemoStat value={back === null ? '—' : formatUnit(back)} label="f⁻¹(f(x)), back again" />
          <DemoStat value={nearEnd < 1e-4 ? formatUnit(nearEnd) : formatReal(nearEnd, 4)} label="distance to the nearer end" />
        </div>
        <Legend>
          <Key colour={INK.a}>the interval (0, 1)</Key>
          <Key colour={INK.b}>the line ℝ</Key>
          <Key colour={INK.result}>your point and where it goes</Key>
        </Legend>
        <DemoNote>
          Drag the point, or focus the picture and use the arrow keys (Shift for small steps). The faint fan shows where evenly spaced points go
          {kind === 'stairs'
            ? ': each stretch between 1 − 2⁻ᵏ and 1 − 2⁻ᵏ⁻¹ is laid straight onto one unit [k, k + 1), and the left half mirrors the right. With finitely many straight pieces the image would stay bounded, so infinitely many are needed.'
            : ': the middle is barely stretched, the ends enormously. tan(π(x − ½)) is increasing and takes every real value once as x runs over (0, 1).'}
        </DemoNote>
      </DemoControls>
    </>
  );
}
