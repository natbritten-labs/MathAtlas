'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { compose, ordersAgree } from '@/lib/functions/compose';
import { show } from '@/lib/functions/format';
import type { Point } from '@/lib/functions/formula';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot, Polyline } from '../shared/Plot';
import { FormulaField, Key, Stage, useFormula } from '../shared/ui';

/** Follow one input through two functions, using the line y = x to carry an output back to the input axis. */
export function ChainTracer() {
  const f = useFormula('x^2');
  const g = useFormula('x - 2');
  const [order, setOrder] = useState<'fg' | 'gf'>('fg');
  const [x, setX] = useState(3.5);
  const inner = order === 'fg' ? g : f;
  const outer = order === 'fg' ? f : g;
  const chain = useMemo(() => compose(outer.f, inner.f), [outer.f, inner.f]);
  const u = inner.f(x);
  const v = outer.f(u);
  const agree = useMemo(() => ordersAgree(f.f, g.f, -6, 6), [f.f, g.f]);
  const trail: Point[] = [[x, 0], [x, u], [u, u], [u, v], [x, v]];
  const [iName, oName] = order === 'fg' ? ['g', 'f'] : ['f', 'g'];
  const colours = { f: INK.f, g: INK.g };
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-6, 6]} y={[-6, 6]} height={(w) => Math.min(420, Math.max(290, w * 0.8))} label={`Tracing ${oName} of ${iName} of x`}>
          {(s) => (
            <>
              <Curve f={(t) => t} s={s} colour={INK.ghost} dash="5 5" width={1.4} />
              <Curve f={chain} s={s} colour={INK.fit} width={5} opacity={0.45} />
              <Curve f={g.f} s={s} colour={INK.g} width={2} />
              <Curve f={f.f} s={s} colour={INK.f} width={2} />
              {Number.isFinite(u) && <Polyline points={Number.isFinite(v) ? trail : trail.slice(0, 3)} s={s} colour={INK.input} width={1.8} dash="4 3" />}
              {Number.isFinite(u) && <Dots points={[[x, u]]} s={s} colour={colours[iName as 'f' | 'g']} r={5} />}
              {Number.isFinite(v) && (
                <>
                  <Dots points={[[u, v]]} s={s} colour={colours[oName as 'f' | 'g']} r={5} />
                  <Dots points={[[x, v]]} s={s} colour={INK.output} r={6} />
                </>
              )}
              <Handle s={s} x={x} y={0} lock="x" step={0.25} onMove={(t) => setX(t)} label="Input x" />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.f, label: 'f' },
            { colour: INK.g, label: 'g' },
            { colour: INK.fit, label: `${oName}(${iName}(x)), the two in a row` },
          ]}
        />
      </Stage>
      <DemoControls>
        <OptionGroup
          aria-label="Order"
          options={[
            { value: 'fg', label: 'g first: f(g(x))' },
            { value: 'gf', label: 'f first: g(f(x))' },
          ]}
          value={order}
          onValueChange={setOrder}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormulaField formula={f} label="The function f" name="f(x)" presets={['x^2', '2x + 1', 'sqrt(x)', '1/x']} />
          <FormulaField formula={g} label="The function g" name="g(x)" presets={['x - 2', 'x/2', '|x|', 'sin(x)']} />
        </div>
        <DemoCallout>
          {Number.isFinite(u)
            ? `Start with ${show(x)}. ${iName} turns it into ${show(u)}${Number.isFinite(v) ? `, and ${oName} turns that into ${show(v)}.` : `, which ${oName} cannot accept, so the chain breaks and there is no result.`}`
            : `${iName} has no value at ${show(x)}, so the chain cannot start.`}{' '}
          {agree.compared === 0
            ? 'There is no input here that works in both orders.'
            : agree.same === agree.compared
              ? 'On every input checked, doing them in the other order gives the same answer.'
              : 'In the other order the answer is generally different.'}
        </DemoCallout>
        <DemoNote>The dashed trail goes up to the first curve, across to the grey line y = x, where a height becomes the next input, and on to the second curve.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
