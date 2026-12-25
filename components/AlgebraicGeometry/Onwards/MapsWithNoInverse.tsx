'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { jacobian, jacobian2, KELLER, KELLER_POINTS } from '@/lib/algebraic-geometry/keller';
import { evaluate } from '@/lib/algebraic-geometry/parametric';
import { compile, degree, isZero, poly, text } from '@/lib/algebraic-geometry/poly';
import { q, qtext, type Q } from '@/lib/algebraic-geometry/rational';
import { DemoCallout, Examples, INK, Key, Legend, PolyInput, usePoly } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';

const PAIRS: Record<string, [string, string]> = {
  'Bend and bend back': ['x + (y + x^2/2)^2/4', 'y + x^2/2'],
  'One shear': ['x + y^2/2', 'y'],
  Squaring: ['x^2 - y^2', '2x*y'],
  Fold: ['x^2', 'y'],
};
const NAMES = Object.keys(PAIRS);
const MAP = KELLER.map((s) => poly(s, 'xyz'));
const DET = text(jacobian(MAP), 'xyz');

export function MapsWithNoInverse() {
  const [mode, setMode] = useState<'plane' | 'space'>('plane');
  const u = usePoly(PAIRS[NAMES[0]][0], 'xy', { maxDegree: 8 });
  const v = usePoly(PAIRS[NAMES[0]][1], 'xy', { maxDegree: 8 });
  const [amount, setAmount] = useState(100);
  const [own, setOwn] = useState({ x: 2, y: -3, z: 26 });
  const det = useMemo(() => jacobian2(u.poly, v.poly), [u.poly, v.poly]);
  const F = useMemo(() => [compile(u.poly), compile(v.poly)], [u.poly, v.poly]);
  const constant = !isZero(det) && degree(det) === 0;
  const t = amount / 100;
  const mine: Q[] = [q(own.x, 2), q(own.y, 2), q(own.z, 4)];
  const rows = [...KELLER_POINTS.map((p) => ({ p, own: false })), { p: mine as [Q, Q, Q], own: true }];
  const said = (p: readonly Q[]) => `(${p.map(qtext).join(', ')})`;
  const target = said(MAP.map((f) => evaluate(f, KELLER_POINTS[0])));
  const hit = KELLER_POINTS.some((p) => said(p) === said(mine));
  return (
    <DemoFrame>
      {mode === 'plane' ? (
        <Plane
          window={{ cx: 0, cy: 0, span: 2.6 }}
          label="A square grid carried along by a polynomial map"
          deps={[F, t]}
          draw={(ctx, f) => {
            const at = (x: number, y: number): [number, number] => [f.x(x + (F[0](x, y) - x) * t), f.y(y + (F[1](x, y) - y) * t)];
            for (const way of [0, 1]) for (let k = -8; k <= 8; k++) {
              ctx.beginPath();
              for (let i = -60; i <= 60; i++) {
                const [a, b] = [k / 5, (i / 60) * 1.6];
                const p = way ? at(b, a) : at(a, b);
                if (i === -60) ctx.moveTo(...p);
                else ctx.lineTo(...p);
              }
              ctx.strokeStyle = way ? INK.other : INK.curve;
              ctx.globalAlpha = k ? 0.6 : 1;
              ctx.lineWidth = k ? 1.3 : 2.6;
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
            const o = at(0, 0);
            mark(ctx, o[0], o[1], 'disc', '#ffffff', 5);
          }}
        />
      ) : (
        <div className="space-y-4 p-4 text-sm" style={{ background: INK.background, color: '#e2e8f0' }}>
          <div className="space-y-1 overflow-x-auto whitespace-nowrap font-mono text-xs">
            {MAP.map((f, i) => <p key={i}><MathText>{`${'uvw'[i]} = ${text(f, 'xyz')}`}</MathText></p>)}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400"><tr><th className="py-1 pr-4 font-medium">(x, y, z)</th><th className="py-1 font-medium">goes to (u, v, w)</th></tr></thead>
              <tbody className="font-mono">
                {rows.map(({ p, own: o }, i) => {
                  const image = said(MAP.map((f) => evaluate(f, p)));
                  return (
                    <tr key={i} className="border-t border-white/15">
                      <td className="py-2 pr-4" style={{ color: o ? '#ffffff' : INK.curve }}>{said(p)}{o && <span className="ml-2 font-sans text-slate-400">yours</span>}</td>
                      <td className="py-2" style={{ color: image === target ? INK.found : '#e2e8f0' }}>{image}{image === target ? ' ●' : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <DemoControls>
        <OptionGroup aria-label="Which maps" options={[{ value: 'plane', label: 'Maps of the plane' }, { value: 'space', label: 'The map of space from 2026' }]} value={mode} onValueChange={setMode} />
        {mode === 'plane' ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <PolyInput state={u} label="First coordinate, u" suffix="= u" />
              <PolyInput state={v} label="Second coordinate, v" colour={INK.other} suffix="= v" />
            </div>
            <Examples items={NAMES.map((n) => ({ name: n, value: n }))} onPick={(n) => { u.setText(PAIRS[n][0]); v.setText(PAIRS[n][1]); }} />
            <LabeledSlider label="Carry the grid along" value={amount} min={0} max={100} displayValue={`${amount}%`} onValueChange={setAmount} />
            <DemoStat value={text(det, 'xy', { max: 6 })} label="Jacobian determinant" />
            <Legend>
              <Key colour={INK.curve}>upright lines of the grid</Key>
              <Key colour={INK.other}>level lines of the grid</Key>
            </Legend>
          </>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <LabeledSlider label="x" value={own.x} min={-8} max={8} displayValue={qtext(mine[0])} onValueChange={(x) => setOwn({ ...own, x })} />
              <LabeledSlider label="y" value={own.y} min={-8} max={8} displayValue={qtext(mine[1])} onValueChange={(y) => setOwn({ ...own, y })} />
              <LabeledSlider label="z" value={own.z} min={-40} max={40} displayValue={qtext(mine[2])} onValueChange={(z) => setOwn({ ...own, z })} />
            </div>
            <DemoStat value={DET} label="Jacobian determinant, multiplied out on this page" />
          </>
        )}
        <DemoCallout>
          {mode === 'space' ? (
            <p>
              <strong>Three points, one image.</strong> The determinant is {DET} everywhere, so the map never folds or flattens space. Yet three different points land on {target}, so it has no inverse. This page has just checked that with exact fractions. {hit ? 'Your point is one of the three.' : 'Use the sliders to look for the three points yourself.'}
            </p>
          ) : constant ? (
            <p>
              <strong>The determinant is the number {text(det, 'xy')}.</strong> Every small piece of the grid keeps the same area, up to that factor, and nothing is folded. Is the map then sure to have an inverse made of polynomials? For maps of the plane over the complex numbers, nobody knows.
            </p>
          ) : (
            <p>
              <strong>{isZero(det) ? 'The determinant is zero.' : 'The determinant changes from place to place.'}</strong> {isZero(det) ? 'The whole plane is squashed onto a curve.' : 'Over the complex numbers it must then be zero somewhere, and there the map folds or pinches the plane. Such a map cannot have an inverse made of polynomials.'}
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
