'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { layout, ordinalText, picOf, predecessor, type Tick } from '@/lib/set-theory/well-orders';
import { compare, equals, isLimit, isZero, mul, nat, OMEGA, omegaPow, successor, ZERO_ORD, type Ordinal } from '@/lib/set-theory/ordinals';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { drawRuler, nearestTick, tickHeight } from './drawRuler';

/**
 * Demo 1, first tab: the ordinal ruler. Every ordinal below the chosen bound λ is a mark: 0, 1, 2, …
 * crowding towards ω, then ω, ω + 1, … towards ω·2, and so on. The zoom slider moves λ out through
 * ω·n, ω², ω³ to ω^ω. Tap a mark (or use the arrow keys) to read its Cantor normal form, whether it
 * is a successor or a limit, and its predecessor. The marks and their positions come from
 * `layout` in well-orders.ts, which labels each mark with the ordinal of the marks before it.
 */

const H = 200;
const MARGIN = 18;
const BASE_Y = 118;

const STAGES: { bound: Ordinal }[] = [
  { bound: OMEGA },
  { bound: mul(OMEGA, nat(2)) },
  { bound: mul(OMEGA, nat(3)) },
  { bound: mul(OMEGA, nat(6)) },
  { bound: omegaPow(nat(2)) },
  { bound: mul(omegaPow(nat(2)), nat(2)) },
  { bound: mul(omegaPow(nat(2)), nat(3)) },
  { bound: omegaPow(nat(3)) },
  { bound: omegaPow(nat(4)) },
  { bound: omegaPow(OMEGA) },
];

export function RulerPanel() {
  const [stage, setStage] = useState(1);
  const [selected, setSelected] = useState<Ordinal>(OMEGA);
  const ticksRef = useRef<Tick[]>([]);
  const bound = STAGES[stage].bound;
  const pic = useMemo(() => picOf(bound)!, [bound]);
  const layoutCache = useRef<{ width: number; stage: number; ticks: Tick[] } | null>(null);

  const ref = useCanvas(
    (ctx, width) => {
      const x0 = MARGIN;
      const x1 = width - MARGIN - 6;
      let cached = layoutCache.current;
      if (!cached || cached.width !== width || cached.stage !== stage) {
        cached = { width, stage, ticks: layout(pic, x0, x1).ticks };
        layoutCache.current = cached;
      }
      const ticks = cached.ticks;
      ticksRef.current = ticks;

      label(ctx, `every ordinal below ${ordinalText(bound)}`, x1 + 6, H - 10, INK.muted, 'right');
      drawRuler(ctx, { ticks, brackets: [] }, x0, x1 + 6, {
        y: BASE_Y,
        height: 78,
        colour: (t) => (isLimit(t.pos) || isZero(t.pos) ? INK.ordinal : 'rgba(45, 212, 191, 0.55)'),
        labels: true,
        labelColour: (t) => (isLimit(t.pos) || isZero(t.pos) ? INK.ordinal : INK.dim),
      });
      // The bound itself is not on the ruler: an open circle at the end.
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x1 + 6, BASE_Y, 4, 0, 2 * Math.PI);
      ctx.stroke();

      const sel = ticks.find((t) => equals(t.pos, selected));
      if (sel) {
        const h = tickHeight(sel, 78);
        ctx.strokeStyle = INK.result;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sel.x + 0.5, BASE_Y);
        ctx.lineTo(sel.x + 0.5, BASE_Y - h);
        ctx.stroke();
        ctx.fillStyle = INK.result;
        ctx.beginPath();
        ctx.moveTo(sel.x + 0.5, BASE_Y - h - 4);
        ctx.lineTo(sel.x - 5.5, BASE_Y - h - 13);
        ctx.lineTo(sel.x + 6.5, BASE_Y - h - 13);
        ctx.closePath();
        ctx.fill();
        label(ctx, ordinalText(selected, 3), sel.x, BASE_Y - h - 24, INK.result, 'center', '13px ui-sans-serif, system-ui, sans-serif');
        // Everything before the selection is the ordinal itself, as a set.
        ctx.fillStyle = INK.resultSoft;
        ctx.fillRect(x0, BASE_Y + 34, Math.max(0, sel.x - x0), 5);
        label(ctx, `the ordinals before ${ordinalText(selected, 2)}`, x0, BASE_Y + 52, INK.result, 'left');
      }
    },
    [stage, selected, pic],
  );

  const choose = (t: Tick | null) => {
    if (t) setSelected(t.pos);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x] = pointerPos(e);
    choose(nearestTick(ticksRef.current, x));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const ticks = ticksRef.current;
    const i = ticks.findIndex((t) => equals(t.pos, selected));
    let next = -1;
    if (e.key === 'ArrowRight') next = Math.min(ticks.length - 1, i + 1);
    else if (e.key === 'ArrowLeft') next = Math.max(0, i - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = ticks.length - 1;
    else return;
    e.preventDefault();
    if (ticks[next]) setSelected(ticks[next].pos);
  };

  const changeStage = (s: number) => {
    setStage(s);
    // Keep the selection if it is still on the ruler, otherwise go back to ω (or 0).
    if (compare(selected, STAGES[s].bound) >= 0) setSelected(compare(OMEGA, STAGES[s].bound) < 0 ? OMEGA : ZERO_ORD);
  };

  const pred = predecessor(selected);
  const kind = isZero(selected) ? 'zero' : pred ? 'successor' : 'limit';
  const text = ordinalText(selected);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onKeyDown={onKeyDown}
          className="block w-full cursor-pointer"
          style={{ height: H }}
          role="img"
          aria-label={`The ordinals below ${ordinalText(bound)} as marks on a ruler. Selected: ${text}, a ${kind}. Tap a mark or use the arrow keys to move.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Zoom out: show every ordinal below"
          value={stage}
          min={0}
          max={STAGES.length - 1}
          displayValue={<MathText>{ordinalText(bound)}</MathText>}
          onValueChange={changeStage}
          aria-label="Zoom out: the bound of the ruler"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={<MathText>{ordinalText(selected, 3)}</MathText>} label="the selected position" />
          <DemoStat value={kind === 'zero' ? 'the start' : kind} label="successor or limit" />
          <DemoStat value={pred ? <MathText>{ordinalText(pred, 3)}</MathText> : '—'} label="just before it" />
          <DemoStat value={<MathText>{ordinalText(successor(selected), 3)}</MathText>} label="just after it" />
        </div>
        <DemoCallout>
          {kind === 'zero'
            ? '0 is the first position: there is nothing before it, so 0 is the empty set.'
            : kind === 'successor'
              ? `${text} is a successor: it comes straight after ${ordinalText(pred!)}, the mark just before it.`
              : `${text} is a limit: nothing comes just before it. Whatever mark below it you pick, there is another one between; ${text} is the first position after all of them.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.ordinal}>0 and the limits (ω, ω·2, …), drawn taller</Key>
          <Key colour="rgba(45, 212, 191, 0.55)">successors</Key>
          <Key colour={INK.result}>the selected position, and the ordinals before it</Key>
        </Legend>
        <DemoNote>
          Each mark is a position, and its label is the number of marks before it, so an ordinal is the set of the ordinals before it. Runs of ω marks are drawn
          shrinking so that they fit; marks too close to see are merged, but every ordinal below the bound has its place. Tap a mark, or focus the ruler and use
          the arrow keys.
        </DemoNote>
      </DemoControls>
    </>
  );
}

