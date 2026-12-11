'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { formatF, freeReduce, torusWord, type FWord, type Gen } from '@/lib/topology/freeGroup';
import { angleWinding, type Pt } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';
import { GEN_COLOURS } from './PuncturedLoops';

/**
 * π₁ of three spaces. The circle: draw a loop, count its turns. The torus: draw in the plane that
 * covers it; the loop's class is where it ends, (m, n), and its letters commute. The figure eight:
 * build a word from the two petals; nothing commutes, and aba⁻¹b⁻¹ is not trivial.
 */

type Space = 'circle' | 'torus' | 'eight';
const MAX_POINTS = 700;

function usePointer(svgRef: React.RefObject<SVGSVGElement | null>, half: number) {
  return (e: React.PointerEvent<SVGSVGElement>): Pt | null => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || !box.width) return null;
    const x = ((e.clientX - box.left) / box.width) * 2 * half - half;
    const y = -(((e.clientY - box.top) / box.height) * 2 * half - half);
    return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
  };
}

function CircleLoops() {
  const [path, setPath] = useState<Pt[]>(() => Array.from({ length: 81 }, (_, k) => [Math.cos(-Math.PI / 2 + (4 * Math.PI * k) / 80), Math.sin(-Math.PI / 2 + (4 * Math.PI * k) / 80)] as Pt));
  const [drawing, setDrawing] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const toWorld = usePointer(svgRef, 1.5);
  const base: Pt = [0, -1];
  // The loop is pushed onto the circle radially; its class is the number of turns.
  const onCircle = path.map((p) => {
    const r = Math.hypot(p[0], p[1]) || 1;
    return [p[0] / r, p[1] / r] as Pt;
  });
  const turns = path.length > 2 ? Math.round(angleWinding([...path, base], [0, 0])) || 0 : 0;
  return (
    <>
      <svg
        ref={svgRef}
        viewBox="-1.5 -1.5 3 3"
        width="100%"
        style={{ maxWidth: 360, display: 'block', margin: '0 auto', touchAction: 'none' }}
        role="img"
        aria-label={`A loop on the circle that goes round ${turns} times. Drag round the centre to draw another.`}
        onPointerDown={(e) => {
          const p = toWorld(e);
          if (!p) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          setDrawing(true);
          setPath([base, p]);
        }}
        onPointerMove={(e) => {
          if (!drawing || e.buttons === 0) return;
          const p = toWorld(e);
          if (!p || Math.hypot(p[0], p[1]) < 0.15) return;
          const last = path[path.length - 1];
          if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.03 && path.length < MAX_POINTS) setPath([...path, p]);
        }}
        onPointerUp={() => {
          setDrawing(false);
          setPath((p) => [...p, base]);
        }}
      >
        <rect x={-1.5} y={-1.5} width={3} height={3} fill={INK.background} rx={0.05} />
        <circle cx={0} cy={0} r={1} fill="none" stroke={INK.space} strokeWidth={0.04} />
        <polyline points={path.map((p) => `${p[0]},${-p[1]}`).join(' ')} fill="none" stroke={INK.dim} strokeWidth={0.012} strokeDasharray="0.03 0.03" />
        {onCircle.map((p, k) => {
          // Spiral outward a little with the accumulated angle so repeated turns are visible.
          return k % 2 === 0 ? <circle key={k} cx={p[0] * (1 + 0.0015 * k)} cy={-p[1] * (1 + 0.0015 * k)} r={0.018} fill={INK.path} /> : null;
        })}
        <circle cx={0} cy={0} r={0.05} fill={INK.closed} />
        <circle cx={base[0]} cy={-base[1]} r={0.05} fill={INK.highlight} />
      </svg>
      <DemoStat value={turns} label="Turns: the class of the loop in π₁(S¹) = ℤ" tone="purple" />
      <DemoCallout>
        {turns === 0
          ? 'This loop goes round zero times net, so it can be pulled back to the base point. Draw round the centre (rose) to make a loop that cannot.'
          : `This loop goes round ${Math.abs(turns)} time${Math.abs(turns) === 1 ? '' : 's'} ${turns > 0 ? 'anticlockwise' : 'clockwise'}. Loops on the circle are classified by this one whole number, and going round m times then n times is going round m + n times: π₁ of the circle is the integers under addition.`}
      </DemoCallout>
    </>
  );
}

const TORUS_START: Pt = [0.5, 0.5];

function TorusLoops() {
  const [path, setPath] = useState<Pt[]>([
    [0.5, 0.5],
    [1.5, 0.5],
    [1.5, 1.5],
    [0.5, 1.5],
    [0.5, 0.5],
  ]);
  const [drawing, setDrawing] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  // The covering plane shows squares −1 … 2 in each direction; world coordinates in units of the square.
  const toWorld = usePointer(svgRef, 1);
  const toCover = (p: Pt): Pt => [p[0] * 2 + 0.5, p[1] * 2 + 0.5];
  const closed = useMemo(() => {
    if (path.length < 2) return path;
    const end = path[path.length - 1];
    const target: Pt = [TORUS_START[0] + Math.round(end[0] - TORUS_START[0]), TORUS_START[1] + Math.round(end[1] - TORUS_START[1])];
    return [...path, target];
  }, [path]);
  const { word, m, n } = useMemo(() => torusWord(closed), [closed]);
  const S = (p: Pt) => `${(p[0] - 0.5) / 2},${-(p[1] - 0.5) / 2}`;
  // The same path folded into one square.
  const folded: Pt[][] = [];
  let cur: Pt[] = [];
  closed.forEach((p, k) => {
    const q: Pt = [p[0] - Math.floor(p[0]), p[1] - Math.floor(p[1])];
    const prev = closed[k - 1];
    if (prev && (Math.floor(prev[0]) !== Math.floor(p[0]) || Math.floor(prev[1]) !== Math.floor(p[1]))) {
      folded.push(cur);
      cur = [];
    }
    cur.push(q);
  });
  folded.push(cur);
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <svg
          ref={svgRef}
          viewBox="-1 -1 2 2"
          width="100%"
          style={{ maxWidth: 300, display: 'block', margin: '0 auto', touchAction: 'none' }}
          role="img"
          aria-label={`The plane tiled by copies of the torus square, with a path from the centre square ending ${m} squares across and ${n} up.`}
          onPointerDown={(e) => {
            const p = toWorld(e);
            if (!p) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setDrawing(true);
            setPath([TORUS_START, toCover(p)]);
          }}
          onPointerMove={(e) => {
            if (!drawing || e.buttons === 0) return;
            const p = toWorld(e);
            if (!p) return;
            const c = toCover(p);
            const last = path[path.length - 1];
            if (Math.hypot(c[0] - last[0], c[1] - last[1]) > 0.04 && path.length < MAX_POINTS) setPath([...path, c]);
          }}
          onPointerUp={() => setDrawing(false)}
        >
          <rect x={-1} y={-1} width={2} height={2} fill={INK.background} />
          {[-1, 0, 1, 2].map((k) => (
            <g key={k}>
              <line x1={(k - 0.5) / 2} y1={-1} x2={(k - 0.5) / 2} y2={1} stroke={GEN_COLOURS[0]} strokeOpacity={0.5} strokeWidth={0.006} />
              <line x1={-1} y1={-(k - 0.5) / 2} x2={1} y2={-(k - 0.5) / 2} stroke={GEN_COLOURS[1]} strokeOpacity={0.5} strokeWidth={0.006} />
            </g>
          ))}
          <rect x={-0.25} y={-0.25} width={0.5} height={0.5} fill={INK.space} fillOpacity={0.12} />
          <polyline points={closed.map(S).join(' ')} fill="none" stroke={INK.path} strokeWidth={0.014} />
          <circle cx={0} cy={0} r={0.025} fill={INK.highlight} />
          {closed.length > 1 && <circle cx={(closed[closed.length - 1][0] - 0.5) / 2} cy={-(closed[closed.length - 1][1] - 0.5) / 2} r={0.025} fill={INK.image} />}
        </svg>
        <svg viewBox="-0.08 -0.08 1.16 1.16" width="100%" style={{ maxWidth: 300, display: 'block', margin: '0 auto' }} role="img" aria-label="The same path drawn on one square with opposite sides glued.">
          <rect x={-0.08} y={-0.08} width={1.16} height={1.16} fill={INK.background} />
          <rect x={0} y={0} width={1} height={1} fill={INK.space} fillOpacity={0.12} />
          <line x1={0} y1={1} x2={1} y2={1} stroke={GEN_COLOURS[1]} strokeWidth={0.012} />
          <line x1={0} y1={0} x2={1} y2={0} stroke={GEN_COLOURS[1]} strokeWidth={0.012} />
          <line x1={0} y1={0} x2={0} y2={1} stroke={GEN_COLOURS[0]} strokeWidth={0.012} />
          <line x1={1} y1={0} x2={1} y2={1} stroke={GEN_COLOURS[0]} strokeWidth={0.012} />
          {folded.map((pl, k) => (
            <polyline key={k} points={pl.map((q) => `${q[0]},${1 - q[1]}`).join(' ')} fill="none" stroke={INK.path} strokeWidth={0.012} />
          ))}
          <circle cx={0.5} cy={0.5} r={0.02} fill={INK.highlight} />
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <DemoStat value={`(${m}, ${n})`} label="Class in π₁(torus) = ℤ²" tone="purple" />
        <DemoStat value={formatF(word)} label="Letters as crossed (a: green lines, b: pink)" />
      </div>
      <DemoCallout>
        {m === 0 && n === 0
          ? `The path ends back in the starting square, so it is a loop that shrinks to a point on the torus${word.length ? `, even though its word ${formatF(word)} is not empty: on the torus ab = ba, so aba⁻¹b⁻¹ cancels` : ''}. Draw a path to another copy of the base point.`
          : `The path ends ${m} squares across and ${n} up, so on the torus it is a loop going ${Math.abs(m)} time${Math.abs(m) === 1 ? '' : 's'} round one way and ${Math.abs(n)} round the other. Only the totals matter: the letters a and b commute, and π₁ of the torus is ℤ², pairs of whole numbers.`}
      </DemoCallout>
    </>
  );
}

function EightLoops() {
  const [word, setWord] = useState<FWord>([
    { g: 0, e: 1 },
    { g: 1, e: 1 },
    { g: 0, e: -1 },
    { g: 1, e: -1 },
  ]);
  const reduced = freeReduce(word);
  const add = (x: Gen) => setWord((w) => (w.length < 24 ? [...w, x] : w));
  // Draw each letter as a trip round its petal, a little further out each time.
  const pieces = word.map((x, k) => {
    // Petal a is the circle of radius r centred at (−r, 0), b the one centred at (r, 0); both pass through the base point.
    const r = 0.4 + 0.012 * k;
    const side = x.g === 0 ? -1 : 1;
    const startAngle = x.g === 0 ? 0 : Math.PI;
    const pts: Pt[] = Array.from({ length: 41 }, (_, i) => {
      const a = startAngle + x.e * ((2 * Math.PI * i) / 40);
      return [side * r + r * Math.cos(a), r * Math.sin(a)] as Pt;
    });
    return { pts, g: x.g, k };
  });
  return (
    <>
      <svg viewBox="-1.45 -0.8 2.9 1.6" width="100%" style={{ maxWidth: 420, display: 'block', margin: '0 auto' }} role="img" aria-label={`The figure eight with the loop ${formatF(word)} drawn on it.`}>
        <rect x={-1.45} y={-0.8} width={2.9} height={1.6} fill={INK.background} rx={0.04} />
        <circle cx={-0.4} cy={0} r={0.4} fill="none" stroke={GEN_COLOURS[0]} strokeWidth={0.03} strokeOpacity={0.5} />
        <circle cx={0.4} cy={0} r={0.4} fill="none" stroke={GEN_COLOURS[1]} strokeWidth={0.03} strokeOpacity={0.5} />
        {pieces.map(({ pts, g, k }) => (
          <polyline key={k} points={pts.map((p) => `${p[0]},${-p[1]}`).join(' ')} fill="none" stroke={GEN_COLOURS[g]} strokeWidth={0.012} strokeOpacity={0.4 + (0.6 * (k + 1)) / Math.max(1, pieces.length)} />
        ))}
        <circle cx={0} cy={0} r={0.045} fill={INK.highlight} />
      </svg>
      <div className="flex flex-wrap gap-2">
        {[
          { g: 0, e: 1 },
          { g: 0, e: -1 },
          { g: 1, e: 1 },
          { g: 1, e: -1 },
        ].map((x) => (
          <ActionButton key={`${x.g}${x.e}`} onClick={() => add(x as Gen)} disabled={word.length >= 24}>
            {x.g === 0 ? 'a' : 'b'}
            {x.e === -1 ? '⁻¹' : ''}
          </ActionButton>
        ))}
        <ActionButton onClick={() => setWord((w) => w.slice(0, -1))} disabled={!word.length}>
          Undo
        </ActionButton>
        <ActionButton onClick={() => setWord([])} disabled={!word.length}>
          Clear
        </ActionButton>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <DemoStat value={formatF(word)} label="Loop as built" />
        <DemoStat value={formatF(reduced)} label="Reduced: its class in π₁" tone={reduced.length ? 'purple' : 'emerald'} />
      </div>
      <DemoCallout>
        {reduced.length === 0
          ? word.length
            ? 'Everything cancels: this loop retraces itself and shrinks to the base point.'
            : 'The constant loop. Add letters: a goes round the left petal anticlockwise, b round the right one.'
          : formatF(reduced) === 'aba⁻¹b⁻¹'
            ? 'aba⁻¹b⁻¹ reduces no further, so it is not the trivial loop: ab and ba are different loops on the figure eight. Compare the torus, where this same word shrinks to a point. π₁ of the figure eight is the free group on a and b.'
            : `No adjacent letters cancel in ${formatF(reduced)}, so this is its class. Every reduced word is a different loop: π₁ of the figure eight is the free group on two letters.`}
      </DemoCallout>
    </>
  );
}

export function SpacesAndGroups() {
  const [space, setSpace] = useState<Space>('eight');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0">
        <OptionGroup
          aria-label="Space"
          options={[
            { value: 'circle', label: 'Circle' },
            { value: 'torus', label: 'Torus' },
            { value: 'eight', label: 'Figure eight' },
          ]}
          value={space}
          onValueChange={setSpace}
        />
        {space === 'circle' && <CircleLoops />}
        {space === 'torus' && <TorusLoops />}
        {space === 'eight' && <EightLoops />}
        <DemoNote>
          {space === 'circle'
            ? 'Drag round the rose centre to draw; the dotted loop is pushed straight out onto the circle, which does not change its class.'
            : space === 'torus'
              ? 'Drag from anywhere in the tiled plane: the path starts at the yellow point of the shaded square and is closed to the nearest copy of it. Each square is the torus; the right panel folds the path into one.'
              : 'Each letter is a trip round one petal, drawn a little further out each time so the order stays visible.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
