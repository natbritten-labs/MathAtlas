'use client';

import React, { useState } from 'react';
import { type Affine, type Vec, IDENTITY, add, apply, compose, determinant, dot, perp, polar, regularPolygon, rotate, scale, sub, vec } from '@/lib/geometry/core';
import { type Symmetry, cayleyTable, elementWithPerm, findSymmetries, thenPerm } from '@/lib/geometry/isometries';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '../shared/board';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { CayleyTable, SymName } from './CayleyTable';
import { clampTo, fmt, inset } from './shared';

/**
 * Pick a shape: its symmetries are found by testing every rotation and
 * reflection that could work, listed as buttons, and played as a turn or a
 * flip in perspective. Two in a row always equal a third: the table shows which.
 */

type ShapeKey = 'triangle' | 'square' | 'rectangle' | 'pentagon' | 'hexagon' | 'pinwheel' | 'kite' | 'z' | 'yours';

const SHAPES: { value: ShapeKey; label: string }[] = [
  { value: 'triangle', label: 'Triangle' },
  { value: 'square', label: 'Square' },
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'pentagon', label: 'Pentagon' },
  { value: 'hexagon', label: 'Hexagon' },
  { value: 'pinwheel', label: 'Pinwheel' },
  { value: 'kite', label: 'Kite' },
  { value: 'z', label: 'Letter Z' },
  { value: 'yours', label: 'Your own' },
];

/** Four blades, each leaning the same way: turns, but no mirrors. */
const PINWHEEL: Vec[] = Array.from({ length: 4 }, (_, k) => {
  const t = (k * Math.PI) / 2;
  return [polar(0.75, t), polar(2.6, t + 0.2), polar(1.55, t + 0.75)];
}).flat();

const PRESET_POINTS: Record<Exclude<ShapeKey, 'yours'>, Vec[]> = {
  triangle: regularPolygon(3, vec(0, -0.3), 2.6),
  square: regularPolygon(4, vec(0, 0), 2.5, Math.PI / 4),
  rectangle: [vec(-2.7, -1.4), vec(2.7, -1.4), vec(2.7, 1.4), vec(-2.7, 1.4)],
  pentagon: regularPolygon(5, vec(0, -0.1), 2.5),
  hexagon: regularPolygon(6, vec(0, 0), 2.5, 0),
  pinwheel: PINWHEEL,
  kite: [vec(0, 2.6), vec(-1.5, 0.9), vec(0, -2.6), vec(1.5, 0.9)],
  z: [vec(-2, 2.2), vec(2, 2.2), vec(-0.8, -1.5), vec(2, -1.5), vec(2, -2.2), vec(-2, -2.2), vec(0.8, 1.5), vec(-2, 1.5)],
};

/** How many symmetries each preset should have, from theory: 2n for a regular n-gon. */
const EXPECTED: Partial<Record<ShapeKey, { count: number; why: string }>> = {
  triangle: { count: 6, why: '2n, n = 3' },
  square: { count: 8, why: '2n, n = 4' },
  rectangle: { count: 4, why: '2 turns, 2 mirrors' },
  pentagon: { count: 10, why: '2n, n = 5' },
  hexagon: { count: 12, why: '2n, n = 6' },
  pinwheel: { count: 4, why: 'n turns, n = 4' },
  kite: { count: 2, why: 'do nothing, or flip' },
  z: { count: 2, why: 'do nothing, or a half-turn' },
};

type Yours = 'Y0' | 'Y1' | 'Y2' | 'Y3' | 'Y4' | 'Y5';
const YOURS_START: Record<Yours, Vec> = {
  Y0: vec(-2, -2),
  Y1: vec(2, -2),
  Y2: vec(2, 0.5),
  Y3: vec(1, 2.5),
  Y4: vec(-1, 2.5),
  Y5: vec(-2, 0.5),
};
const YOURS_IDS = Object.keys(YOURS_START) as Yours[];

const VIEW: View = { xMin: -3.6, xMax: 3.6, yMin: -3.2, yMax: 3.2 };
const SAFE = inset(VIEW, 0.08);
const DURATION = 1.1;
const FLIP_DEPTH = 9;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Where point p (already placed) is drawn at time t of playing symmetry s: turning in the plane, or flipping over in perspective. */
function animated(p: Vec, s: Symmetry, t: number, centre: Vec): { p: Vec; facing: number } {
  const e = smooth(Math.max(0, Math.min(1, t)));
  if (s.kind === 'rotation') return { p: rotate(p, s.angle * e, centre), facing: 1 };
  const u = vec(Math.cos(s.angle), Math.sin(s.angle));
  const q = sub(p, centre);
  const along = scale(u, dot(q, u));
  const across = sub(q, along);
  const c = Math.cos(Math.PI * e);
  const z = Math.sin(Math.PI * e) * dot(across, perp(u));
  const f = FLIP_DEPTH / (FLIP_DEPTH - z);
  return { p: add(centre, scale(add(along, scale(across, c)), f)), facing: c };
}

interface Placed {
  sig: string;
  map: Affine;
  perm: number[];
}

interface Anim {
  queue: number[];
  t: number;
}

const describeSym = (s: Symmetry): string => {
  const d = (s.angle * 180) / Math.PI;
  if (s.kind === 'rotation') return s.angle === 0 ? 'do nothing' : `turn ${fmt(d, 0)}°`;
  return `flip, mirror at ${fmt(d, 0)}°`;
};

export function SymmetriesOfAShape() {
  const [shape, setShape] = useState<ShapeKey>('triangle');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={SHAPES} value={shape} onValueChange={setShape} aria-label="Shape" />
      </DemoControls>
      <ShapeStage key={shape} shape={shape} />
    </DemoFrame>
  );
}

function ShapeStage({ shape }: { shape: ShapeKey }) {
  const editable = shape === 'yours';
  const [snap, setSnap] = useState(true);
  const [mirrors, setMirrors] = useState(false);
  const [placedState, setPlaced] = useState<Placed | null>(null);
  const [anim, setAnim] = useState<Anim | null>(null);
  const [pair, setPair] = useState<{ first: number; then: number; equals: number } | null>(null);

  const { ref, points, bind } = useBoard<Yours>({
    view: VIEW,
    initial: YOURS_START,
    draggable: () => editable && !anim,
    constrain: (_id, p) => {
      const c = clampTo(p, SAFE);
      return snap ? vec(Math.round(c.x * 2) / 2, Math.round(c.y * 2) / 2) : c;
    },
    draw: (b) => drawStage(b),
    deps: [shape, placedState, anim, mirrors],
  });

  const raw = editable ? YOURS_IDS.map((id) => points[id]) : PRESET_POINTS[shape];
  const sig = raw.map((p) => `${p.x.toFixed(4)},${p.y.toFixed(4)}`).join(';');
  // Cheap enough to redo on every render: at most six corners, so at most twelve candidates and a 12 × 12 table.
  const group = findSymmetries(raw, 1e-6);
  const table = group ? cayleyTable(group) : [];
  const identityPerm = group ? group.corners.map((_, i) => i) : [];
  const placed: Placed = placedState && placedState.sig === sig ? placedState : { sig, map: { ...IDENTITY }, perm: identityPerm };
  const soFar = group ? elementWithPerm(group, placed.perm) : -1;

  useAnimationLoop((dt) => {
    if (!anim || !group) return;
    const t = anim.t + dt / DURATION;
    if (t < 1) {
      setAnim({ ...anim, t });
      return;
    }
    const s = group.elements[anim.queue[0]];
    setPlaced({ sig, map: compose(s.map, placed.map), perm: thenPerm(placed.perm, s.perm) });
    const rest = anim.queue.slice(1);
    setAnim(rest.length ? { queue: rest, t: 0 } : null);
  }, !!anim);

  const play = (indices: number[], fromStart: boolean) => {
    if (anim || !group) return;
    if (fromStart) setPlaced({ sig, map: { ...IDENTITY }, perm: identityPerm });
    setAnim({ queue: indices, t: 0 });
  };

  function drawStage(b: Board) {
    b.grid(0.5);
    const outline = group ? group.corners : raw;
    // Where the shape sits when nothing has moved: it should always land back here.
    b.polygon(outline, { colour: INK.construct, width: 1.25, dash: [5, 4], fill: 'rgba(148, 163, 184, 0.06)' });
    if (!group) {
      if (editable) YOURS_IDS.forEach((id) => b.handle(points[id]));
      return;
    }
    const centre = group.centre;
    if (mirrors) {
      for (const s of group.elements) {
        if (s.kind !== 'reflection') continue;
        const u = vec(Math.cos(s.angle), Math.sin(s.angle));
        b.line(sub(centre, u), add(centre, u), { colour: 'rgba(52, 211, 153, 0.5)', width: 1.25, dash: [6, 5] });
      }
    }
    const playing = anim ? group.elements[anim.queue[0]] : null;
    const placedPts = group.corners.map((c) => apply(placed.map, c));
    let pts = placedPts;
    let facing = determinant(placed.map) < 0 ? -1 : 1;
    if (playing && anim) {
      const moved = placedPts.map((p) => animated(p, playing, anim.t, centre));
      pts = moved.map((m) => m.p);
      facing *= moved[0]?.facing ?? 1;
      if (playing.kind === 'reflection') {
        const u = vec(Math.cos(playing.angle), Math.sin(playing.angle));
        b.line(sub(centre, u), add(centre, u), { colour: INK.result, width: 2, dash: [8, 5] });
      } else if (playing.angle > 0) {
        const r = Math.min(0.9, 0.35 * Math.max(...group.corners.map((c) => Math.hypot(c.x - centre.x, c.y - centre.y))));
        b.arc(centre, r, 0, playing.angle * smooth(anim.t), { colour: INK.result, width: 2 });
      }
    }
    const front = facing >= 0;
    b.polygon(pts, { colour: front ? INK.accent : INK.angle, width: 2.25, fill: front ? INK.accentSoft : INK.angleSoft });
    // The coloured corner: a wedge at the corner that started as number 1.
    const n = pts.length;
    if (n >= 3) {
      const p0 = pts[0];
      b.polygon([p0, add(p0, scale(sub(pts[1], p0), 0.28)), add(p0, scale(sub(pts[n - 1], p0), 0.28))], { colour: 'none', fill: INK.sine });
    }
    pts.forEach((p, i) => {
      b.point(p, i === 0 ? INK.sine : INK.text, 3.5);
      const out = sub(p, centre);
      const len = Math.hypot(out.x, out.y) || 1;
      b.text(p, String(i + 1), { colour: i === 0 ? INK.sine : INK.text, align: 'center', dx: (out.x / len) * 14, dy: (-out.y / len) * 14 + 4 });
    });
    b.point(centre, INK.result, 3.5);
    if (editable && !anim) YOURS_IDS.forEach((id) => b.handle(points[id]));
  }

  const expected = EXPECTED[shape];
  const count = group?.elements.length ?? 0;

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className={editable ? 'h-[380px] w-full touch-none' : 'h-[380px] w-full'}
        aria-label={
          editable
            ? 'A six-cornered shape you can reshape: drag the blue corners, or focus the picture and use the arrow keys, with Space to pick the next corner. Its symmetries are listed below.'
            : `A ${shape === 'z' ? 'letter Z' : shape} with numbered corners. Press a symmetry below to watch it turn or flip onto itself.`
        }
      />
      <DemoControls>
        {group ? (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Symmetries found ({count}): press one to play it</div>
            <div className="flex flex-wrap gap-2">
              {group.elements.map((s, i) => (
                <ActionButton key={s.name} size="sm" disabled={!!anim} tone={s.kind === 'rotation' ? 'cyan' : 'purple'} onClick={() => { setPair(null); play([i], false); }}>
                  <SymName name={s.name} />
                  <span className="ml-1 text-[11px] opacity-80">{describeSym(s)}</span>
                </ActionButton>
              ))}
            </div>
          </div>
        ) : (
          <DemoCallout tone="rose">The corners are all in a line (or on top of each other), so there is no shape to test: drag a corner away.</DemoCallout>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton size="sm" disabled={!!anim} onClick={() => { setPair(null); setPlaced(null); }}>
            Put it back
          </ActionButton>
          <ToggleButton size="sm" pressed={mirrors} onPressedChange={setMirrors}>
            Show the mirrors
          </ToggleButton>
          {editable && (
            <ToggleButton size="sm" pressed={snap} onPressedChange={setSnap}>
              Snap corners to the grid
            </ToggleButton>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={group ? count : '—'} label="symmetries found (measured)" />
          <DemoStat value={expected ? `${expected.count}` : '—'} label={expected ? `expected: ${expected.why}` : 'expected (no rule for your shape)'} tone="teal" />
          <DemoStat value={group ? `${group.family}_${group.n}` : '—'} label={group ? (group.family === 'D' ? 'dihedral group' : 'cyclic group') : 'group'} tone="emerald" />
          <DemoStat value={group ? `${group.rotations} + ${group.reflections}` : '—'} label="turns (with r_0) + mirrors" />
          <DemoStat value={soFar >= 0 && group ? group.elements[soFar].name : '—'} label="all moves so far, as one" tone="purple" />
        </div>
        {group && pair && !anim && (
          <DemoCallout>
            First <SymName name={group.elements[pair.first].name} />, then <SymName name={group.elements[pair.then].name} />: the corners end up exactly where <SymName name={group.elements[pair.equals].name} /> alone puts them.{' '}
            {pair.first !== pair.then && table[pair.then][pair.first] !== pair.equals && (
              <>
                The other way round gives <SymName name={group.elements[table[pair.then][pair.first]].name} />: order matters.{' '}
              </>
            )}
            <button type="button" className="underline underline-offset-2" onClick={() => play([pair.equals], true)}>
              Play <SymName name={group.elements[pair.equals].name} /> from the start
            </button>
            .
          </DemoCallout>
        )}
        {group && !pair && (
          <DemoCallout>
            {group.family === 'D'
              ? `${group.n} turn${group.n > 1 ? 's' : ''} (counting “do nothing”) and ${group.reflections} mirror${group.reflections > 1 ? 's' : ''}: the dihedral group D_${group.n}, with 2 × ${group.n} = ${count} symmetries.`
              : group.n === 1
                ? 'Only “do nothing”: this shape has no symmetry apart from the identity.'
                : `${group.n} turns and no mirrors: the cyclic group C_${group.n}. Flip it over and it cannot be laid back on itself.`}
          </DemoCallout>
        )}
        {group && table.length > 0 && (
          <CayleyTable
            group={group}
            table={table}
            selected={pair}
            disabled={!!anim}
            onPick={(first, then) => {
              setPair({ first, then, equals: table[first][then] });
              play([first, then], true);
            }}
          />
        )}
        <Legend>
          <Key colour={INK.accent}>face up</Key>
          <Key colour={INK.angle}>face down (flipped)</Key>
          <Key colour={INK.sine}>corner 1</Key>
          <Key colour={INK.construct} dashed>
            where the shape started
          </Key>
          <Key colour={INK.result} dashed>
            mirror or turn being played
          </Key>
        </Legend>
        <DemoNote>
          The symmetries are found by computation: every turn about the centre and every flip in a line through it that could send the farthest corner to a corner is tried, and kept if it lays the outline exactly on itself (to a millionth of its size). r<sub>0</sub> is “do nothing”, r<sub>1</sub>, r<sub>2</sub>, … turn anticlockwise, and s<sub>1</sub>, s<sub>2</sub>, … are flips. A flip turns the card over, so it changes colour.
        </DemoNote>
      </DemoControls>
    </>
  );
}
