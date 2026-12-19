'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { plus, polyText, show, superscript, times } from '@/lib/functions/format';
import { evalPoly, fromRoots } from '@/lib/functions/polynomials';
import { INK } from '../shared/palette';
import { Curve, Handle, Plot } from '../shared/Plot';
import { Stage } from '../shared/ui';

const MOST = 6;
const bracket = (r: number) => (r === 0 ? 'x' : `(x${plus(-r)})`);

/** Distinct roots with how many of the dots sit on each. */
function gather(roots: readonly number[]) {
  const seen = new Map<number, number>();
  for (const r of [...roots].sort((a, b) => a - b)) seen.set(r, (seen.get(r) ?? 0) + 1);
  return [...seen].map(([x, times]) => ({ x, times }));
}

/** Build a polynomial by placing its roots. Put two together and the graph touches instead of crossing. */
export function RootDragger() {
  const [roots, setRoots] = useState<number[]>([-3, 0, 2]);
  const [lead, setLead] = useState(1);
  const p = useMemo(() => fromRoots(roots, lead), [roots, lead]);
  const f = useMemo(() => (x: number) => roots.reduce((y, r) => y * (x - r), lead), [roots, lead]);
  const tall = useMemo(() => {
    const [lo, hi] = [Math.min(...roots) - 0.5, Math.max(...roots) + 0.5];
    let top = 1;
    for (let i = 0; i <= 200; i++) top = Math.max(top, Math.abs(evalPoly(p, lo + ((hi - lo) * i) / 200)));
    return top * 1.35;
  }, [roots, p]);
  const groups = gather(roots);
  const repeated = groups.filter((g) => g.times > 1);
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-5, 5]} y={[-tall, tall]} left={48} label={`The polynomial ${polyText(p)}`}>
          {(s) => (
            <>
              <Curve f={f} s={s} width={2.8} />
              {roots.map((r, i) => (
                <Handle key={i} s={s} x={r} y={0} lock="x" step={0.5} colour={INK.output} r={7} onMove={(x) => setRoots(roots.map((q, j) => (j === i ? x : q)))} label={`Root ${i + 1}`} />
              ))}
              {repeated.map((g) => (
                <text key={g.x} x={s.x(g.x)} y={s.y(0) + 28} textAnchor="middle" fontSize={12} fill={INK.output}>
                  ×{g.times}
                </text>
              ))}
            </>
          )}
        </Plot>
        <div className="mt-2 space-y-1 px-1 font-mono text-sm" style={{ color: INK.f }}>
          <p>
            y = {times(lead, '')}
            {groups.map((g) => `${bracket(g.x)}${g.times > 1 ? superscript(g.times) : ''}`).join('')}
          </p>
          <p className="opacity-80">= {polyText(p)}</p>
        </div>
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setRoots([...roots, 4])} disabled={roots.length >= MOST}>
            Add a root
          </ActionButton>
          <ActionButton onClick={() => setRoots(roots.slice(0, -1))} disabled={roots.length <= 1}>
            Remove one
          </ActionButton>
          <ActionButton onClick={() => setRoots([-2, -2, 2])}>A double root</ActionButton>
          <ActionButton onClick={() => setRoots([0, 0, 0])}>A triple root</ActionButton>
        </div>
        <LabeledSlider label="Leading coefficient" value={lead} min={-3} max={3} step={0.5} displayValue={show(lead)} onValueChange={(v) => setLead(v === 0 ? (lead > 0 ? -0.5 : 0.5) : v)} />
        <DemoCallout>
          {repeated.length === 0
            ? `${roots.length === 1 ? 'The one root appears once, so the graph goes straight through the axis there. Add another' : `Each of the ${roots.length} roots appears once, so the graph goes straight through the axis at every one. Slide two green dots together`} to see what changes.`
            : repeated
                .map((g) =>
                  g.times % 2 === 0
                    ? `At x = ${show(g.x)} there are ${g.times} equal factors. An even power is never negative, so the graph touches the axis and turns back.`
                    : `At x = ${show(g.x)} there are ${g.times} equal factors. An odd power changes sign, so the graph still crosses, but it flattens out first.`,
                )
                .join(' ')}
        </DemoCallout>
        <DemoNote>The vertical scale adjusts itself so the humps fit. Coefficients are rounded.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
