'use client';

import React, { useMemo, useRef, useState } from 'react';
import { polygonRegion, shoelace, tile, type Point } from '@/lib/measure-theory/regions';
import { Board, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, SqueezeBar, ToggleButton, count, fmt, fmtUp, useSimLoop, useStill } from '../shared/kit';
import { REGIONS, paintSet, type ShapeId } from '../shared/shapes';

const KINDS = Object.keys(REGIONS) as ShapeId[];

export function OuterMeasureDemo() {
  const still = useStill();
  const [kind, setKind] = useState<ShapeId | 'drawn'>('snowflake');
  const [stroke, setStroke] = useState<Point[]>([]);
  const [level, setLevel] = useState(5);
  const [running, setRunning] = useState(false);
  const [covers, setCovers] = useState(true);
  const clock = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const drawn = kind === 'drawn';
  const closed = stroke.length > 7;
  const region = useMemo(() => (drawn ? (closed ? polygonRegion(stroke) : null) : REGIONS[kind].region), [drawn, closed, stroke, kind]);
  const t = useMemo(() => (region ? tile(region, level) : null), [region, level]);
  const top = t && (t.full || t.level < level) ? t.level : 9;
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.75) return;
    clock.current = 0;
    if (level >= top) setRunning(false);
    else setLevel((v) => v + 1);
  }, running, box);

  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    ctx.strokeStyle = INK.axis;
    ctx.strokeRect(x(0), y(1), x(1) - x(0), y(0) - y(1));
    if (drawn) {
      if (stroke.length > 1) {
        paintSet(pen, 'drawn', stroke);
        ctx.strokeStyle = INK.set;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else paintSet(pen, kind, REGIONS[kind].outline, INK.setSoft.replace('0.28', covers ? '0.4' : '0.95'));
    if (!t || !covers) return;
    const unit = x(1) - x(0);
    const e = 2 ** -t.level;
    ctx.fillStyle = INK.outerSoft;
    ctx.strokeStyle = INK.outer;
    ctx.lineWidth = e * unit > 5 ? 1 : 0.4;
    for (let i = 0; i < t.edge.length; i += 2) {
      const [a, b] = [x(t.edge[i]), y(t.edge[i + 1] + e)];
      ctx.fillRect(a, b, e * unit, e * unit);
      if (e * unit > 2.5) ctx.strokeRect(a, b, e * unit, e * unit);
    }
    ctx.strokeStyle = INK.background;
    ctx.fillStyle = INK.inner;
    ctx.lineWidth = 1;
    for (let i = 0; i < t.inside.length; i += 3) {
      const s = t.inside[i + 2];
      ctx.fillRect(x(t.inside[i]), y(t.inside[i + 1] + s), s * unit, s * unit);
      if (s * unit > 4) ctx.strokeRect(x(t.inside[i]), y(t.inside[i + 1] + s), s * unit, s * unit);
    }
  };
  const gap = t ? t.upper - t.lower : 1;
  const pick = (k: ShapeId | 'drawn') => {
    setKind(k);
    setRunning(false);
    setLevel(k === 'fractions' ? 3 : 5);
    if (k === 'drawn') setStroke([]);
  };
  const exact = drawn ? undefined : REGIONS[kind].region.area;
  return (
    <DemoFrame>
      <div ref={box}>
        <Board
          view={[-0.02, 1.02, -0.02, 1.02]}
          height={480}
          even
          draw={draw}
          label="A region trapped between boxes inside it and boxes that cover it"
          onPaint={drawn ? (x, y, first) => {
            const p: Point = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))];
            setStroke((old) => (first && old.length > 7 ? [p] : old.length && Math.hypot(p[0] - old[old.length - 1][0], p[1] - old[old.length - 1][1]) < 0.012 ? old : old.length < 260 ? [...old, p] : old));
          } : undefined}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="What to measure" value={kind} onValueChange={pick} options={[...KINDS.map((k) => ({ value: k, label: REGIONS[k].name })), { value: 'drawn' as const, label: 'Draw your own' }]} />
        {t && <SqueezeBar lower={t.lower} upper={t.upper} exact={exact} label="area" />}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!running} onClick={() => (still ? setLevel(Math.min(top, level + 1)) : (setLevel(level >= top ? 1 : level), setRunning(!running)))}>{running ? 'Pause' : 'Keep cutting'}</ActionButton>
          <ToggleButton pressed={covers} onPressedChange={setCovers} aria-label="Show the boxes">Show the boxes</ToggleButton>
          {drawn && <ActionButton onClick={() => setStroke([])}>Clear the drawing</ActionButton>}
        </div>
        <LabeledSlider label="Smallest box" displayValue={`1/${count(2 ** level)}`} value={Math.min(level, 9)} min={0} max={9} onValueChange={(v) => (setRunning(false), setLevel(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={t ? count(t.inside.length / 3) : '0'} label="boxes certainly inside" />
          <DemoStat value={t ? count(t.edge.length / 2) : '0'} label="boxes undecided" />
          <DemoStat value={fmtUp(gap, 5)} label="gap between the bounds" />
        </div>
        <DemoCallout>
          {drawn && !closed
            ? 'Draw a closed outline in the square with a finger or the mouse. The ends are joined for you.'
            : kind === 'fractions'
              ? `Every box holds points with two fractional coordinates and points without, so no box is ever decided: the bounds stay at 0 and 1. Finitely many boxes cannot measure this set. An endless list of smaller and smaller boxes can, and its area is 0.${t && t.level < level ? ` Counting stops at boxes of 1/${2 ** t.level}: finer ones would be too many to draw.` : ''}`
              : kind === 'fat'
                ? 'No box, however small, fits inside this dust, so the lower bound never leaves 0. Yet the upper bound stops at 0.64, which is its area. Boxes from inside are not enough: Lebesgue measured what is left when the outside is covered.'
                : kind === 'dust'
                  ? 'The cover shrinks by a factor of 4/9 with each round of the dust. Uncountably many points, and area 0.'
                  : `The area is trapped to within ${fmtUp(gap, 4)}. ${gap > 0.05 ? 'Cut the undecided boxes in four and ask again.' : 'Only the boxes on the border are undecided, and their total shrinks towards 0. When the two bounds meet, the set has an area.'}${drawn && stroke.length ? ` The formula for polygons gives ${fmt(Math.abs(shoelace(stroke)), 4)}, which counts any part that winds the other way as negative.` : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
