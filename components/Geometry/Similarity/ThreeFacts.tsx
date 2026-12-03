'use client';

import React, { useRef, useState } from 'react';
import {
  type Affine,
  type Vec,
  DEG,
  add,
  apply,
  centroid,
  compose,
  dist,
  distanceToLine,
  dot,
  midpoint,
  orientedAngle,
  polar,
  reflection,
  rotation,
  scale,
  signedArea2,
  sub,
  toDegrees,
  translation,
  unit,
  vec,
} from '@/lib/geometry/core';
import {
  type FactKind,
  type Facts,
  type Solution,
  type Triangle,
  candidates,
  congruent,
  measure,
  similarityRatio,
  solve,
} from '@/lib/geometry/congruence';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { type Board, type View, useBoard } from '../shared/board';
import { INK, SIDES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, inset, overflow, sideLabel, useSyncedPoints, viewAround } from './shared';

/**
 * Keep three facts about a triangle and drag its corners: the board only
 * allows positions that keep the facts true. Five choices leave the triangle
 * free only to slide, turn and flip; SSA lets it jump between two shapes;
 * AAA lets it grow and shrink.
 */

type Measure = 'a' | 'b' | 'c' | 'A' | 'B' | 'C';
type Values = Record<'a' | 'b' | 'c' | 'A' | 'B', number>;

const KINDS: { value: FactKind; label: string }[] = [
  { value: 'SSS', label: 'SSS' },
  { value: 'SAS', label: 'SAS' },
  { value: 'ASA', label: 'ASA' },
  { value: 'AAS', label: 'AAS' },
  { value: 'SSA', label: 'SSA' },
  { value: 'RHS', label: 'RHS' },
  { value: 'AAA', label: 'AAA' },
];

const DESCRIPTION: Record<FactKind, string> = {
  SSS: 'three sides',
  SAS: 'two sides and the angle between them',
  ASA: 'two angles and the side between them',
  AAS: 'two angles and a side that is not between them',
  SSA: 'an angle, the side next to it, and the side opposite it',
  RHS: 'a right angle, the hypotenuse and one other side',
  AAA: 'three angles',
};

/** Which of the six measurements each choice keeps. */
const KEPT: Record<FactKind, Measure[]> = {
  SSS: ['a', 'b', 'c'],
  SAS: ['b', 'A', 'c'],
  ASA: ['A', 'c', 'B'],
  AAS: ['A', 'B', 'a'],
  SSA: ['A', 'b', 'a'],
  RHS: ['C', 'c', 'b'],
  AAA: ['A', 'B', 'C'],
};

/** The sliders for each choice (RHS: C is fixed at 90°; AAA: C is whatever A and B leave). */
const SLIDERS: Record<FactKind, (keyof Values)[]> = {
  SSS: ['a', 'b', 'c'],
  SAS: ['b', 'A', 'c'],
  ASA: ['A', 'c', 'B'],
  AAS: ['A', 'B', 'a'],
  SSA: ['A', 'b', 'a'],
  RHS: ['c', 'b'],
  AAA: ['A', 'B'],
};

/** One triangle (a ≈ 4.17, b ≈ 3.35, c = 4.4, A ≈ 63°, B ≈ 46°) supplies most defaults. */
const BASE_VALUES: Values = { a: 4.2, b: 3.4, c: 4.4, A: 63, B: 46 };
const DEFAULTS: Record<FactKind, Values> = {
  SSS: BASE_VALUES,
  SAS: BASE_VALUES,
  ASA: BASE_VALUES,
  AAS: BASE_VALUES,
  SSA: { ...BASE_VALUES, A: 35, b: 4.6, a: 3.2 },
  RHS: { ...BASE_VALUES, c: 4.4, b: 2.6 },
  AAA: BASE_VALUES,
};

const SIDE_NAMES: Record<'a' | 'b' | 'c', string> = { a: 'BC', b: 'CA', c: 'AB' };
const SIDE_COLOUR: Record<'a' | 'b' | 'c', string> = { a: SIDES[0], b: SIDES[1], c: SIDES[2] };
const SIDE_TONE: Record<'a' | 'b' | 'c', AccentColor> = { a: 'cyan', b: 'rose', c: 'amber' };

function toFacts(kind: FactKind, v: Values): Facts {
  switch (kind) {
    case 'SSS':
      return { kind, a: v.a, b: v.b, c: v.c };
    case 'SAS':
      return { kind, b: v.b, A: v.A * DEG, c: v.c };
    case 'ASA':
      return { kind, A: v.A * DEG, c: v.c, B: v.B * DEG };
    case 'AAS':
      return { kind, A: v.A * DEG, B: v.B * DEG, a: v.a };
    case 'SSA':
      return { kind, A: v.A * DEG, b: v.b, a: v.a };
    case 'AAA':
      return { kind, A: v.A * DEG, B: v.B * DEG, C: (180 - v.A - v.B) * DEG };
    case 'RHS':
      return { kind, c: v.c, b: v.b };
  }
}

/** The size of the AAA triangle at scale 1: its side c, in units. */
const AAA_BASE = 4;
/** Side c drawn for a failed attempt when no side is given. */
const NOMINAL_C = 3;

/** Where the reader may place things, and the starting positions of the copy and the live triangle. */
const VIEW: View = { xMin: -6.5, xMax: 6.5, yMin: -4.2, yMax: 4.2 };
const SAFE = inset(VIEW);
const HOME: Affine = translation(vec(-2.7, 0.1));
const START: Affine = compose(translation(vec(2.6, -0.4)), rotation(20 * DEG));

/** The longest side the board will draw, in units. */
const MAX_SIDE = 13;
const longestSide = (t: Triangle) => {
  const m = measure(t);
  return Math.max(m.a, m.b, m.c);
};
const scaleTri = (t: Triangle, k: number): Triangle => ({ A: scale(t.A, k), B: scale(t.B, k), C: scale(t.C, k) });
const corners = (t: Triangle): Vec[] => [t.A, t.B, t.C];

interface Pose {
  /** Where the triangle has been moved to: canonical position (less the anchor) → board. */
  m: Affine;
  /** SSA: which of the two triangles. */
  choice: number;
  /** AAA: the enlargement factor. */
  size: number;
}

interface Construction {
  circles: { c: Vec; r: number }[];
  rays: [Vec, Vec][];
  dashed: [Vec, Vec][];
  /** For a failed attempt: the points that could be placed. */
  points: { p: Vec; name: string }[];
}

/** The circles and rays that find the triangle, in canonical position (A at the origin, B along +x). */
function construction(f: Facts, live: Triangle | null): Construction {
  const A = vec(0, 0);
  const out: Construction = { circles: [], rays: [], dashed: [], points: [] };
  switch (f.kind) {
    case 'SSS': {
      const B = vec(f.c, 0);
      out.circles.push({ c: A, r: f.b }, { c: B, r: f.a });
      out.points.push({ p: A, name: 'A' }, { p: B, name: 'B' });
      break;
    }
    case 'SAS':
      out.rays.push([A, polar(1, f.A)], [A, vec(1, 0)]);
      break;
    case 'ASA':
    case 'AAS': {
      const c = f.kind === 'ASA' ? f.c : live ? live.B.x : NOMINAL_C;
      const B = vec(c, 0);
      out.rays.push([A, polar(1, f.A)], [B, add(B, polar(1, Math.PI - f.B))]);
      out.points.push({ p: A, name: 'A' }, { p: B, name: 'B' });
      break;
    }
    case 'SSA': {
      const C = polar(f.b, f.A);
      const foot = vec(C.x, 0);
      out.rays.push([A, vec(1, 0)]);
      out.circles.push({ c: C, r: f.a });
      out.dashed.push([C, foot]);
      if (foot.x < 0) out.dashed.push([A, foot]);
      out.points.push({ p: A, name: 'A' }, { p: C, name: 'C' });
      break;
    }
    case 'AAA': {
      out.rays.push([A, vec(1, 0)], [A, polar(1, f.A)]);
      const B = vec(AAA_BASE, 0);
      if (!live) out.rays.push([B, add(B, polar(1, Math.PI - f.B))]);
      out.points.push({ p: A, name: 'A' }, { p: B, name: 'B' });
      break;
    }
    case 'RHS': {
      const B = vec(f.c, 0);
      out.circles.push({ c: midpoint(A, B), r: f.c / 2 }, { c: A, r: f.b });
      out.points.push({ p: A, name: 'A' }, { p: B, name: 'B' });
      break;
    }
  }
  return out;
}

/** Why no triangle fits, in words. */
function whyNone(kind: FactKind, v: Values, s: Solution, h: number): string {
  if (s.kind !== 'none') return '';
  switch (kind) {
    case 'SSS': {
      const longest = (['a', 'b', 'c'] as const).reduce((p, q) => (v[q] > v[p] ? q : p));
      return `No triangle: side ${longest} is at least as long as the other two together, so the two circles never meet.`;
    }
    case 'ASA':
    case 'AAS':
      return `No triangle: angles A and B already add up to ${v.A + v.B}°, so the two rays never meet.`;
    case 'AAA':
      return `No triangle: A and B already make ${v.A + v.B}°, which leaves nothing for C.`;
    case 'SSA':
      return v.A >= 90
        ? 'No triangle: with an angle of 90° or more at A, side a must be longer than b to reach the ray.'
        : `No triangle: side a (${fmt(v.a, 1)}) is shorter than the distance from C to the ray (${fmt(h)}), so the circle never reaches it.`;
    case 'RHS':
      return 'No triangle: the side b must be shorter than the hypotenuse c, the longest side of a right-angled triangle.';
    default:
      return 'No triangle fits.';
  }
}

export function ThreeFacts() {
  const [kind, setKind] = useState<FactKind>('SSS');
  const [values, setValues] = useState<Record<FactKind, Values>>(DEFAULTS);
  const [pose, setPoseState] = useState<Pose>({ m: START, choice: 0, size: 1 });
  const poseRef = useRef(pose);
  const setPose = (next: Pose) => {
    poseRef.current = next;
    setPoseState(next);
  };

  const v = values[kind];
  const facts = toFacts(kind, v);
  const solution = solve(facts);

  // Canonical triangles (A at the origin, B along +x), and the point that the pose moves to the board.
  // Angles that nearly use up 180° give a triangle too long to draw: it is reported, not drawn.
  const solved = solution.kind === 'family' ? [scaleTri(solution.unit, AAA_BASE)] : candidates(solution);
  const longest = Math.max(0, ...solved.map(longestSide));
  const tooBig = longest > MAX_SIDE;
  const found = tooBig ? [] : candidates(solution);
  const familyBase = solution.kind === 'family' && !tooBig ? scaleTri(solution.unit, AAA_BASE) : null;
  const ghostCanon = familyBase ?? found[0] ?? null;
  const canonFor = (p: Pose): Triangle | null =>
    tooBig ? null : solution.kind === 'family' ? scaleTri(solution.unit, AAA_BASE * p.size) : found[Math.min(p.choice, found.length - 1)] ?? null;
  const build = construction(facts, canonFor(pose));
  const anchor: Vec = ghostCanon
    ? kind === 'SSA'
      ? midpoint(ghostCanon.A, ghostCanon.C)
      : centroid(ghostCanon.A, ghostCanon.B, ghostCanon.C)
    : build.points.length > 1
      ? midpoint(build.points[0].p, build.points[1].p)
      : vec(0, 0);
  const place = (m: Affine, p: Vec) => apply(m, sub(p, anchor));
  const placeTri = (m: Affine, t: Triangle): Triangle => ({ A: place(m, t.A), B: place(m, t.B), C: place(m, t.C) });
  const liveFor = (p: Pose) => {
    const t = canonFor(p);
    return t ? placeTri(p.m, t) : null;
  };

  const live = liveFor(pose);
  const ghost = ghostCanon ? placeTri(HOME, ghostCanon) : null;
  const choice = Math.min(pose.choice, Math.max(0, found.length - 1));
  const others = kind === 'SSA' ? found.filter((_, i) => i !== choice).map((t) => placeTri(pose.m, t)) : [];

  // Handles: the live triangle's corners, or the points a failed attempt could place.
  const attempt = build.points.map(({ p, name }) => ({ p: place(pose.m, p), name }));
  const handles: Record<'A' | 'B' | 'C', Vec> = live
    ? { A: live.A, B: live.B, C: live.C }
    : {
        A: attempt[0]?.p ?? vec(0, 0),
        B: attempt.find((q) => q.name === 'B')?.p ?? place(pose.m, vec(0, 0)),
        C: attempt.find((q) => q.name === 'C')?.p ?? place(pose.m, vec(0, 0)),
      };

  // SSA: how far C is from the ray that B must lie on, measured on the board.
  const rayDir = sub(apply(pose.m, vec(1, 0)), apply(pose.m, vec(0, 0)));
  const ssaA = place(pose.m, vec(0, 0));
  const ssaC = facts.kind === 'SSA' ? place(pose.m, polar(facts.b, facts.A)) : ssaA;
  const height = facts.kind === 'SSA' ? distanceToLine(ssaC, ssaA, add(ssaA, rayDir)) : NaN;

  const view = viewAround(VIEW, [...(live ? corners(live) : attempt.map((q) => q.p)), ...(ghost ? corners(ghost) : []), ...others.flatMap(corners)], 0.9);

  const constrain = (id: 'A' | 'B' | 'C', p: Vec, all: Record<'A' | 'B' | 'C', Vec>): Vec => {
    const current = poseRef.current;
    const now = liveFor(current);
    if (!now) return all[id];
    const accept = (next: Pose): Vec => {
      const t = liveFor(next);
      if (!t) return all[id];
      if (overflow(corners(t), SAFE) > Math.max(0, overflow(corners(now), SAFE)) + 1e-9) return all[id];
      setPose(next);
      return t[id];
    };
    if (kind === 'SSA' && id === 'B' && found.length > 0) {
      // B may only sit where the circle about C crosses the ray: jump to the nearer crossing.
      const spots = found.map((t) => place(current.m, t.B));
      let best = 0;
      spots.forEach((q, i) => {
        if (dist(q, p) < dist(spots[best], p)) best = i;
      });
      return accept({ ...current, choice: best });
    }
    if (kind === 'AAA' && id === 'B') {
      // B slides along its side: the triangle is enlarged from A, angles unchanged.
      const u = unit(sub(now.B, now.A));
      if (!u) return all[id];
      const size = Math.max(0.3, Math.min(2.2, dot(sub(p, now.A), u) / AAA_BASE));
      return accept({ ...current, size });
    }
    // Pull the corner like a rope: the corner goes where it is dragged and the rest swings behind it.
    const corner = now[id];
    const G = centroid(now.A, now.B, now.C);
    const r = dist(corner, G);
    const toward = unit(sub(p, G));
    const newG = toward ? sub(p, scale(toward, r)) : add(G, sub(p, corner));
    const turn = orientedAngle(sub(corner, G), sub(p, newG));
    const m = compose(translation(sub(newG, G)), compose(rotation(turn, G), current.m));
    return accept({ ...current, m });
  };

  const draw = (b: Board) => {
    b.grid(1);
    const map = (q: Vec) => place(pose.m, q);
    // The starting copy.
    if (ghost) {
      b.polygon(corners(ghost), { colour: 'rgba(148, 163, 184, 0.45)', width: 1.5, dash: [5, 5], fill: 'rgba(148, 163, 184, 0.06)' });
      b.text(centroid(ghost.A, ghost.B, ghost.C), 'start', { colour: INK.dim, align: 'center', dy: 4 });
    }
    // How the triangle is found: the circles and rays.
    for (const c of build.circles) b.circle(map(c.c), c.r, { colour: INK.construct, width: 1, dash: [3, 4] });
    for (const [from, through] of build.rays) b.ray(map(from), map(through), { colour: INK.construct, width: 1 });
    for (const [p, q] of build.dashed) b.segment(map(p), map(q), { colour: INK.construct, width: 1, dash: [2, 4] });
    // SSA: the other triangle that fits.
    for (const o of others) {
      b.polygon(corners(o), { colour: INK.other, width: 1.5, dash: [6, 4], fill: INK.otherSoft });
      b.point(o.B, INK.other, 4);
      b.text(o.B, 'B′', { colour: INK.other, dx: 6, dy: 16 });
    }
    if (!live) {
      for (const q of attempt) {
        b.point(q.p, INK.measured, 4);
        b.text(q.p, q.name, { colour: INK.text, dx: 8, dy: -10 });
      }
      if (facts.kind === 'SSA') sideLabel(b, attempt[0].p, attempt[1].p, add(attempt[0].p, rayDir), `b = ${fmt(facts.b)}`, SIDE_COLOUR.b);
      return;
    }
    const G = centroid(live.A, live.B, live.C);
    b.polygon(corners(live), { colour: 'none', fill: INK.accentSoft });
    const kept = KEPT[kind];
    const m6 = measure(live);
    const sideEnds: Record<'a' | 'b' | 'c', [Vec, Vec]> = { a: [live.B, live.C], b: [live.C, live.A], c: [live.A, live.B] };
    for (const s of ['a', 'b', 'c'] as const) {
      const [p, q] = sideEnds[s];
      if (kept.includes(s)) {
        b.segment(p, q, { colour: SIDE_COLOUR[s], width: 3.5 });
        sideLabel(b, p, q, G, `${s} = ${fmt(m6[s])}`, SIDE_COLOUR[s]);
      } else {
        b.segment(p, q, { colour: INK.measured, width: 1.5 });
      }
    }
    const angleArms: Record<'A' | 'B' | 'C', [Vec, Vec, Vec]> = { A: [live.A, live.B, live.C], B: [live.B, live.C, live.A], C: [live.C, live.A, live.B] };
    for (const a of ['A', 'B', 'C'] as const) {
      if (!kept.includes(a)) continue;
      const [vtx, p, q] = angleArms[a];
      b.angle(vtx, p, q, { colour: INK.angle, fill: true, radiusPx: 20, text: `${fmt(toDegrees(m6[a]), 1)}°` });
    }
    for (const id of ['A', 'B', 'C'] as const) b.handle(live[id], id);
  };

  const { ref, points, setPoints, bind } = useBoard<'A' | 'B' | 'C'>({
    view,
    initial: handles,
    constrain,
    draggable: () => live !== null,
    draw,
    deps: [kind, values, pose, view.xMin, view.xMax, view.yMin, view.yMax],
  });
  useSyncedPoints(points, setPoints, handles);

  // Readouts, measured from the two triangles on the board.
  const mLive = live ? measure(live) : null;
  const mGhost = ghost ? measure(ghost) : null;
  const same = mLive && mGhost ? congruent(mGhost, mLive, 1e-6) : false;
  const mirror = live && ghost ? Math.sign(signedArea2(live.A, live.B, live.C)) !== Math.sign(signedArea2(ghost.A, ghost.B, ghost.C)) : false;
  const ratio = mLive && mGhost && !same ? similarityRatio(mGhost, mLive, 1e-6) : null;
  const count = solution.kind === 'none' ? 'none' : solution.kind === 'family' ? 'every size' : String(solved.length);
  const kept = KEPT[kind];

  const setValue = (key: keyof Values, x: number) => setValues((all) => ({ ...all, [kind]: { ...all[kind], [key]: x } }));
  const chooseKind = (k: FactKind) => {
    setKind(k);
    setPose({ ...poseRef.current, choice: 0, size: 1 });
  };

  let verdict: React.ReactNode;
  if (tooBig)
    verdict = `The rays do meet, but ${fmt(longest, 0)} units away: too far to draw here. Angles A and B add up to ${v.A + v.B}°, which leaves only ${180 - v.A - v.B}° for C, so the two rays are nearly parallel.`;
  else if (!live) verdict = whyNone(kind, v, solution, height);
  else if (same && !mirror) verdict = <>Congruent to the starting copy: <strong>yes</strong>. All six measurements match; the triangle has only been moved.</>;
  else if (same) verdict = <>Congruent to the starting copy: <strong>yes</strong>, as a mirror image. All six measurements match; it has been flipped over.</>;
  else if (ratio !== null) verdict = <>Congruent to the starting copy: <strong>no</strong>. Same angles, but every side is {fmt(ratio)} times as long: similar, not congruent.</>;
  else verdict = <>Congruent to the starting copy: <strong>no</strong>. The same three facts, but a different triangle.</>;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={KINDS} value={kind} onValueChange={chooseKind} aria-label="Which three facts to keep" />
        <p className="text-sm text-muted-foreground">
          Keep {DESCRIPTION[kind]}. {kind === 'SSA' ? 'Drag B along its ray to jump between the triangles that fit; the other corners move the whole triangle.' : kind === 'AAA' ? 'Drag B along its side to grow or shrink the triangle; A and C move the whole of it.' : 'Drag any blue corner and see what the triangle is still free to do.'}
        </p>
      </DemoControls>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label={`Triangle ABC with ${DESCRIPTION[kind]} locked. Drag a corner, or focus the picture and use the arrow keys, with Space to pick the next corner. The triangle can only move in ways that keep the facts true.`}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          {SLIDERS[kind].map((key) =>
            key === 'A' || key === 'B' ? (
              <LabeledSlider
                key={key}
                label={`Angle ${key}`}
                value={v[key]}
                displayValue={`${v[key]}°`}
                min={5}
                max={170}
                step={1}
                tone="violet"
                onValueChange={(x) => setValue(key, x)}
              />
            ) : (
              <LabeledSlider
                key={key}
                label={`Side ${key} (${SIDE_NAMES[key]})${kind === 'RHS' && key === 'c' ? ', the hypotenuse' : ''}`}
                value={v[key]}
                displayValue={`${v[key].toFixed(1)} units`}
                min={key === 'a' && kind === 'SSA' ? 0.5 : 1}
                max={6}
                step={0.1}
                tone={SIDE_TONE[key]}
                onValueChange={(x) => setValue(key, x)}
              />
            ),
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => live && setPose({ ...poseRef.current, m: compose(reflection(centroid(live.A, live.B, live.C), add(centroid(live.A, live.B, live.C), vec(0, 1))), poseRef.current.m) })} disabled={!live}>
            Flip it over
          </ActionButton>
          {kind === 'SSA' && found.length === 2 && (
            <ActionButton onClick={() => setPose({ ...poseRef.current, choice: choice === 0 ? 1 : 0 })}>Jump to the other triangle</ActionButton>
          )}
          <ActionButton onClick={() => setPose({ m: START, choice: 0, size: 1 })}>Put it back</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-7">
          {(['a', 'b', 'c'] as const).map((s) => (
            <DemoStat key={s} value={mLive ? fmt(mLive[s]) : '—'} label={`side ${s}${kept.includes(s) ? ' (kept)' : ''}`} tone={kept.includes(s) ? SIDE_TONE[s] : 'blue'} />
          ))}
          {(['A', 'B', 'C'] as const).map((a) => (
            <DemoStat key={a} value={mLive ? `${fmt(toDegrees(mLive[a]), 1)}°` : '—'} label={`angle ${a}${kept.includes(a) ? ' (kept)' : ''}`} tone={kept.includes(a) ? 'violet' : 'blue'} />
          ))}
          <DemoStat value={count} label="triangles that fit" tone="emerald" />
        </div>
        <DemoCallout tone={live ? (same ? 'emerald' : 'amber') : 'rose'}>
          {verdict}
          {kind === 'SSA' && found.length === 2 && (
            <>
              {' '}
              Two triangles fit: the third side c is {fmt(measure(found[0]).c)} or {fmt(measure(found[1]).c)} units. C is {fmt(height)} units from the ray, and a = {fmt(v.a, 1)} is longer than that but shorter than b, so the circle crosses the ray twice. Make a longer than b, or shorter than {fmt(height)}.
            </>
          )}
          {kind === 'SSA' && found.length === 1 && (
            <> Only one triangle fits: a is at least as long as b, so the circle’s second crossing is behind A.</>
          )}
          {kind === 'AAA' && live && <> The third angle is forced to be 180° − A − B = {180 - v.A - v.B}°, so three angles are really only two facts, and they fix the shape but not the size.</>}
          {kind === 'RHS' && live && <> RHS is SSA with the angle a right angle, and the circle’s second crossing would need an angle of more than 90°, so only one triangle fits.</>}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>corners you drag</Key>
          <Key colour={SIDES[0]}>a (BC)</Key>
          <Key colour={SIDES[1]}>b (CA)</Key>
          <Key colour={SIDES[2]}>c (AB)</Key>
          <Key colour={INK.angle}>kept angles</Key>
          <Key colour={INK.construct} dashed>
            circles and rays that find it
          </Key>
          {kind === 'SSA' && <Key colour={INK.other} dashed>the other triangle</Key>}
          <Key colour="rgba(148, 163, 184, 0.6)" dashed>
            the starting copy
          </Key>
        </Legend>
        <DemoNote>
          Kept facts are drawn in colour and labelled; the other sides are thin and white. Every number is measured from the drawing (lengths in units, angles to a tenth of a degree), and “congruent” means all six measurements of the triangle match those of the starting copy, side for side.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
