'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { makeBoard } from '@/components/Geometry/shared/board';
import {
  CURVE_FAMILIES,
  familyView,
  minGradientOnCurve,
  smoothPlaneCurveGenus,
  traceCurve,
  type CurveFamily,
  type CurveFamilyId,
} from '@/lib/hodge/plane-curves';
import { genus as meshGenus, genusMesh, sphereMesh, standardLoopPoints, type Mesh } from '@/lib/hodge/mesh';
import { SurfaceView, type SurfaceLoop } from '../shared/SurfaceView';
import { INK, SERIES, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, sci } from './format';

/**
 * One plane curve, two pictures. The real points of f(x, y) = 0, traced by marching squares, change
 * shape as the sliders move: ovals appear, merge and vanish, branches run off to infinity. The complex
 * points, completed at infinity, form a closed surface whose number of holes is fixed by the degree,
 * (d − 1)(d − 2)/2, as long as the curve is smooth. The surface drawn is a surface of that genus; its
 * genus is counted again from V − E + F of the mesh.
 */

/** Real ovals: a colour of their own, apart from the loop colours on the surface. */
const OVAL = SERIES[2];

const ORDER: CurveFamilyId[] = ['line', 'conic', 'cubic', 'quartic', 'quintic'];

const DEGREES = ORDER.map((id) => ({ value: id, label: `degree ${CURVE_FAMILIES[id].degree}` }));

type Params = Record<string, number>;

const initialParams = (fam: CurveFamily): Params => Object.fromEntries(fam.parameters.map((p) => [p.key, p.initial]));

/** Slider labels for each family's parameters. */
const PARAMETER_LABELS: Record<CurveFamilyId, Record<string, string>> = {
  line: { theta: 'direction θ of the normal', c: 'distance c from the origin' },
  conic: { a: 'half-width a', s: 's (positive: ellipse; zero: two lines; negative: hyperbola)' },
  cubic: { a: 'a', b: 'b' },
  quartic: { t: 't (shifts the product of the two ellipses up or down)' },
  quintic: { t: 't (shifts the product of the five lines up or down)' },
};

/** Parameter values where each family's curve is singular, as jump buttons. */
const SINGULAR_PRESETS: Record<CurveFamilyId, { label: string; params: Params }[]> = {
  line: [],
  conic: [{ label: 's = 0: two parallel lines', params: { s: 0 } }],
  cubic: [
    { label: 'a = −3, b = 2: a node', params: { a: -3, b: 2 } },
    { label: 'a = 0, b = 0: a cusp', params: { a: 0, b: 0 } },
  ],
  quartic: [
    { label: 't = −1', params: { t: -1 } },
    { label: 't = 0: the ellipses cross', params: { t: 0 } },
    { label: 't = 9/16', params: { t: 9 / 16 } },
  ],
  quintic: [
    { label: 't = −1', params: { t: -1 } },
    { label: 't = 0: the five lines', params: { t: 0 } },
    { label: 't = 1', params: { t: 1 } },
  ],
};

/** "+ 0.50x" style terms with typographic signs; the first term keeps a leading minus only. */
function signed(value: number, text: string, first = false): string {
  const v = fmt(Math.abs(value));
  if (first) return `${value < 0 ? '−' : ''}${v}${text}`;
  return ` ${value < 0 ? '−' : '+'} ${v}${text}`;
}

function equation(id: CurveFamilyId, p: Params): string {
  switch (id) {
    case 'line':
      return `${signed(Math.cos(p.theta), 'x', true)}${signed(Math.sin(p.theta), 'y')} = ${fmt(p.c)}`;
    case 'conic':
      return `x^2/${fmt(p.a * p.a)}${signed(p.s, 'y^2')} = 1`;
    case 'cubic':
      return `y^2 = x^3${signed(p.a, 'x')}${signed(p.b, '')}`;
    case 'quartic':
      return `(x^2/4 + y^2 − 1)(x^2 + y^2/4 − 1)${signed(p.t, '')} = 0`;
    case 'quintic':
      return `L_1 L_2 L_3 L_4 L_5${signed(p.t, '')} = 0`;
  }
}

const meshCache = new Map<number, Mesh>();

/** A closed surface with g holes: a sphere for g = 0, otherwise `genusMesh` at a resolution that keeps it quick. */
function surfaceOfGenus(g: number): Mesh {
  const cached = meshCache.get(g);
  if (cached) return cached;
  const mesh = g === 0 ? sphereMesh(3) : genusMesh(g, g >= 6 ? 12 : g >= 3 ? 16 : 20);
  meshCache.set(g, mesh);
  return mesh;
}

/** The standard loops a₁, b₁, … round the holes, in the module's loop colours. */
function holeLoops(g: number): SurfaceLoop[] {
  if (g === 0) return [];
  return standardLoopPoints(g, 64, 1.05).map((points, i) => ({
    points,
    colour: i % 2 === 0 ? INK.loopA : INK.loopB,
    width: 0.006,
  }));
}

function story(id: CurveFamilyId, degree: number, g: number | null, singular: boolean, ovals: number, branches: number): string {
  if (singular)
    return 'Singular: here the curve crosses itself, comes to a sharp point or shrinks to an isolated point, so the complex surface is pinched and the genus formula, which is for smooth curves, does not apply. Move the slider a little either way and it comes back.';
  const real =
    ovals === 0 && branches === 0
      ? 'no real points at all'
      : [ovals ? `${ovals} closed oval${ovals === 1 ? '' : 's'}` : '', branches ? `${branches} branch${branches === 1 ? '' : 'es'} running off to infinity` : '']
          .filter(Boolean)
          .join(' and ');
  const holes = g === 0 ? 'a sphere, with no holes' : `a surface with ${g} hole${g === 1 ? '' : 's'}`;
  const extra =
    id === 'quartic' && ovals === 0
      ? ' The real picture is empty, yet the complex curve is still there, all of it.'
      : id === 'conic'
        ? ' Ellipse or hyperbola, the complex conic is the same sphere: the two branches of a hyperbola join up through the points at infinity.'
        : '';
  return `The real points: ${real}. The complex points of every smooth curve of degree ${degree}: ${holes}.${extra}`;
}

export function EquationsMakeShapes() {
  const [id, setId] = useState<CurveFamilyId>('cubic');
  const [params, setParams] = useState<Record<CurveFamilyId, Params>>(
    () => Object.fromEntries(ORDER.map((k) => [k, initialParams(CURVE_FAMILIES[k])])) as Record<CurveFamilyId, Params>,
  );
  const fam = CURVE_FAMILIES[id];
  const p = params[id];

  const f = useMemo(() => fam.curve(p), [fam, p]);
  const view = useMemo(() => familyView(fam, p), [fam, p]);
  const trace = useMemo(() => traceCurve(f, view, 220), [f, view]);
  const minGrad = useMemo(() => minGradientOnCurve(f, trace), [f, trace]);
  const singular = fam.singular(p);
  const formulaGenus = smoothPlaneCurveGenus(fam.degree) ?? 0;
  const mesh = useMemo(() => surfaceOfGenus(formulaGenus), [formulaGenus]);
  const loops = useMemo(() => holeLoops(formulaGenus), [formulaGenus]);
  const countedGenus = meshGenus(mesh);

  const setParam = (key: string, value: number, step: number, min: number) => {
    const snapped = Math.round((min + Math.round((value - min) / step) * step) * 1e9) / 1e9;
    setParams((old) => ({ ...old, [id]: { ...old[id], [key]: snapped } }));
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, view);
      b.grid(0.5);
      b.axes(1);
      trace.polylines.forEach((line) => {
        const pts = line.points.map(([x, y]) => ({ x, y }));
        b.path(pts, { colour: singular ? INK.measured : line.closed ? OVAL : INK.accent, width: 2.5 });
      });
      b.text({ x: b.visible.xMin, y: b.visible.yMax }, equation(id, p), { colour: INK.text, dx: 8, dy: 14 });
      if (trace.polylines.length === 0)
        b.text({ x: 0, y: 0 }, 'no real points', { colour: INK.dim, align: 'center', dy: -10 });
      if (singular) b.text({ x: b.visible.xMin, y: b.visible.yMin }, 'singular curve', { colour: INK.coexact, dx: 8, dy: -10 });
    },
    [trace, singular, id, p, fam, view],
  );

  const presets = SINGULAR_PRESETS[id];

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-2">
        <div className="bg-card">
          <div className="px-3 pt-2 text-xs text-muted-foreground">The real points, (x, y) in ℝ²</div>
          <canvas
            ref={ref}
            className="h-[340px] w-full"
            aria-label={`The real points of the curve ${equation(id, p)}: ${trace.ovals} closed ovals and ${trace.branches} branches in view.`}
          />
        </div>
        <div className="bg-card">
          <div className="px-3 pt-2 text-xs text-muted-foreground">
            The complex points, completed at infinity: a surface with {formulaGenus} hole{formulaGenus === 1 ? '' : 's'} (drag to turn)
          </div>
          <SurfaceView
            mesh={mesh}
            loops={loops}
            autoRotate
            height={340}
            ariaLabel={`A closed surface with ${formulaGenus} holes, the shape of every smooth complex plane curve of degree ${fam.degree}.`}
          />
        </div>
      </div>
      <DemoControls>
        <OptionGroup options={DEGREES} value={id} onValueChange={setId} aria-label="Degree of the curve" />
        <div className="grid gap-4 sm:grid-cols-2">
          {fam.parameters.map((q) => (
            <LabeledSlider
              key={`${id}-${q.key}`}
              label={PARAMETER_LABELS[id][q.key]}
              value={p[q.key]}
              min={q.min}
              max={q.max}
              step={q.step}
              onValueChange={(v) => setParam(q.key, v, q.step, q.min)}
              displayValue={q.key === 'theta' ? `${fmt((p[q.key] * 180) / Math.PI, 1)}°` : fmt(p[q.key], q.step < 0.01 ? 4 : 2)}
            />
          ))}
        </div>
        {presets.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Singular values:</span>
            {presets.map((preset) => (
              <ActionButton
                key={preset.label}
                onClick={() => setParams((old) => ({ ...old, [id]: { ...old[id], ...preset.params } }))}
              >
                {preset.label}
              </ActionButton>
            ))}
            <ActionButton onClick={() => setParams((old) => ({ ...old, [id]: initialParams(fam) }))}>Reset</ActionButton>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat label="degree d" value={String(fam.degree)} />
          <DemoStat
            label="genus from (d − 1)(d − 2)/2"
            value={singular ? '—' : String(formulaGenus)}
            tone="amber"
          />
          <DemoStat
            label={`genus from V − E + F = ${mesh.vertexCount} − ${mesh.edgeCount} + ${mesh.faceCount}`}
            value={singular ? '—' : String(countedGenus)}
            tone="amber"
          />
          <DemoStat label="real ovals (closed loops)" value={singular ? '—' : String(trace.ovals)} />
          <DemoStat label="branches to infinity" value={singular ? '—' : String(trace.branches)} />
          <DemoStat
            label="smallest |∇f| on the real curve"
            value={minGrad === null ? '—' : sci(minGrad, 2)}
            alarming={singular || (minGrad !== null && minGrad < 0.05)}
          />
        </div>
        <DemoCallout tone={singular ? 'rose' : 'cyan'}>
          {story(id, fam.degree, formulaGenus, singular, trace.ovals, trace.branches)}
        </DemoCallout>
        {id === 'quintic' && (
          <p className="text-xs text-muted-foreground">
            <MathText>{'L_1, …, L_5'}</MathText> are the lines through the five sides of a regular pentagon, each written as
            x cos θ + y sin θ − 1.
          </p>
        )}
        <Legend>
          <Key colour={OVAL}>closed ovals</Key>
          <Key colour={INK.accent}>branches leaving the picture</Key>
          {formulaGenus > 0 && <Key colour={INK.loopA}>loops round the tubes of the surface</Key>}
          {formulaGenus > 0 && <Key colour={INK.loopB}>loops round its holes</Key>}
        </Legend>
        <DemoNote>
          The real picture is traced on a 220 × 220 grid, so an oval smaller than a grid cell is missed; ovals and branches are
          counted from the traced pieces. The surface is a picture of the right shape, a closed surface with g holes, not the
          curve itself, which lives in ℂ² and so in four real dimensions. Its genus is counted afresh from the mesh, independently
          of the formula. The smallest |∇f| comes from the traced points only: it can miss a singular point with no real curve
          through it nearby, but the singular values listed are exact.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
