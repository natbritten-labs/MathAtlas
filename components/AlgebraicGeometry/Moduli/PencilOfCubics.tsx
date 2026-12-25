'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { compile, degree, equal, isZero, sub, scale, coefficient, terms, type Poly } from '@/lib/algebraic-geometry/poly';
import { asNumbers } from '@/lib/algebraic-geometry/ninePoints';
import { pinches, singularMembers } from '@/lib/algebraic-geometry/pencil';
import { qdiv, qzero } from '@/lib/algebraic-geometry/rational';
import { DemoCallout, Examples, INK, Key, Legend, listing, PolyInput, usePoly, useSimLoop, words } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';
import { inkLevel } from '../shared/level';

const PAIRS: Record<string, [string, string]> = {
  'Two sets of lines': ['x^3 - x', 'y^3 - y'],
  'A loop comes and goes': ['y^2 - x^3 + 3x', '1/2*x - 2'],
  'Moving a constant': ['y^2 - x^3 + 3x', '1'],
  'Hesse’s pencil': ['x^3 + y^3 + 1', 'x*y'],
};
const NAMES = Object.keys(PAIRS);
const check = (p: Poly) => (isZero(p) ? 'Type something other than zero.' : degree(p) > 3 ? 'Keep the degree at 3 or less.' : null);
/** Is one equation just a multiple of the other? */
function same(f: Poly, g: Poly) {
  const t = terms(f)[0];
  const c = coefficient(g, t.e);
  return !qzero(c) && equal(g, scale(f, qdiv(c, t.c))) && isZero(sub(scale(f, qdiv(c, t.c)), g));
}

export function PencilOfCubics() {
  const f = usePoly(PAIRS[NAMES[0]][0], 'xy', { maxDegree: 3, check });
  const g = usePoly(PAIRS[NAMES[0]][1], 'xy', { maxDegree: 3, check });
  const [angle, setAngle] = useState(28);
  const [run, setRun] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const twins = same(f.poly, g.poly);
  const flat = degree(f.poly) < 3 && degree(g.poly) < 3;
  const report = useMemo(() => (twins || flat ? null : singularMembers(f.poly, g.poly)), [f.poly, g.poly, twins, flat]);
  const fns = useMemo(() => {
    const size = (p: Poly) => Math.max(...asNumbers(p).map(Math.abs)) || 1;
    // one common scale, so that the angles of the members stay the exact ones
    const k = Math.max(size(f.poly), size(g.poly));
    const [a, b] = [compile(f.poly), compile(g.poly)];
    return [(x: number, y: number) => a(x, y) / k, (x: number, y: number) => b(x, y) / k];
  }, [f.poly, g.poly]);
  useSimLoop((dt) => setAngle((v) => (v + dt * 11) % 180), run, box);
  const real = report && !report.every ? report.real : [];
  const hit = real.find((r) => Math.min(Math.abs(r.angle - angle), 180 - Math.abs(r.angle - angle)) < 0.02);
  const bad = useMemo(() => (hit ? pinches(f.poly, g.poly, hit.angle) : []), [hit, f.poly, g.poly]);
  const kinds = [...new Set(bad.map((b) => ({ crossing: 'a crossing', isolated: 'an isolated point', cusp: 'a cusp' })[b.kind]))];
  return (
    <DemoFrame>
      <div ref={box}>
        <Plane
          window={{ cx: 0, cy: 0, span: 2.7 }}
          label={`One member of a family of cubics${hit ? ', and it is singular' : ''}`}
          deps={[fns, angle, bad]}
          draw={(ctx, fr) => {
            const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
            inkLevel(ctx, fr, fns[0], INK.guide, { width: 1.2, cell: 6, dash: [4, 4] });
            inkLevel(ctx, fr, fns[1], INK.other, { width: 1.2, cell: 6, dash: [4, 4], alpha: 0.7 });
            inkLevel(ctx, fr, (x, y) => c * fns[0](x, y) + s * fns[1](x, y), INK.curve, { width: 3, cell: 3 });
            for (const p of bad) mark(ctx, fr.x(p.x), fr.y(p.y), p.kind === 'isolated' ? 'disc' : 'ring', INK.singular, p.kind === 'isolated' ? 6 : 10);
          }}
        />
        <div className="relative h-9 border-t" style={{ background: INK.background }} aria-hidden>
          {real.map((r) => (
            <span key={r.angle} className="absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-rose-400" style={{ left: `calc(1rem + (100% - 2rem) * ${r.angle / 180})`, width: 1 + Math.min(r.times, 6) }} />
          ))}
          <span className="absolute top-1/2 h-6 w-1 -translate-x-1/2 -translate-y-1/2 rounded bg-white" style={{ left: `calc(1rem + (100% - 2rem) * ${angle / 180})` }} />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Travel through the family" value={Math.round(angle) % 180} min={0} max={179} displayValue={`${Math.round(angle) % 180}°`} onValueChange={(v) => { setRun(false); setAngle(v); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRun((r) => !r)}>{run ? 'Stop' : 'Travel'}</ActionButton>
          <ActionButton
            disabled={!real.length}
            onClick={() => {
              setRun(false);
              setAngle((real.find((r) => r.angle > angle + 0.03) ?? real[0]).angle);
            }}
          >
            Next singular curve
          </ActionButton>
        </div>
        <Examples label="Families" items={NAMES.map((n) => ({ name: n, value: n }))} onPick={(n) => { f.setText(PAIRS[n][0]); g.setText(PAIRS[n][1]); setAngle(28); }} />
        <div className="grid gap-3 sm:grid-cols-2">
          <PolyInput state={f} label="First cubic, F" colour="#cbd5e1" suffix="= F" />
          <PolyInput state={g} label="Second cubic, G" colour={INK.other} suffix="= G" />
        </div>
        {report && !report.every && (
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={real.length} label="real singular members" />
            <DemoStat value={real.reduce((n, r) => n + r.times, 0)} label="their share of the twelve" />
            <DemoStat value={report.complex} label="share of the complex ones" />
          </div>
        )}
        <Legend>
          <Key colour={INK.curve}>the curve cos θ · F + sin θ · G = 0</Key>
          <Key colour={INK.guide} dashed>F = 0</Key>
          <Key colour={INK.other} dashed>G = 0</Key>
          <Key colour={INK.singular} dot>singular point, or a singular member on the bar</Key>
        </Legend>
        <DemoCallout>
          {twins ? (
            <p><strong>Not a family.</strong> F and G are the same curve. Change one of them.</p>
          ) : flat || !report ? (
            <p><strong>One of the two must have degree 3.</strong> Otherwise every member contains the line at infinity.</p>
          ) : report.every ? (
            <p><strong>Every member is singular.</strong> F and G share a piece or a singular point, so the whole family has it too.</p>
          ) : hit ? (
            <p>
              <strong>A singular member{hit.times > 1 ? `, counted ${words(hit.times, 'time')}` : ''}.</strong> {bad.length ? `It has ${listing(kinds)}${bad.length > 1 ? ` (${words(bad.length, 'singular point')})` : ''} in the plane.` : 'Its singular points are complex or at infinity, or lie outside the area searched.'} Just before and just after, the real curve has a different shape. That is the only way the shape can change.
            </p>
          ) : (
            <p>
              <strong>Twelve, always.</strong> Whatever two cubics you start from, the family has twelve singular members, counted with multiplicity and with complex ones included, unless every member is singular. The rose bars show the real ones. Between two bars, the real curve in the projective plane bends but never changes its type.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
