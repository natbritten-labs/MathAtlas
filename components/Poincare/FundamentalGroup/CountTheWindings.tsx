'use client';

/**
 * Demo 1, "Count the windings": draw loops from a base point in a plane with one puncture. The winding
 * number updates as you draw, each loop takes the colour of its class, "deform" slides every loop to
 * the standard loop of its class (k turns round the puncture, or the base point itself), and "do 1
 * then 2" composes two loops, whose winding numbers add: π₁ of the punctured plane is ℤ.
 */
import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { makeBoard, type View } from '@/components/Geometry/shared/board';
import { composeLoops, polarHomotopy, windingNumber, type Point } from '@/lib/poincare/winding';
import { INK, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { CLEARANCE, classColour, drawBase, drawLoop, drawPuncture, useFreehand, useStage } from './loopKit';

const VIEW: View = { xMin: -2.7, xMax: 2.7, yMin: -2.45, yMax: 2.45 };
const CENTRE: Point = { x: 0, y: 0 };
const BASE: Point = { x: 1.45, y: -1.45 };
const R0 = Math.hypot(BASE.x, BASE.y);
const A0 = Math.atan2(BASE.y, BASE.x);

type Preset = 'once' | 'twice' | 'back' | 'nothing' | 'roundAndBack';

/** A wobbly loop of the given class, starting and ending at the base point. */
function presetLoop(kind: Preset, slot: 0 | 1): Point[] {
  const n = 160;
  const wobble = slot === 0 ? 0.18 : 0.1;
  const turns = (k: number, shrink: number, lobes: number): Point[] => {
    const count = Math.max(1, Math.abs(k)) * n;
    return Array.from({ length: count + 1 }, (_, i) => {
      const t = i / count;
      const r = R0 * (1 - shrink * Math.sin(Math.PI * t) + wobble * Math.sin(lobes * Math.PI * t) * Math.sin(Math.PI * t));
      const a = A0 + 2 * Math.PI * k * t;
      return { x: CENTRE.x + r * Math.cos(a), y: CENTRE.y + r * Math.sin(a) };
    });
  };
  switch (kind) {
    case 'once':
      return turns(1, slot === 0 ? 0.25 : 0.4, 6);
    case 'twice':
      return turns(2, slot === 0 ? 0.35 : 0.5, 9);
    case 'back':
      return turns(-1, slot === 0 ? 0.3 : 0.45, 5);
    case 'nothing': {
      // A loop off to one side that does not go round the puncture.
      const c = { x: BASE.x - 0.15, y: BASE.y + 0.9 };
      const r = Math.hypot(BASE.x - c.x, BASE.y - c.y);
      const a = Math.atan2(BASE.y - c.y, BASE.x - c.x);
      return Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        const rr = r * (1 + 0.2 * Math.sin(3 * Math.PI * t) * Math.sin(Math.PI * t));
        return { x: c.x + rr * Math.cos(a + 2 * Math.PI * t), y: c.y + rr * Math.sin(a + 2 * Math.PI * t) };
      });
    }
    case 'roundAndBack': {
      // Once round anticlockwise at one radius, then back round clockwise further in.
      const out = turns(1, 0.15, 4);
      const back = turns(-1, 0.45, 4);
      return composeLoops(out, back);
    }
  }
}

const PRESETS: { value: Preset; label: string }[] = [
  { value: 'once', label: 'Once round' },
  { value: 'twice', label: 'Twice round' },
  { value: 'back', label: 'Backwards' },
  { value: 'nothing', label: 'Round nothing' },
  { value: 'roundAndBack', label: 'Round and back' },
];

interface Analysed {
  loop: Point[];
  winding: number | null;
  error: string | null;
  at: ((s: number) => Point[]) | null;
}

function analyse(loop: Point[] | null): Analysed | null {
  if (!loop) return null;
  const w = windingNumber(loop, CENTRE, CLEARANCE);
  if ('error' in w) return { loop, winding: null, error: w.error, at: null };
  const h = polarHomotopy(loop, CENTRE, CLEARANCE);
  return { loop, winding: w.winding, error: null, at: 'error' in h ? null : (s) => h.at(s) };
}

/** A whole number with a true minus sign. */
const num = (k: number | null) => (k === null ? '—' : k < 0 ? `−${-k}` : String(k));
const show = (a: Analysed | null) => (a === null ? 'none' : num(a.winding));

export function CountTheWindings() {
  const [loops, setLoops] = useState<[Point[] | null, Point[] | null]>(() => [presetLoop('twice', 0), presetLoop('back', 1)]);
  const [slot, setSlot] = useState<0 | 1>(0);
  const [combined, setCombined] = useState(false);
  const stage = useStage();

  const first = useMemo(() => analyse(loops[0]), [loops]);
  const second = useMemo(() => analyse(loops[1]), [loops]);
  const both = useMemo(() => (combined && loops[0] && loops[1] ? analyse(composeLoops(loops[0], loops[1])) : null), [combined, loops]);

  const replace = (loop: Point[] | null) => {
    setLoops((old) => (slot === 0 ? [loop, old[1]] : [old[0], loop]));
    setCombined(false);
    stage.set(0);
  };

  const { stroke, bind } = useFreehand(
    VIEW,
    BASE,
    () => {
      setCombined(false);
      stage.set(0);
    },
    (loop) => replace(loop),
  );

  const live = useMemo(() => (stroke ? windingNumber([...stroke, BASE], CENTRE, CLEARANCE) : null), [stroke]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      b.grid(0.5);
      const s = stage.s;
      const pose = (a: Analysed) => (a.at && s > 0 ? a.at(s) : a.loop);
      if (both) {
        for (const a of [first, second]) if (a) drawLoop(b, a.loop, classColour(a.winding), { width: 2, alpha: 0.25, arrows: 0 });
        drawLoop(b, pose(both), classColour(both.winding), { width: 3.5, arrows: 6 });
      } else {
        const order = slot === 0 ? [second, first] : [first, second];
        for (const a of order) {
          if (!a || (stroke && a === (slot === 0 ? first : second))) continue;
          const active = a === (slot === 0 ? first : second);
          drawLoop(b, pose(a), classColour(a.winding), { width: active ? 3.5 : 2.5, dash: a === second ? [8, 6] : undefined, arrows: 4, alpha: active ? 1 : 0.7 });
        }
      }
      if (stroke) {
        const k = live && 'winding' in live ? live.winding : null;
        drawLoop(b, stroke, classColour(k), { width: 3.5, arrows: 0 });
        b.segment(stroke[stroke.length - 1], BASE, { colour: INK.dim, width: 1.5, dash: [4, 5] });
      }
      if (s >= 1 && !stroke) {
        const shown = both ? [both] : [first, second];
        if (shown.some((a) => a && a.winding === 0)) b.text(BASE, 'shrunk to the base point', { colour: INK.good, dx: -8, dy: -16, align: 'right' });
      }
      drawPuncture(b, CENTRE, 'puncture');
      drawBase(b, BASE);
    },
    [loops, stroke, live, stage.s, combined, slot, both, first, second],
  );

  const activeA = slot === 0 ? first : second;
  const liveText = live ? ('error' in live ? '—' : num(live.winding)) : null;
  const canCombine = !!first && !!second && first.winding !== null && second.winding !== null;
  const anyDeformable = (both ? [both] : [first, second]).some((a) => a?.at);

  return (
    <DemoFrame embedId="count-the-windings">
      <canvas ref={ref} {...bind} className="h-[360px] w-full touch-none" aria-label="A plane with one puncture. Press and drag to draw a loop from the base point." />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Which loop to draw"
            options={[
              { value: 0, label: 'Draw loop 1' },
              { value: 1, label: 'Draw loop 2 (dashed)' },
            ]}
            value={slot}
            onValueChange={(v) => {
              setSlot(v);
              setCombined(false);
              stage.set(0);
            }}
          />
          <ActionButton onClick={() => replace(null)} disabled={!loops[slot]}>
            Clear loop {slot + 1}
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Ready-made loop {slot + 1}:</span>
          {PRESETS.map((p) => (
            <ActionButton key={p.value} onClick={() => replace(presetLoop(p.value, slot))}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat label="loop 1 winds round the puncture" value={stroke && slot === 0 ? liveText : show(first)} />
          <DemoStat label="loop 2 winds round the puncture" value={stroke && slot === 1 ? liveText : show(second)} />
          <DemoStat label="1 then 2 winds" value={both ? show(both) : '—'} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton
            pressed={combined}
            onPressedChange={(on) => {
              setCombined(on && canCombine);
              stage.set(0);
            }}
            disabled={!canCombine}
          >
            Do loop 1 then loop 2
          </ToggleButton>
          <ActionButton primary onClick={stage.play} disabled={!anyDeformable || stage.running}>
            Deform to the standard loop
          </ActionButton>
          <ActionButton onClick={() => stage.set(0)} disabled={stage.s === 0}>
            Back to the drawn loop
          </ActionButton>
        </div>
        <LabeledSlider label="Deformation" value={stage.s} min={0} max={1} step={0.01} displayValue={`${Math.round(stage.s * 100)}%`} onValueChange={stage.set} disabled={!anyDeformable} />
        {activeA?.error && !stroke ? (
          <DemoCallout tone="rose">Loop {slot + 1} {activeA.error}, where the winding number is not defined. Draw it again.</DemoCallout>
        ) : both && first && second ? (
          <DemoCallout>
            Doing loop 1 and then loop 2 gives a loop with winding number {num(first.winding)} + ({num(second.winding)}) = {num(both.winding)}. Joining loops adds winding numbers, so these
            loops form the group ℤ.
          </DemoCallout>
        ) : (
          <DemoCallout>
            {first && second && first.winding !== null && first.winding === second.winding
              ? `Both loops have winding number ${num(first.winding)}, so they share a colour: deform them and they become the same standard loop.`
              : 'Loops with the same winding number deform into each other; loops with different numbers never can, because the loop would have to cross the puncture.'}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.good}>0: shrinks to the base point</Key>
          <Key colour={classColour(1)}>1</Key>
          <Key colour={classColour(-1)}>−1</Key>
          <Key colour={classColour(2)}>2</Key>
          <Key colour={classColour(-2)}>−2</Key>
          <Key colour={classColour(3)}>3</Key>
          <Key colour={classColour(-3)}>−3</Key>
        </Legend>
        <DemoNote>
          Press anywhere on the picture and drag: the loop starts at the base point, and when you let go a straight run (dotted while you draw) brings it home. Each loop
          takes the colour of its winding number, counted anticlockwise as positive. Deforming works in polar coordinates, so no loop ever crosses the puncture on the way.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
