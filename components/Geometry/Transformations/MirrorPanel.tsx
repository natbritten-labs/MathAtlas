'use client';

import React, { useState } from 'react';
import {
  type Isometry,
  type Line,
  type Vec,
  DEG,
  add,
  apply,
  classifyIsometry,
  cross,
  determinant,
  dist,
  dot,
  heading,
  intersectLines,
  polar,
  projectOntoLine,
  scale,
  sub,
  unit,
  vec,
} from '@/lib/geometry/core';
import { angleBetweenMirrors, composeReflections, mirrorsMeetAt, predictThreeMirrors, predictTwoMirrors, reflectionChain } from '@/lib/geometry/isometries';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { F_MARK, F_SIDE, clampTo, drawF, fixedPoints, fmt, fmtTurn, inset, keepsOrientation, kindName, mapAll, otherAt, placeF } from './shared';

/** One, two or three mirrors you drag, and the single motion they add up to. */

const VIEW: View = { xMin: -6, xMax: 6, yMin: -4.2, yMax: 4.2 };
const SAFE = inset(VIEW);
const FIGURE = placeF(vec(-4.6, -1.6));

type Id = 'A1' | 'B1' | 'A2' | 'B2' | 'A3' | 'B3';
type Count = 1 | 2 | 3;
type Points = Record<Id, Vec>;

const mirrorAt = (c: Vec, degrees: number, half: number): [Vec, Vec] => [sub(c, polar(half, degrees * DEG)), add(c, polar(half, degrees * DEG))];
const fromMirrors = (m: [Vec, Vec][]): Points => ({ A1: m[0][0], B1: m[0][1], A2: m[1][0], B2: m[1][1], A3: m[2][0], B3: m[2][1] });

const PRESETS: Record<string, { count: Count; points: Points }> = {
  crossing: {
    count: 2,
    points: fromMirrors([mirrorAt(vec(-1.3, 0), 84, 2.8), mirrorAt(vec(-1.3, 0), 124, 2.6), mirrorAt(vec(1.5, -1), 0, 2)]),
  },
  parallel: {
    count: 2,
    points: fromMirrors([mirrorAt(vec(-2, 0), 90, 2.8), mirrorAt(vec(-0.4, 0.4), 90, 2.6), mirrorAt(vec(1.5, -1), 0, 2)]),
  },
  meeting: {
    count: 3,
    points: fromMirrors([mirrorAt(vec(-1.3, 0), 84, 2.8), mirrorAt(vec(-1.3, 0), 124, 2.6), mirrorAt(add(vec(-1.3, 0), polar(2.6, 28 * DEG)), 28, 1.6)]),
  },
  glide: {
    count: 3,
    points: fromMirrors([mirrorAt(vec(-1.3, 0), 84, 2.8), mirrorAt(vec(-1.3, 0), 124, 2.6), mirrorAt(vec(1.5, -1), 0, 2)]),
  },
};

const COUNTS: { value: Count; label: string }[] = [
  { value: 1, label: 'One mirror' },
  { value: 2, label: 'Two mirrors' },
  { value: 3, label: 'Three mirrors' },
];

const PAIRS: [Id, Id][] = [
  ['A1', 'B1'],
  ['A2', 'B2'],
  ['A3', 'B3'],
];

/** How close (in degrees) to parallel, and (in units) to a common point, before a dragged mirror snaps there. */
const SNAP_ANGLE = 1.5 * DEG;
const SNAP_DISTANCE = 0.12;

const mirrorsOf = (pts: Points, count: Count): Line[] => PAIRS.slice(0, count).map(([a, b]) => ({ a: pts[a], b: pts[b] }));

/** Keep a dragged mirror end on the board, away from its partner, and snap to parallel or to a common point when close. */
function constrainMirror(id: Id, proposed: Vec, all: Points, count: Count): Vec {
  const p = clampTo(proposed, SAFE);
  const index = PAIRS.findIndex((pair) => pair.includes(id));
  const otherId = PAIRS[index][0] === id ? PAIRS[index][1] : PAIRS[index][0];
  const pivot = all[otherId];
  if (dist(p, pivot) < 0.5) return all[id];
  const others = mirrorsOf(all, count).filter((_, i) => i !== index);
  const r = dist(p, pivot);
  // A common point with the other two mirrors.
  if (count === 3) {
    const X = intersectLines(others[0].a, others[0].b, others[1].a, others[1].b);
    if (X && dist(X, pivot) > 0.3) {
      const foot = projectOntoLine(X, pivot, p);
      if (dist(foot, X) < SNAP_DISTANCE) {
        const u = unit(sub(X, pivot))!;
        const snapped = add(pivot, scale(u, Math.sign(dot(sub(p, pivot), u)) * r));
        return clampTo(snapped, SAFE);
      }
    }
  }
  // Parallel to another mirror.
  for (const o of others) {
    const u = unit(sub(o.b, o.a));
    const v = unit(sub(p, pivot));
    if (!u || !v) continue;
    if (Math.abs(cross(u, v)) < Math.sin(SNAP_ANGLE)) {
      const snapped = add(pivot, scale(u, Math.sign(dot(v, u)) * r));
      return clampTo(snapped, SAFE);
    }
  }
  return p;
}

/** A turning arrow: an arc about `c` from p, through `angle` anticlockwise, with a head at the end. */
function turnArrow(b: Board, c: Vec, p: Vec, angle: number, colour: string, text: string) {
  const r = dist(c, p);
  if (r < 1e-6 || Math.abs(angle) < 1e-6) return;
  const a0 = heading(c, p);
  const a1 = a0 + angle;
  b.arc(c, r, Math.min(a0, a1), Math.max(a0, a1), { colour, width: 1.75, dash: [5, 4] });
  const end = add(c, polar(r, a1));
  const back = add(c, polar(r, a1 - Math.sign(angle) * Math.min(0.25, 0.3 / r)));
  b.arrow(back, end, colour, 1.75);
  const mid = add(c, polar(r + 0.35, (a0 + a1) / 2));
  b.text(mid, text, { colour, align: 'center' });
}

const onBoard = (p: Vec) => p.x > VIEW.xMin - 1 && p.x < VIEW.xMax + 1 && p.y > VIEW.yMin - 1 && p.y < VIEW.yMax + 1;

export function MirrorPanel() {
  const [count, setCount] = useState<Count>(2);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: PRESETS.crossing.points,
    draggable: (id) => Number(id.slice(1)) <= count,
    constrain: (id, p, all) => constrainMirror(id, p, all, count),
    draw: (b, pts) => drawMirrors(b, pts, count),
    deps: [count],
  });

  const mirrors = mirrorsOf(points, count);
  const m = composeReflections(mirrors);
  const iso = classifyIsometry(m, 1e-7);
  const image = mapAll(m, FIGURE);
  const sideBefore = dist(FIGURE[F_SIDE[0]], FIGURE[F_SIDE[1]]);
  const sideAfter = dist(image[F_SIDE[0]], image[F_SIDE[1]]);
  const keeps = keepsOrientation(iso);
  const predicted = count === 2 ? predictTwoMirrors(mirrors[0], mirrors[1], 1e-7) : null;
  const predicted3 = count === 3 ? predictThreeMirrors(mirrors[0], mirrors[1], mirrors[2], 1e-7) : null;
  const phi = count >= 2 ? angleBetweenMirrors(mirrors[0], mirrors[1]) : null;

  const preset = (name: keyof typeof PRESETS) => {
    setCount(PRESETS[name].count);
    setPoints(PRESETS[name].points);
  };

  let predictionValue = '—';
  let predictionLabel = 'prediction from the mirrors';
  let measuredValue = '—';
  let measuredLabel = 'measured from the final image';
  if (count === 1) {
    predictionValue = 'reflection';
    measuredValue = kindName(iso);
    measuredLabel = 'motion, from the composite map';
  } else if (count === 2 && predicted) {
    if (predicted.kind === 'rotation') {
      predictionValue = `2φ = ${fmtTurn(predicted.angle)}`;
      predictionLabel = 'twice the angle between the mirrors (exact)';
      measuredValue = iso?.kind === 'rotation' ? fmtTurn(iso.angle) : kindName(iso);
      measuredLabel = 'turn of the final image (measured)';
    } else if (predicted.kind === 'translation') {
      predictionValue = `2d = ${fmt(Math.hypot(predicted.by.x, predicted.by.y))}`;
      predictionLabel = 'twice the gap between the mirrors, units (exact)';
      measuredValue = iso?.kind === 'translation' ? fmt(Math.hypot(iso.by.x, iso.by.y)) : kindName(iso);
      measuredLabel = 'slide of the final image, units (measured)';
    } else {
      predictionValue = 'no motion';
      measuredValue = kindName(iso);
    }
  } else if (count === 3 && predicted3) {
    predictionValue = predicted3 === 'reflection' ? 'reflection' : 'glide';
    predictionLabel = predicted3 === 'reflection' ? 'the mirrors meet in a point, or are parallel' : 'the mirrors do not meet in one point';
    measuredValue = kindName(iso);
    measuredLabel = 'motion, from the composite map';
  }

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[400px] w-full touch-none"
        aria-label={`The letter F reflected in ${count} mirror line${count > 1 ? 's' : ''}. Drag the blue ends of each mirror, or focus the picture and use the arrow keys, with Space to pick the next point.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup options={COUNTS} value={count} onValueChange={setCount} aria-label="Number of mirrors" />
          <div className="flex flex-wrap gap-2">
            <ActionButton size="sm" onClick={() => preset('crossing')}>
              Crossing
            </ActionButton>
            <ActionButton size="sm" onClick={() => preset('parallel')}>
              Parallel
            </ActionButton>
            <ActionButton size="sm" onClick={() => preset('meeting')}>
              Three through a point
            </ActionButton>
            <ActionButton size="sm" onClick={() => preset('glide')}>
              Three, not through a point
            </ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={kindName(iso)} label="the single motion" tone="emerald" />
          <DemoStat value={predictionValue} label={predictionLabel} tone="teal" />
          <DemoStat value={measuredValue} label={measuredLabel} />
          <DemoStat value={keeps === null ? '—' : keeps ? 'keeps it' : 'flips it'} label={`orientation (determinant ${fmt(determinant(m), 0)})`} />
          <DemoStat value={`${fmt(sideBefore)} → ${fmt(sideAfter)}`} label="top arm of the F, units" />
        </div>
        <DemoCallout>
          <Explain count={count} iso={iso} phi={phi} />
          {' '}Fixed points: {fixedPoints(iso)}.
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>mirror ends you drag</Key>
          <Key colour={INK.measured}>the F</Key>
          <Key colour={otherAt(0.45)}>after each mirror</Key>
          <Key colour={INK.other}>final image</Key>
          <Key colour={INK.angle}>angle between mirrors</Key>
          <Key colour={INK.result} dashed>
            the single motion
          </Key>
        </Legend>
        <DemoNote>
          Reflect the F in m<sub>1</sub>, then reflect that image in m<sub>2</sub>, and so on; the red dot marks one corner so turns and flips can be told apart. The single motion is read from the composite map; the teal prediction comes from the mirrors alone (angle φ from m<sub>1</sub> to m<sub>2</sub> anticlockwise, or the gap d). A dragged mirror snaps when it is within 1.5° of parallel or 0.12 units of the other two mirrors’ crossing. Numbers are measured from the drawing.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function Explain({ count, iso, phi }: { count: Count; iso: Isometry | null; phi: number | null }) {
  if (!iso) return <>The mirror ends are too close together to define a line.</>;
  if (count === 1) return <>One mirror flips the F over: every point jumps to the same distance on the other side of the line.</>;
  if (count === 2) {
    if (iso.kind === 'rotation') {
      const far = !onBoard(iso.centre);
      return (
        <>
          Two crossing mirrors make a rotation about the crossing point, by twice the angle between them: φ = {fmtTurn(phi ?? 0)}, so the F turns {fmtTurn(iso.angle)}. The two flips cancel, so the image reads the right way round again.
          {far && ' The mirrors are nearly parallel, so the centre is far off the picture and the turn is small: close to a slide.'}
        </>
      );
    }
    if (iso.kind === 'translation')
      return <>Parallel mirrors make a translation: the F slides at right angles to the mirrors by twice the gap between them, and reads the right way round.</>;
    return <>The two mirrors are the same line, so the second flip undoes the first.</>;
  }
  if (iso.kind === 'reflection')
    return <>The three mirrors meet in a point (or are all parallel), and then three flips add up to a single flip in the emerald line.</>;
  return <>Three mirrors that do not meet in one point make a glide reflection: a flip in the emerald axis and a slide along it. No single mirror can do this, and no point stays put.</>;
}

function drawMirrors(b: Board, pts: Points, count: Count) {
  b.grid(1);
  const mirrors = mirrorsOf(pts, count);
  const chain = reflectionChain(mirrors);
  const final = chain[chain.length - 1];
  const iso = final ? classifyIsometry(final, 1e-7) : null;

  // The F and its images, fading in towards the last.
  drawF(b, FIGURE, { colour: INK.measured, fill: 'rgba(203, 213, 225, 0.16)' });
  chain.forEach((m, i) => {
    const last = i === chain.length - 1;
    const img = mapAll(m, FIGURE);
    if (last) drawF(b, img, { colour: INK.other, fill: INK.otherSoft, width: 2.25 });
    else drawF(b, img, { colour: otherAt(0.3 + 0.2 * i), fill: otherAt(0.06), width: 1.5, dash: [4, 3] });
  });

  // The mirrors.
  mirrors.forEach((l, i) => {
    b.line(l.a, l.b, { colour: 'rgba(226, 232, 240, 0.85)', width: 2 });
    const u = unit(sub(l.b, l.a)) ?? vec(1, 0);
    const tagAt = add(l.b, scale(u, 0.15));
    b.text(tagAt, `m_${i + 1}`, { colour: INK.text, dx: 8, dy: -8 });
  });

  // What the mirrors make.
  const P = FIGURE[F_MARK];
  const Pimg = final ? apply(final, P) : P;
  if (iso?.kind === 'rotation' && count === 2) {
    const c = iso.centre;
    if (onBoard(c)) {
      const phi = angleBetweenMirrors(mirrors[0], mirrors[1]) ?? 0;
      const u = unit(sub(mirrors[0].b, mirrors[0].a)) ?? vec(1, 0);
      const ua = add(c, u);
      const ub = add(c, polar(1, heading(c, ua) + phi));
      b.angle(c, ua, ub, { colour: INK.angle, radiusPx: 26, text: `φ`, fill: true, right: false });
      let turn = iso.angle;
      if (turn < 0) turn += 2 * Math.PI;
      b.segment(c, P, { colour: INK.result, width: 1, dash: [2, 4] });
      b.segment(c, Pimg, { colour: INK.result, width: 1, dash: [2, 4] });
      turnArrow(b, c, P, turn, INK.result, `2φ`);
      b.point(c, INK.result, 5);
    }
  } else if (iso?.kind === 'translation' && count === 2) {
    b.arrow(P, Pimg, INK.result, 2.25);
    // The gap between the mirrors, measured at right angles.
    const foot = projectOntoLine(mirrors[1].a, mirrors[0].a, mirrors[0].b);
    b.segment(foot, mirrors[1].a, { colour: INK.angle, width: 2 });
    b.text(add(foot, scale(sub(mirrors[1].a, foot), 0.5)), 'd', { colour: INK.angle, align: 'center', dy: -10 });
  } else if (iso?.kind === 'reflection' && count === 3) {
    const q = add(iso.through, iso.direction);
    b.line(iso.through, q, { colour: INK.result, width: 2, dash: [8, 5] });
    const meet = mirrorsMeetAt(mirrors[0], mirrors[1], mirrors[2], 1e-7);
    if (meet) b.point(meet, INK.result, 5);
  } else if (iso?.kind === 'glide' && count === 3) {
    const q = add(iso.through, iso.direction);
    b.line(iso.through, q, { colour: INK.result, width: 2, dash: [8, 5] });
    // The slide: from the foot of the marked corner to the foot of its image.
    const f0 = projectOntoLine(P, iso.through, q);
    const f1 = add(f0, iso.by);
    if (dist(f0, f1) > 0.05) b.arrow(f0, f1, INK.result, 2.5);
    b.segment(P, f0, { colour: INK.result, width: 1, dash: [2, 4] });
    b.segment(Pimg, f1, { colour: INK.result, width: 1, dash: [2, 4] });
  }

  mirrors.forEach((_, i) => {
    const [a, c] = PAIRS[i];
    b.handle(pts[a]);
    b.handle(pts[c]);
  });
}
