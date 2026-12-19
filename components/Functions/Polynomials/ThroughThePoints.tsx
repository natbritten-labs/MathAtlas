'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { polyText, show } from '@/lib/functions/format';
import type { Point } from '@/lib/functions/formula';
import { degree, interpolant, interpolate } from '@/lib/functions/polynomials';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const START: Point[] = [
  [-4, 1],
  [-2, 3],
  [0, -1],
  [2, 2],
  [4, 0],
];
const SPARE = [1, -1, 3, -3, 5, -5, 0.5, -0.5, 1.5, -1.5, 2.5, -2.5, 3.5, -3.5, 4.5, -4.5];
const MOST = 8;
const bump = (x: number) => 1 / (1 + x * x);
const even = (n: number): Point[] => Array.from({ length: n }, (_, i) => -5 + (10 * i) / (n - 1)).map((x) => [x, bump(x)]);
const crowded = (n: number): Point[] => Array.from({ length: n }, (_, i) => -5 * Math.cos(((2 * i + 1) * Math.PI) / (2 * n))).map((x) => [x, bump(x)]);

/** Exactly one polynomial of low enough degree passes through any points, which is not always good news. */
export function ThroughThePoints() {
  const [mode, setMode] = useState<'own' | 'even' | 'crowded'>('own');
  const [own, setOwn] = useState<Point[]>(START);
  const [n, setN] = useState(11);
  const points = useMemo(() => (mode === 'own' ? own : mode === 'even' ? even(n) : crowded(n)), [mode, own, n]);
  const f = useMemo(() => interpolant(points), [points]);
  const coefs = useMemo(() => interpolate(own).map((c) => Number(c.toFixed(10))), [own]);
  const worst = useMemo(() => {
    let at = 0;
    for (let i = 0; i <= 2000; i++) at = Math.max(at, Math.abs(f(i / 200 - 5) - bump(i / 200 - 5)));
    return at;
  }, [f]);
  const move = (i: number, x: number, y: number) => {
    // Two points with one x would need two heights at once, so keep a little space between them.
    if (own.some((p, j) => j !== i && Math.abs(p[0] - x) < 0.25)) x = own[i][0];
    setOwn(own.map((p, j) => (j === i ? [x, y] : p)));
  };
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-5.5, 5.5]} y={mode === 'own' ? [-6, 6] : [-1, 2]} label="A polynomial through a set of points">
          {(s) => (
            <>
              {mode !== 'own' && <Curve f={bump} s={s} colour={INK.ghost} dash="6 4" width={2} />}
              <Curve f={f} s={s} width={2.6} />
              {mode === 'own' ? own.map((p, i) => <Handle key={i} s={s} x={p[0]} y={p[1]} step={0.25} r={6} colour={INK.data} onMove={(x, y) => move(i, x, y)} label={`Point ${i + 1}`} />) : <Dots points={points} s={s} r={4} />}
            </>
          )}
        </Plot>
        {mode !== 'own' && (
          <Key
            items={[
              { colour: INK.ghost, label: 'the true curve, 1/(1 + x²)', dashed: true },
              { colour: INK.f, label: 'the polynomial through the dots' },
            ]}
          />
        )}
      </Stage>
      <DemoControls>
        <OptionGroup
          aria-label="Which points"
          options={[
            { value: 'own', label: 'Your own points' },
            { value: 'even', label: 'Evenly spaced on a curve' },
            { value: 'crowded', label: 'Crowded near the ends' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'own' ? (
          <div className="flex flex-wrap gap-2">
            <ActionButton
              onClick={() => {
                const x = SPARE.find((v) => own.every((p) => Math.abs(p[0] - v) >= 0.25));
                if (x !== undefined) setOwn([...own, [x, 0]]);
              }}
              disabled={own.length >= MOST}
            >
              Add a point
            </ActionButton>
            <ActionButton onClick={() => setOwn(own.slice(0, -1))} disabled={own.length <= 2}>
              Remove one
            </ActionButton>
            <ActionButton onClick={() => setOwn(START)}>Reset</ActionButton>
          </div>
        ) : (
          <LabeledSlider label="Number of points" value={n} min={5} max={25} step={2} displayValue={n} onValueChange={setN} />
        )}
        <DemoCallout>
          {mode === 'own'
            ? `${own.length} points, and one polynomial of degree ${degree(coefs)} through them: y = ${polyText(coefs, 3)}.`
            : `With ${n} points the polynomial hits every dot, and strays from the true curve by up to ${show(worst, 3)} in between. ${mode === 'even' ? 'Adding evenly spaced points makes it worse: the misses near the ends grow without limit.' : 'With the dots crowded towards the ends, more points do mean a better match.'}`}
        </DemoCallout>
        <DemoNote>{mode === 'own' ? 'Drag any white point. The coefficients are rounded to three figures.' : 'Both the curve and the trouble with it are from a paper Carl Runge published in 1901.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
