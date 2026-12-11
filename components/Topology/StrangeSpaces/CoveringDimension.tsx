'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK, colourOf } from '@/components/Topology/shared/palette';
import {
  type Brick,
  brickWall,
  componentsWithout,
  coversSquare,
  intervalCover,
  intervalMaxOverlap,
  maxOverlap,
  meetsOppositeSides,
  overlapPoints,
  randomWall,
} from '@/lib/topology/covering-dimension';
import { svgPoint } from '@/components/Topology/WindingNumbers/svgPointer';

/**
 * Dimension seen by topology. Cover a square with small closed bricks and some point always lies
 * in three of them; a segment can be covered with overlaps of only two. And removing one point cuts
 * a segment in two but leaves a square whole: two ways to see that a line and a plane differ.
 */

type Mode = 'square' | 'segment' | 'cut';
const SIZE = 360;
const PAD = 10;
const sq = (v: number) => PAD + v * (SIZE - 2 * PAD);
const sqy = (v: number) => SIZE - PAD - v * (SIZE - 2 * PAD);

function SquareCover() {
  const [rows, setRows] = useState(5);
  const [perRow, setPerRow] = useState(4);
  const [offsets, setOffsets] = useState<number[]>(() => Array.from({ length: 10 }, () => 0));
  const [random, setRandom] = useState<number | null>(null);
  const seed = useRef(3);

  const bricks: Brick[] = useMemo(() => (random !== null ? randomWall(random, rows, perRow) : brickWall(rows, perRow, offsets)), [random, rows, perRow, offsets]);
  const { depth } = useMemo(() => maxOverlap(bricks), [bricks]);
  const hot = useMemo(() => overlapPoints(bricks, depth).slice(0, 200), [bricks, depth]);
  const covers = coversSquare(bricks);
  const across = meetsOppositeSides(bricks);

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (random !== null) return;
    const [, py] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(py)) return;
    const y = (SIZE - PAD - py) / (SIZE - 2 * PAD);
    const r = Math.floor(y * rows);
    if (r < 0 || r >= rows) return;
    setOffsets((o) => o.map((v, i) => (i === r ? (v + 0.25) % 1 : v)));
  };

  let message: string;
  if (across) message = 'Some brick reaches right across the square, so Lebesgue’s theorem does not apply. Use more rows and bricks.';
  else if (depth >= 4)
    message = `Here ${depth} bricks meet at the yellow corners. Click a row to slide it along by a quarter brick and break up the crossings.`;
  else
    message = `However you stagger the rows, some point lies in ${depth} bricks, like the yellow ones. Lebesgue’s covering theorem says 3 is unavoidable: any cover of the square by small closed pieces has a point in at least three. That is what “the square is two-dimensional” means here.`;

  return (
    <>
      <div className="p-4">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" className="mx-auto block max-w-[460px] rounded" style={{ background: INK.background }} role="img" aria-label="A square covered by coloured bricks; points where the most bricks meet are yellow" onPointerDown={onDown}>
          {bricks.map((b, k) => (
            <rect key={k} x={sq(b.x0)} y={sqy(b.y1)} width={sq(b.x1) - sq(b.x0)} height={sqy(b.y0) - sqy(b.y1)} fill={colourOf(k % 6)} fillOpacity={0.3} stroke={colourOf(k % 6)} strokeWidth={1.2} />
          ))}
          {hot.map(([x, y], k) => (
            <circle key={k} cx={sq(x)} cy={sqy(y)} r={5} fill={INK.highlight} stroke={INK.background} strokeWidth={1.5} />
          ))}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={depth} label="most bricks at one point" alarming={depth >= 4} />
          <DemoStat value={bricks.length} label="bricks" />
          <DemoStat value={covers ? 'yes' : 'no'} label="covers the square" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="rows" value={rows} min={2} max={10} onValueChange={setRows} />
          <LabeledSlider label="bricks per row" value={perRow} min={2} max={10} onValueChange={setPerRow} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setRandom(null);
              setOffsets(offsets.map(() => 0));
            }}
          >
            Plain grid
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRandom(null);
              setOffsets(offsets.map((_, i) => (i % 2 ? 0.5 : 0)));
            }}
          >
            Brick wall
          </ActionButton>
          <ActionButton onClick={() => setRandom(seed.current++)}>Random bricks</ActionButton>
        </div>
      </DemoControls>
    </>
  );
}

function SegmentCover() {
  const [count, setCount] = useState(6);
  const [overlap, setOverlap] = useState(0.04);
  const [seed, setSeed] = useState(1);
  const intervals = useMemo(() => intervalCover(seed, count, overlap), [seed, count, overlap]);
  const depth = intervalMaxOverlap(intervals);
  const W = 600;
  const x = (v: number) => 14 + v * (W - 28);
  return (
    <>
      <div className="p-4">
        <svg viewBox={`0 0 ${W} 120`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="A segment covered by overlapping closed intervals drawn in alternating rows">
          <line x1={x(0)} x2={x(1)} y1={96} y2={96} stroke={INK.space} strokeWidth={3} />
          {intervals.map(([a, b], k) => (
            <rect key={k} x={x(a)} y={k % 2 ? 46 : 22} width={x(b) - x(a)} height={16} rx={4} fill={colourOf(k % 6)} fillOpacity={0.45} stroke={colourOf(k % 6)} />
          ))}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={depth} label="most intervals at one point" />
          <DemoStat value={count} label="intervals" />
        </div>
        <DemoCallout>{`Closed intervals can cover a segment with no point in more than ${depth}: neighbours overlap, nothing else does. So the segment has covering dimension 1, one less than the number of pieces that must meet.`}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="intervals" value={count} min={2} max={16} onValueChange={setCount} />
          <LabeledSlider label="overlap" value={overlap} min={0.005} max={0.1} step={0.005} displayValue={overlap.toFixed(3)} onValueChange={setOverlap} />
        </div>
        <ActionButton onClick={() => setSeed((v) => v + 1)}>New lengths</ActionButton>
      </DemoControls>
    </>
  );
}

const PIX = 41;
const disc = (i: number, j: number) => (i - 20) ** 2 + (j - 20) ** 2 <= 400;

function CutPoint() {
  const [segPoint, setSegPoint] = useState(13);
  const [discPoint, setDiscPoint] = useState<[number, number]>([20, 20]);
  const segPieces = useMemo(() => componentsWithout(PIX, 1, () => true, [segPoint, 0]), [segPoint]);
  const discPieces = useMemo(() => componentsWithout(PIX, PIX, disc, discPoint), [discPoint]);
  const cell = 160 / PIX;
  return (
    <>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <svg
          viewBox="0 0 180 180"
          width="100%"
          className="mx-auto block max-w-[260px] rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="A segment with one point removed, its two pieces in different colours"
          onPointerDown={(e) => {
            const [px] = svgPoint(e, 180, 180);
            if (Number.isFinite(px)) setSegPoint(Math.max(0, Math.min(PIX - 1, Math.floor((px - 10) / cell))));
          }}
        >
          {Array.from({ length: PIX }, (_, i) =>
            i === segPoint ? null : <rect key={i} x={10 + i * cell} y={84} width={cell} height={12} fill={i < segPoint ? colourOf(1) : colourOf(2)} />
          )}
          <circle cx={10 + (segPoint + 0.5) * cell} cy={90} r={5} fill="none" stroke={INK.highlight} strokeWidth={2} />
        </svg>
        <svg
          viewBox="0 0 180 180"
          width="100%"
          className="mx-auto block max-w-[260px] rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="A disc with one point removed, still in one piece"
          onPointerDown={(e) => {
            const [px, py] = svgPoint(e, 180, 180);
            if (!Number.isFinite(px)) return;
            const i = Math.floor((px - 10) / cell);
            const j = Math.floor((py - 10) / cell);
            if (disc(i, j)) setDiscPoint([i, j]);
          }}
        >
          {Array.from({ length: PIX * PIX }, (_, k) => {
            const i = Math.floor(k / PIX);
            const j = k % PIX;
            if (!disc(i, j) || (i === discPoint[0] && j === discPoint[1])) return null;
            return <rect key={k} x={10 + i * cell} y={10 + j * cell} width={cell + 0.3} height={cell + 0.3} fill={colourOf(1)} />;
          })}
          <circle cx={10 + (discPoint[0] + 0.5) * cell} cy={10 + (discPoint[1] + 0.5) * cell} r={5} fill="none" stroke={INK.highlight} strokeWidth={2} />
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={segPieces} label="pieces of the segment left" />
          <DemoStat value={discPieces} label="pieces of the disc left" />
        </div>
        <DemoCallout>
          {`Removing a point from the segment leaves ${segPieces} piece${segPieces === 1 ? '' : 's'}; removing one from the disc leaves ${discPieces}. A homeomorphism would carry the punctured segment onto a punctured disc and keep the number of pieces, so a segment and a disc are not homeomorphic, and neither are ℝ and ℝ².${segPieces === 1 ? ' (An end of the segment is the exception: removing it leaves one piece.)' : ''}`}
        </DemoCallout>
        <DemoNote>Click either shape to remove a different point. Pieces are counted by flood fill on the pixels that remain.</DemoNote>
      </DemoControls>
    </>
  );
}

export function CoveringDimension() {
  const [mode, setMode] = useState<Mode>('square');
  return (
    <DemoFrame>
      <div className="px-4 pt-4">
        <OptionGroup
          aria-label="Test"
          options={[
            { value: 'square', label: 'Cover a square' },
            { value: 'segment', label: 'Cover a segment' },
            { value: 'cut', label: 'Remove a point' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
      </div>
      {mode === 'square' ? <SquareCover /> : mode === 'segment' ? <SegmentCover /> : <CutPoint />}
      {mode === 'square' && (
        <div className="px-4 pb-4">
          <DemoNote>Click a row to slide it along by a quarter of a brick. Bricks are closed rectangles, edges included; the deepest overlap is found exactly from the corners.</DemoNote>
        </div>
      )}
    </DemoFrame>
  );
}
