'use client';

import React, { useId, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { CURRY_PIECES, buildPuzzle, fibonacciPuzzle, largerFigure, placedCells, type Figure, type Point, type Puzzle } from '@/lib/proofs/missingSquare';
import { INK, colourOf } from '../shared/palette';

/**
 * Curry's missing-square puzzle drawn exactly, twice. The same four pieces make two outlines
 * that both look like a 13 × 5 triangle, yet one has a hole. A magnifier the reader moves along
 * the diagonal shows that neither outline is a triangle: the "hypotenuse" bends where the two
 * triangles meet, because their slopes 3/8 and 2/5 differ.
 */

type Mode = 'curry' | 'fibonacci';
const MODES = [
  { value: 'curry' as Mode, label: 'Curry’s pieces' },
  { value: 'fibonacci' as Mode, label: 'Fibonacci sizes' },
];

const W = 400;
const PAD = 18;
const FIRST = colourOf(2);
const SECOND = colourOf(3);
const LONG = colourOf(0);
const SHORT = colourOf(1);

type Map2 = (p: Point) => [number, number];

const frac = (f: { num: number; den: number }) => `${f.num}/${f.den}`;
const half = (doubled: number) => (doubled % 2 === 0 ? String(doubled / 2) : `${doubled === 1 ? '' : (doubled - 1) / 2}½`);

function FigureContent({ puzzle, fig, which, map, unit, showLine, showSliver, curry }: { puzzle: Puzzle; fig: Figure; which: 'A' | 'B'; map: Map2; unit: number; showLine: boolean; showSliver: boolean; curry: boolean }) {
  const poly = (pts: readonly Point[]) => pts.map((p) => map(p).join(',')).join(' ');
  const [bx, by, bw, bh] = fig.block;
  const cells: { x: number; y: number; fill: string }[] = [];
  if (curry) {
    const add = (piece: { cells: Point[] }, offset: Point, fill: string) => {
      for (const [x, y] of placedCells(piece, offset)) cells.push({ x: bx + x, y: by + y, fill });
    };
    add(CURRY_PIECES.long, which === 'A' ? CURRY_PIECES.long.offsetA : CURRY_PIECES.long.offsetB, LONG);
    add(CURRY_PIECES.short, which === 'A' ? CURRY_PIECES.short.offsetA : CURRY_PIECES.short.offsetB, SHORT);
  } else {
    for (let x = 0; x < bw; x++) for (let y = 0; y < bh; y++) cells.push({ x: bx + x, y: by + y, fill: INK.muted });
  }
  const occupied = new Set(cells.map((c) => `${c.x},${c.y}`));
  const holes: Point[] = [];
  if (curry) for (let x = 0; x < bw; x++) for (let y = 0; y < bh; y++) if (!occupied.has(`${bx + x},${by + y}`)) holes.push([bx + x, by + y]);
  const stroke = Math.max(0.5, Math.min(1.2, unit / 20));
  return (
    <g>
      {cells.map((c, i) => (
        <polygon key={i} points={poly([[c.x, c.y], [c.x + 1, c.y], [c.x + 1, c.y + 1], [c.x, c.y + 1]])} fill={c.fill} fillOpacity={curry ? 0.75 : 0.35} stroke={INK.background} strokeWidth={stroke} />
      ))}
      {holes.map(([x, y], i) => (
        <polygon key={`h${i}`} points={poly([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]])} fill="none" stroke={INK.fails} strokeWidth={2} />
      ))}
      <polygon points={poly(fig.first)} fill={which === 'A' ? FIRST : SECOND} fillOpacity={0.75} stroke={INK.background} strokeWidth={stroke} />
      <polygon points={poly(fig.second)} fill={which === 'A' ? SECOND : FIRST} fillOpacity={0.75} stroke={INK.background} strokeWidth={stroke} />
      {showSliver && <polygon points={poly([[0, 0], fig.path[1], [puzzle.width, puzzle.height]])} fill={INK.fails} fillOpacity={0.55} stroke={INK.fails} strokeWidth={1} />}
      {showLine && (
        <line x1={map([0, 0])[0]} y1={map([0, 0])[1]} x2={map([puzzle.width, puzzle.height])[0]} y2={map([puzzle.width, puzzle.height])[1]} stroke={INK.highlight} strokeWidth={1.2} strokeDasharray="5 3" />
      )}
    </g>
  );
}

export function MissingSquare() {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const [mode, setMode] = useState<Mode>('curry');
  const [k, setK] = useState(7);
  const [zoom, setZoom] = useState(1);
  const [focus, setFocus] = useState(62);
  const [showLine, setShowLine] = useState(false);
  const [showSliver, setShowSliver] = useState(false);
  const puzzle = mode === 'curry' ? buildPuzzle(8, 3, 5, 2) : fibonacciPuzzle(k);
  const curry = mode === 'curry';
  const unit = Math.min((W - 2 * PAD) / puzzle.width, 140 / puzzle.height);
  const figH = puzzle.height * unit;
  const panelH = figH + 34;
  const fx = (focus / 100) * puzzle.width;
  const fy = (focus / 100) * puzzle.height;
  const lensR = Math.min(52, figH * 0.36);
  const lensX = PAD + lensR + 4;

  const panel = (which: 'A' | 'B', top: number) => {
    const fig = which === 'A' ? puzzle.figureA : puzzle.figureB;
    const oy = top + 22 + figH;
    const map: Map2 = ([x, y]) => [PAD + x * unit, oy - y * unit];
    const lensY = top + 22 + lensR + 2;
    const lensMap: Map2 = ([x, y]) => [lensX + (x - fx) * unit * zoom, lensY - (y - fy) * unit * zoom];
    const [px, py] = map([fx, fy]);
    const pieces = puzzle.doubledTriangle; // doubled area of the true triangle
    return (
      <g key={which}>
        <text x={PAD} y={top + 14} fontSize={11} fill={INK.text}>
          Figure {which}: outline holds {half(fig.doubledOutline)} squares {which === 'A' ? `(the triangle would hold ${half(pieces)})` : ''}
        </text>
        <FigureContent puzzle={puzzle} fig={fig} which={which} map={map} unit={unit} showLine={showLine} showSliver={showSliver} curry={curry} />
        {zoom > 1 && (
          <>
            <circle cx={px} cy={py} r={Math.max(3, lensR / zoom)} fill="none" stroke={INK.highlight} strokeWidth={1} />
            <clipPath id={`${id}-lens-${which}`}>
              <circle cx={lensX} cy={lensY} r={lensR} />
            </clipPath>
            <circle cx={lensX} cy={lensY} r={lensR} fill={INK.panel} />
            <g clipPath={`url(#${id}-lens-${which})`}>
              <FigureContent puzzle={puzzle} fig={fig} which={which} map={lensMap} unit={unit * zoom} showLine showSliver={showSliver} curry={curry} />
            </g>
            <circle cx={lensX} cy={lensY} r={lensR} fill="none" stroke={INK.highlight} strokeWidth={1.5} />
            <text x={lensX} y={lensY + lensR + 10} fontSize={8} fill={INK.dim} textAnchor="middle">
              ×{zoom}
            </text>
          </>
        )}
      </g>
    );
  };

  const nearBend = Math.abs(focus / 100 - puzzle.a / puzzle.width) < 0.06 || Math.abs(focus / 100 - puzzle.c / puzzle.width) < 0.06;
  const diff = puzzle.fillerB - puzzle.fillerA;
  // Which arrangement has the extra room: B in Curry's puzzle, but A for odd Fibonacci indices.
  const bigger = largerFigure(puzzle);
  const smaller = bigger === 'A' ? 'B' : 'A';
  const sliverOf = (w: 'A' | 'B') => half(w === 'A' ? puzzle.doubledSliverA : puzzle.doubledSliverB);

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${2 * panelH + 18}`} width="100%" role="img" aria-label={`Two arrangements of the same pieces in a ${puzzle.width} by ${puzzle.height} frame. One outline holds ${half(puzzle.figureA.doubledOutline)} squares and the other ${half(puzzle.figureB.doubledOutline)}.`}>
          {panel('A', 0)}
          {panel('B', panelH)}
          <text x={PAD} y={2 * panelH + 12} fontSize={9} fill={INK.dim}>
            amber {puzzle.a} × {puzzle.b} triangle · violet {puzzle.c} × {puzzle.d} triangle · {curry ? 'teal and sky L pieces · rose: the hole' : 'grey: filler squares'}
            {showLine ? ' · yellow dashes: the true diagonal' : ''}
          </text>
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Pieces" options={MODES} value={mode} onValueChange={setMode} />
        {!curry && <LabeledSlider label="Fibonacci index k" value={k} min={5} max={10} onValueChange={setK} displayValue={`${puzzle.a} × ${puzzle.b} and ${puzzle.c} × ${puzzle.d}`} />}
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Magnifier zoom" value={zoom} min={1} max={40} onValueChange={setZoom} displayValue={zoom === 1 ? 'off' : `×${zoom}`} />
          <LabeledSlider label="Magnifier position along the diagonal" value={focus} min={0} max={100} onValueChange={setFocus} displayValue={`${focus}%`} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={showLine} onPressedChange={setShowLine} tone="amber">
            Draw the true diagonal
          </ToggleButton>
          <ToggleButton pressed={showSliver} onPressedChange={setShowSliver} tone="rose">
            Shade the gap
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={frac(puzzle.slopeFirst)} label={`Slope of the ${puzzle.a} × ${puzzle.b} triangle`} />
          <DemoStat value={frac(puzzle.slopeSecond)} label={`Slope of the ${puzzle.c} × ${puzzle.d} triangle`} />
          <DemoStat value={frac(puzzle.slopeTrue)} label="Slope of the true diagonal" />
          <DemoStat value={`${half(puzzle.doubledSliverA)} + ${half(puzzle.doubledSliverB)}`} label="Area of each gap, A + B" alarming={showSliver} />
        </div>
        <DemoCallout tone={showSliver || (zoom >= 8 && nearBend) ? 'rose' : undefined}>
          {showSliver ? (
            <>
              The rose slivers are what the eye misses. Figure {smaller}’s edge sags below the diagonal by a thin triangle of area {sliverOf(smaller)}; figure {bigger}’s bulges above by{' '}
              {sliverOf(bigger)}. Together they make the {Math.abs(diff)} square{Math.abs(diff) === 1 ? '' : 's'} that moved. Neither figure is the {puzzle.width} × {puzzle.height}{' '}
              triangle, so the “proof” that rearranging pieces changes their area assumed a fact about the picture that was never checked.
            </>
          ) : zoom >= 8 && nearBend ? (
            <>
              Under the magnifier the edge visibly bends. Slopes {frac(puzzle.slopeFirst)} and {frac(puzzle.slopeSecond)} are close but not equal, so the two hypotenuses do not line
              up into one straight edge. The yellow dashes in the lens are the straight diagonal of slope {frac(puzzle.slopeTrue)}.
            </>
          ) : zoom > 1 ? (
            <>Move the magnifier to where the two triangles meet, {Math.round((puzzle.a / puzzle.width) * 100)}% of the way along in figure A and {Math.round((puzzle.c / puzzle.width) * 100)}% in figure B.</>
          ) : (
            <>
              Both outlines look like the same triangle, {puzzle.width} wide and {puzzle.height} tall, made of the same pieces, yet figure {bigger} has room for{' '}
              {curry ? 'an empty square' : `${Math.abs(diff)} more filler square${Math.abs(diff) === 1 ? '' : 's'}`}. The argument “same pieces, same shape, so same area” has a broken step:
              find it with the magnifier.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Everything is drawn on exact integer coordinates; slopes are reduced fractions and areas come from the shoelace formula. In the Fibonacci family the triangles are F<sub>k</sub> ×
          F<sub>k−2</sub> and F<sub>k−1</sub> × F<sub>k−3</sub>; the filler blocks then hold {puzzle.fillerA} and {puzzle.fillerB} squares, always one apart, while the slopes agree ever more closely.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
