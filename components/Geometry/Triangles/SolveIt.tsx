'use client';

import React, { useState } from 'react';
import { type Vec, DEG, add, polar, toDegrees, vec } from '@/lib/geometry/core';
import type { Measures } from '@/lib/geometry/congruence';
import { type Given, type GivenKind, place, solveTriangle } from '@/lib/geometry/solve';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type Board, makeBoard } from '../shared/board';
import { INK, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, sideLabel } from '../Similarity/shared';
import { SsaChart } from './SsaChart';

/**
 * Choose which three facts are known, set them, and watch the triangle being
 * solved: the known parts in colour, the found parts in emerald, every step
 * written out. SSA shows how many triangles fit, and draws both when there
 * are two. A preset puts two surveyors on a river bank.
 */

type Mode = GivenKind | 'river';
type Key6 = keyof Measures;
type Values = Partial<Record<Key6, number>>;

const MODES: { value: Mode; label: string }[] = [
  { value: 'SSS', label: 'SSS' },
  { value: 'SAS', label: 'SAS' },
  { value: 'ASA', label: 'ASA' },
  { value: 'AAS', label: 'AAS' },
  { value: 'SSA', label: 'SSA' },
  { value: 'river', label: 'Tree across a river' },
];

const DESCRIPTION: Record<Mode, string> = {
  SSS: 'three sides',
  SAS: 'two sides and the angle between them',
  ASA: 'two angles and the side between them',
  AAS: 'two angles and a side that is not between them',
  SSA: 'an angle, the side next to it and the side opposite it',
  river:
    'two surveyors, A and B, stand on one bank and sight a tree on the far bank, measuring the angle each sightline makes with their baseline (it starts at 500 m apart, with angles of 62° and 71°). How far is the tree from each of them, and from the bank?',
};

const KNOWN: Record<Mode, Key6[]> = {
  SSS: ['a', 'b', 'c'],
  SAS: ['b', 'A', 'c'],
  ASA: ['A', 'c', 'B'],
  AAS: ['A', 'B', 'a'],
  SSA: ['A', 'b', 'a'],
  river: ['A', 'c', 'B'],
};

const DEFAULTS: Record<Mode, Values> = {
  SSS: { a: 5, b: 6, c: 7 },
  SAS: { b: 5, A: 50, c: 7 },
  ASA: { A: 40, c: 6, B: 65 },
  AAS: { A: 40, B: 65, a: 5 },
  SSA: { A: 30, b: 6, a: 4 },
  river: { A: 62, c: 500, B: 71 },
};

const SIDE_NAMES: Record<'a' | 'b' | 'c', string> = { a: 'BC', b: 'CA', c: 'AB' };
const SIDE_MAX = 8;

function toGiven(mode: Mode, v: Values): Given {
  const r = (k: Key6) => (v[k] ?? 0) * DEG;
  const s = (k: Key6) => v[k] ?? 0;
  switch (mode) {
    case 'SSS':
      return { kind: 'SSS', a: s('a'), b: s('b'), c: s('c') };
    case 'SAS':
      return { kind: 'SAS', b: s('b'), A: r('A'), c: s('c') };
    case 'ASA':
    case 'river':
      return { kind: 'ASA', A: r('A'), c: s('c'), B: r('B') };
    case 'AAS':
      return { kind: 'AAS', A: r('A'), B: r('B'), a: s('a') };
    case 'SSA':
      return { kind: 'SSA', A: r('A'), b: s('b'), a: s('a') };
  }
}

const isAngle = (k: Key6) => k === 'A' || k === 'B' || k === 'C';

/** The smallest square-ish view round some points, with a margin for labels. */
function fit(points: readonly Vec[]) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-6);
  const m = size * 0.18;
  return { xMin: Math.min(...xs) - m, xMax: Math.max(...xs) + m, yMin: Math.min(...ys) - m, yMax: Math.max(...ys) + m };
}

function drawTree(b: Board, p: Vec) {
  const [x, y] = b.toScreen(p);
  const { ctx } = b;
  ctx.save();
  ctx.fillStyle = '#92400e';
  ctx.fillRect(x - 2, y - 4, 4, 12);
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(x, y - 12, 10, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

export function SolveIt() {
  const [mode, setMode] = useState<Mode>('AAS');
  const [values, setValues] = useState<Record<Mode, Values>>(DEFAULTS);
  const [choice, setChoice] = useState(0);

  const v = values[mode];
  const given = toGiven(mode, v);
  const river = mode === 'river';
  const unit = river ? 'm' : 'units';
  const digits = river ? 1 : 2;
  const outcome = solveTriangle(given, { unit, sideDigits: digits });
  const sols = outcome.kind === 'solved' ? outcome.solutions : [];
  const pick = Math.min(choice, Math.max(0, sols.length - 1));
  const sol = sols[pick] ?? null;
  const ghost = sols.length === 2 ? sols[1 - pick] : null;
  const known = KNOWN[mode];
  const L = (x: number) => `${fmt(x, digits)} ${unit}`;

  const ref = useCanvas(
    (ctx, width, height) => {
      if (sol) {
        const T = place(sol.m);
        const G = ghost ? place(ghost.m) : null;
        const pts = [T.A, T.B, T.C, ...(G ? [G.B] : [])];
        if (river) pts.push(vec(T.C.x, 0));
        const b = makeBoard(ctx, width, height, fit(pts));
        b.grid(river ? 100 : 1);
        if (river) {
          // The river between the baseline's bank and the far bank through the tree.
          const vis = b.visible;
          b.polygon(
            [vec(vis.xMin, 0), vec(vis.xMax, 0), vec(vis.xMax, T.C.y), vec(vis.xMin, T.C.y)],
            { colour: 'none', fill: 'rgba(56, 189, 248, 0.12)' },
          );
          b.segment(vec(vis.xMin, 0), vec(vis.xMax, 0), { colour: 'rgba(56, 189, 248, 0.5)', width: 1.5 });
          b.segment(vec(vis.xMin, T.C.y), vec(vis.xMax, T.C.y), { colour: 'rgba(56, 189, 248, 0.5)', width: 1.5 });
          b.segment(T.C, vec(T.C.x, 0), { colour: INK.result, width: 2, dash: [6, 4] });
          b.angle(vec(T.C.x, 0), T.A, T.C, { colour: INK.result, radiusPx: 10 });
          b.text(vec(T.C.x, T.C.y / 2), `${fmt(sol.height, 1)} m`, { colour: INK.result, dx: 8 });
        }
        if (mode === 'SSA') {
          b.ray(T.A, vec(1, 0), { colour: INK.construct, width: 1 });
          b.circle(T.C, sol.m.a, { colour: INK.construct, width: 1, dash: [3, 4] });
        }
        if (G) {
          b.polygon([G.A, G.B, G.C], { colour: 'rgba(148, 163, 184, 0.6)', width: 1.5, dash: [6, 5], fill: 'rgba(148, 163, 184, 0.06)' });
          b.point(G.B, INK.dim, 4);
          b.text(G.B, 'B′', { colour: INK.dim, dx: 4, dy: 18 });
        }
        const centre = { x: (T.A.x + T.B.x + T.C.x) / 3, y: (T.A.y + T.B.y + T.C.y) / 3 };
        b.polygon([T.A, T.B, T.C], { colour: 'none', fill: INK.accentSoft });
        const ends: Record<'a' | 'b' | 'c', [Vec, Vec]> = { a: [T.B, T.C], b: [T.C, T.A], c: [T.A, T.B] };
        for (const s of ['a', 'b', 'c'] as const) {
          const k = known.includes(s);
          const [p, q] = ends[s];
          b.segment(p, q, { colour: k ? INK.accent : INK.result, width: 3.5 });
          sideLabel(b, p, q, centre, `${s} = ${fmt(sol.m[s], digits)}${river ? ' m' : ''}`, k ? INK.accent : INK.result);
        }
        const arms: Record<'A' | 'B' | 'C', [Vec, Vec, Vec]> = { A: [T.A, T.B, T.C], B: [T.B, T.C, T.A], C: [T.C, T.A, T.B] };
        for (const id of ['A', 'B', 'C'] as const) {
          const k = known.includes(id);
          const [vtx, p, q] = arms[id];
          b.angle(vtx, p, q, { colour: k ? INK.angle : INK.result, fill: true, radiusPx: 20, text: `${fmt(toDegrees(sol.m[id]), 1)}°`, right: false });
        }
        if (river) drawTree(b, T.C);
        for (const [p, name, dx, dy] of [
          [T.A, river ? 'A (surveyor)' : 'A', -12, 18],
          [T.B, river ? 'B (surveyor)' : 'B', 6, 18],
          [T.C, river ? 'C (tree)' : 'C', 10, -12],
        ] as const) {
          b.point(p, INK.measured, 4);
          b.text(p, name, { colour: INK.text, dx, dy, align: dx < 0 ? 'right' : 'left' });
        }
        return;
      }
      // No triangle: draw the attempt that fails.
      const g = given;
      if (g.kind === 'SSS') {
        const B = vec(g.c, 0);
        const b = makeBoard(ctx, width, height, fit([vec(-g.b, -g.b), vec(g.b, g.b), vec(g.c + g.a, g.a), vec(g.c - g.a, -g.a)]));
        b.segment(vec(0, 0), B, { colour: INK.accent, width: 3.5 });
        b.circle(vec(0, 0), g.b, { colour: INK.construct, width: 1.25, dash: [4, 4] });
        b.circle(B, g.a, { colour: INK.construct, width: 1.25, dash: [4, 4] });
        b.text(vec(g.c / 2, 0), 'the circles for b and a never cross', { colour: INK.sine, align: 'center', dy: 22 });
      } else if (g.kind === 'SSA') {
        const C = polar(g.b, g.A);
        const b = makeBoard(ctx, width, height, fit([vec(0, 0), C, add(C, vec(g.a, g.a)), add(C, vec(-g.a, -g.a)), vec(Math.max(g.b, 2), 0)]));
        b.ray(vec(0, 0), vec(1, 0), { colour: INK.construct, width: 1.25 });
        b.segment(vec(0, 0), C, { colour: INK.accent, width: 3.5 });
        b.circle(C, g.a, { colour: INK.construct, width: 1.25, dash: [4, 4] });
        b.segment(C, vec(C.x, 0), { colour: INK.sine, width: 1.5, dash: [2, 4] });
        b.point(C, INK.measured, 4);
        b.text(C, 'C', { colour: INK.text, dx: 8, dy: -10 });
        b.text(vec(0, 0), 'A', { colour: INK.text, dx: -14, dy: 16 });
        b.text(vec(Math.max(0, C.x), 0), 'a cannot reach the arm', { colour: INK.sine, align: 'center', dy: 22 });
      } else if (g.kind === 'ASA' || g.kind === 'AAS') {
        // Two angles that reach 180°: rays from the ends of a base that never meet.
        const base = g.kind === 'ASA' ? g.c : 4;
        const B = vec(base, 0);
        const b = makeBoard(ctx, width, height, fit([vec(-base * 0.3, -base * 0.3), vec(base * 1.3, base * 0.9)]));
        b.segment(vec(0, 0), B, { colour: g.kind === 'ASA' ? INK.accent : INK.construct, width: 3 });
        b.ray(vec(0, 0), polar(1, g.A), { colour: INK.angle, width: 1.5 });
        b.ray(B, add(B, polar(1, Math.PI - g.B)), { colour: INK.angle, width: 1.5 });
        b.text(vec(base / 2, 0), 'the rays never meet above AB', { colour: INK.sine, align: 'center', dy: 22 });
      }
    },
    [mode, values, pick],
  );

  const setValue = (k: Key6, x: number) => setValues((all) => ({ ...all, [mode]: { ...all[mode], [k]: x } }));
  const chooseMode = (m: Mode) => {
    setMode(m);
    setChoice(0);
  };

  const s = sol ? (sol.m.a + sol.m.b + sol.m.c) / 2 : NaN;
  const area = river ? 'm²' : 'square units';
  const givenText = known
    .map((k) => (isAngle(k) ? `${k} = ${v[k]}°` : `${k} = ${fmt(v[k] ?? NaN, river ? 0 : 1)} ${unit}`))
    .join(', ');

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={MODES} value={mode} onValueChange={chooseMode} aria-label="What is known" />
        <p className="text-sm text-muted-foreground">{river ? `The surveyors’ problem: ${DESCRIPTION.river}` : `Known: ${DESCRIPTION[mode]}. Set them with the sliders.`}</p>
      </DemoControls>
      <canvas
        ref={ref}
        className="h-[340px] w-full"
        aria-label={sol ? `The triangle solved from ${givenText}: sides ${L(sol.m.a)}, ${L(sol.m.b)}, ${L(sol.m.c)}; angles ${fmt(toDegrees(sol.m.A), 1)}, ${fmt(toDegrees(sol.m.B), 1)} and ${fmt(toDegrees(sol.m.C), 1)} degrees.` : `No triangle has ${givenText}.`}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          {known.map((k) =>
            isAngle(k) ? (
              <LabeledSlider
                key={k}
                label={river ? `Angle ${k}, sighted from the baseline` : `Angle ${k}`}
                value={v[k] ?? 0}
                displayValue={`${v[k]}°`}
                min={river ? 10 : 5}
                max={river ? 120 : 170}
                step={1}
                tone="violet"
                onValueChange={(x) => setValue(k, x)}
              />
            ) : (
              <LabeledSlider
                key={k}
                label={river ? 'Baseline AB' : `Side ${k} (${SIDE_NAMES[k as 'a' | 'b' | 'c']})`}
                value={v[k] ?? 0}
                displayValue={river ? `${v[k]} m` : `${(v[k] ?? 0).toFixed(1)} units`}
                min={river ? 100 : mode === 'SSA' && k === 'a' ? 0.5 : 1}
                max={river ? 1000 : SIDE_MAX}
                step={river ? 10 : 0.1}
                tone="blue"
                onValueChange={(x) => setValue(k, x)}
              />
            ),
          )}
        </div>
        {mode === 'SSA' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <DemoStat value={String(sols.length)} label="triangles that fit" tone="emerald" />
              {sols.length === 2 && (
                <OptionGroup
                  options={sols.map((t, i) => ({ value: i, label: `B = ${fmt(toDegrees(t.m.B), 1)}°` }))}
                  value={pick}
                  onValueChange={setChoice}
                  aria-label="Which of the two triangles to show"
                />
              )}
            </div>
            <SsaChart A={(v.A ?? 0) * DEG} b={v.b ?? 0} a={v.a ?? 0} max={SIDE_MAX} />
          </div>
        )}
        {outcome.kind === 'none' ? (
          <DemoCallout tone="rose">No triangle: {outcome.message}</DemoCallout>
        ) : (
          sol && (
            <DemoCallout tone="emerald">
              <p className="mb-2">
                Given {givenText}.{sols.length === 2 ? ` Two triangles fit; this is the one with B = ${fmt(toDegrees(sol.m.B), 1)}°, and the other is drawn faintly.` : ''}
              </p>
              <ol className="list-decimal space-y-1 pl-5">
                {sol.steps.map((step, i) => (
                  <li key={i}>{step.text}</li>
                ))}
              </ol>
            </DemoCallout>
          )
        )}
        {river && sol && (
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={L(sol.m.b)} label="tree to surveyor A (b)" tone="emerald" />
            <DemoStat value={L(sol.m.a)} label="tree to surveyor B (a)" tone="emerald" />
            <DemoStat value={L(sol.height)} label="tree to the near bank: b sin A" tone="emerald" />
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={sol ? L(s) : '—'} label="half the perimeter, s" tone="blue" />
          <DemoStat value={sol ? fmt(sol.heron, digits) : '—'} label={`area by Heron, √(s(s − a)(s − b)(s − c)) (${area})`} tone="amber" />
          <DemoStat value={sol ? fmt(sol.halfAbSinC, digits) : '—'} label={`area as ½ab sin C (${area})`} tone="teal" />
        </div>
        <Legend>
          <Key colour={INK.accent}>given sides</Key>
          <Key colour={INK.angle}>given angles</Key>
          <Key colour={INK.result}>found</Key>
          {mode === 'SSA' && (
            <Key colour={INK.construct} dashed>
              circle of radius a about C
            </Key>
          )}
          {ghost && (
            <Key colour="rgba(148, 163, 184, 0.6)" dashed>
              the other triangle
            </Key>
          )}
        </Legend>
        <DemoNote>
          The triangle is drawn from the solved numbers with A at the left and B along the base. Angles are rounded to a tenth of a degree and lengths to {river ? 'a tenth of a metre' : 'two decimal places'}; the steps keep full precision and round only what they print. Heron’s formula uses only the sides and ½ab sin C uses an angle, so their agreement is a check.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
