'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { cellOf, centerOf, findClashes, PATCH, tileAt, tiling, witness, type Shape, type Vec } from '@/lib/coloring-plane/tiles';
import { Cells } from '@/components/Codes/shared/Kit';
import { Board, PaintPicker, Plane, plural, Stick } from '../shared/Kit';
import { PAINTS, paintName } from '../shared/palette';
import { drawTiles, sevenPatch } from '../shared/pictures';

const cells = (f: (i: number, j: number) => number) => Array.from({ length: PATCH * PATCH }, (_, c) => f(c % PATCH, Math.floor(c / PATCH)));
const PRESETS: { name: string; shape: Shape; size: number; patch: () => number[] }[] = [
  { name: 'A first try', shape: 'squares', size: 80, patch: () => cells((i, j) => (i + 3 * j) % 7) },
  { name: 'Bricks, nearly', shape: 'bricks', size: 95, patch: () => cells((i, j) => (i + 3 * j) % 7) },
  { name: 'Isbell’s hexagons', shape: 'hexagons', size: 90, patch: () => [...sevenPatch()] },
  { name: 'Blank', shape: 'hexagons', size: 90, patch: () => cells(() => -1) },
];

/** Paint a patch of tiles that repeats forever, and let the page look for two matching points one unit apart. */
export function PaintYourOwn() {
  const [shape, setShape] = useState<Shape>('squares');
  const [size, setSize] = useState(80);
  const [patch, setPatch] = useState<number[]>(PRESETS[0].patch);
  const [paint, setPaint] = useState(0);
  const [which, setWhich] = useState(0);
  const [keys, setKeys] = useState(false);
  const t = useMemo(() => tiling(shape, size / 100), [shape, size]);
  const clashes = useMemo(() => findClashes(t, patch), [t, patch]);
  const inside = clashes.filter((c) => c.kind === 'inside');
  const edge = clashes.length - inside.length;
  const shown = inside.length ? inside[which % inside.length] : null;
  const used = new Set(patch.filter((c) => c >= 0)).size;
  const painted = patch.filter((c) => c >= 0).length;
  const put = (cell: number) => {
    setPatch((p) => (p[cell] === paint ? p : p.map((c, i) => (i === cell ? paint : c))));
    setWhich(0);
  };

  const middle: [number, number] = [3, 3];
  const [cx, cy] = centerOf(t, ...middle);
  let stick: [Vec, Vec] | null = null;
  if (shown) {
    // Show the clash with its first tile as near the middle of the picture as the repeating pattern allows.
    let from = shown.from;
    let least = Infinity;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const c: [number, number] = [shown.from[0] + a * PATCH, shown.from[1] + b * PATCH];
        const [x, y] = centerOf(t, ...c);
        if (Math.hypot(x - cx, y - cy) < least) [least, from] = [Math.hypot(x - cx, y - cy), c];
      }
    const [ox, oy] = centerOf(t, ...from);
    const [p, q] = witness(t.polygon, [centerOf(t, ...shown.to)[0] - centerOf(t, ...shown.from)[0], centerOf(t, ...shown.to)[1] - centerOf(t, ...shown.from)[1]]);
    stick = [[p[0] + ox, p[1] + oy], [q[0] + ox, q[1] + oy]];
  }
  const span: [number, number] = [6.4 * t.diameter + 1, 5 * t.diameter + 1];
  return (
    <DemoFrame>
      <Board>
        <Plane height={360} span={span} center={[cx, cy]} label={`Tiles in ${plural(used, 'color')}, ${inside.length ? 'with a unit stick joining two points of one color' : 'with no matching pair one unit apart found inside the tiles'}`} onPoint={(x, y) => put(cellOf(...tileAt(t, x, y)))} paint={(ctx, v) => {
          drawTiles(ctx, v, t, (i, j) => patch[cellOf(i, j)]);
          // The patch that repeats.
          ctx.strokeStyle = 'rgba(248,250,252,0.8)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          for (const [i, j] of [[-0.5, -0.5], [6.5, -0.5], [6.5, 6.5], [-0.5, 6.5], [-0.5, -0.5]]) {
            const [x, y] = centerOf(t, i, j);
            ctx.lineTo(v.x(x), v.y(y));
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }}>
          {(v) => stick && <Stick v={v} a={stick[0]} b={stick[1]} clash />}
        </Plane>
        <PaintPicker count={7} value={paint} onChange={setPaint} />
        {keys && <Cells label="The patch, one button for each tile" columns={PATCH} size={36} onPick={put} cells={Array.from({ length: PATCH * PATCH }, (_, k) => {
          const cell = (PATCH - 1 - Math.floor(k / PATCH)) * PATCH + (k % PATCH);
          const c = patch[cell];
          return { text: c < 0 ? '·' : c + 1, fill: c < 0 ? undefined : PAINTS[c], label: `Row ${Math.floor(k / PATCH) + 1}, tile ${(k % PATCH) + 1}, ${c < 0 ? 'blank' : `color ${paintName(c)}`}` };
        })} />}
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => <ActionButton key={p.name} onClick={() => { setShape(p.shape); setSize(p.size); setPatch(p.patch()); setWhich(0); }}>{p.name}</ActionButton>)}
          <ToggleButton pressed={keys} onPressedChange={setKeys}>Paint with buttons</ToggleButton>
        </div>
        <OptionGroup aria-label="Tile shape" value={shape} onValueChange={(s) => { setShape(s); setWhich(0); }} options={[{ value: 'hexagons', label: 'Hexagons' }, { value: 'squares', label: 'Squares' }, { value: 'bricks', label: 'Bricks' }]} />
        <LabeledSlider label="Tile size, corner to corner" value={size} min={50} max={130} displayValue={(size / 100).toFixed(2)} onValueChange={(s) => { setSize(s); setWhich(0); }} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${painted} / ${PATCH * PATCH}`} label="tiles of the patch painted" />
          <DemoStat value={used} label="colors used" />
          <DemoStat value={inside.length} label="pairs of tiles that clash" alarming={inside.length > 0} />
        </div>
        {inside.length > 1 && <ActionButton onClick={() => setWhich((which + 1) % inside.length)}>Show another clash</ActionButton>}
        <DemoCallout tone={inside.length ? 'rose' : undefined}>
          {painted === 0
            ? <>A blank plane. Pick a paint and press the tiles, or drag across them.</>
            : shown
              ? shown.from[0] === shown.to[0] && shown.from[1] === shown.to[1]
                ? <>These tiles are more than one unit across, so a single tile of color {paintName(patch[shown.cell])} already holds two points one apart. Shrink them.</>
                : <>The stick is exactly one unit long and both ends are on color {paintName(patch[shown.cell])}. Repaint one of the two tiles, or change the size.</>
              : painted < PATCH * PATCH
                ? <>No clash so far, with {plural(PATCH * PATCH - painted, 'tile')} of the patch still blank. The blanks are where it gets hard.</>
                : <>Every tile is painted and no two points of one color inside the tiles are one apart. {edge ? 'Some border points are exactly one apart, so the borders need one rule for all of them. Pick a direction that runs along no border, and give each border point to the tile just beyond it that way.' : 'The borders are safe as well, whichever tile they go to.'} The patch repeats, so this colors the whole plane with {plural(used, 'color')}.</>}
        </DemoCallout>
        <DemoNote>The dashed frame is the patch of {PATCH} by {PATCH} tiles that repeats in every direction. Clashes are decided from the nearest and farthest points of each pair of tiles, with a tolerance of one part in a billion.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
