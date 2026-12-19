'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { inverseOn, oneToOne, preimages } from '@/lib/functions/inverse';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot, Rule } from '../shared/Plot';
import { FormulaField, Key, Stage, useFormula } from '../shared/ui';

const N = 400;

/** Swap inputs with outputs by mirroring in y = x, and see when the mirror image is still a function. */
export function MirrorInverse() {
  const formula = useFormula('x^2');
  const [ends, setEnds] = useState<[number, number]>([-2, 2]);
  const [x, setX] = useState(1.5);
  const [lo, hi] = ends;
  const f = formula.f;
  const way = useMemo(() => oneToOne(f, lo, hi), [f, lo, hi]);
  const inverse = useMemo(() => (way ? inverseOn(f, lo, hi) : null), [way, f, lo, hi]);
  const flipped = useMemo(() => Array.from({ length: N + 1 }, (_, i) => lo + ((hi - lo) * i) / N).map((t) => [f(t), t] as const), [f, lo, hi]);
  /** The mirror image in pieces, since a formula can have gaps and poles. */
  const pieces = useMemo(() => {
    const out: (readonly [number, number])[][] = [[]];
    for (const p of flipped) {
      const last = out[out.length - 1];
      const prev = last[last.length - 1];
      if (!Number.isFinite(p[0]) || Math.abs(p[0]) > 30) {
        if (last.length) out.push([]);
      } else if (prev && Math.abs(prev[0] - p[0]) > 5) out.push([p]);
      else last.push(p);
    }
    return out.filter((s) => s.length > 1);
  }, [flipped]);
  const at = Math.min(hi, Math.max(lo, x));
  const y = f(at);
  const sources = useMemo(() => (Number.isFinite(y) ? preimages(f, y, lo, hi) : []), [f, y, lo, hi]);
  const setLo = (v: number) => setEnds([Math.min(v, hi - 0.25), hi]);
  const setHi = (v: number) => setEnds([lo, Math.max(v, lo + 0.25)]);
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-5, 5]} y={[-5, 5]} height={(w) => Math.min(440, Math.max(290, w * 0.82))} label={`${formula.text} and its mirror image in the line y = x`}>
          {(s) => (
            <>
              <Curve f={(t) => t} s={s} colour={INK.ghost} dash="5 5" width={1.4} />
              <Curve f={f} s={s} width={1.4} opacity={0.35} />
              <Curve f={f} s={s} from={lo} to={hi} width={2.8} />
              {pieces.map((p, i) => (
                <path key={i} clipPath={s.clip} d={p.map(([px, py], j) => `${j ? 'L' : 'M'}${s.x(px).toFixed(2)},${s.y(py).toFixed(2)}`).join('')} fill="none" stroke={way ? INK.g : INK.bad} strokeWidth={2.8} strokeDasharray={way ? undefined : '3 4'} />
              ))}
              {Number.isFinite(y) && (
                <>
                  {!way && sources.length > 1 && <Rule s={s} x={y} colour={INK.bad} />}
                  <line clipPath={s.clip} x1={s.x(at)} y1={s.y(y)} x2={s.x(y)} y2={s.y(at)} stroke={INK.ghost} strokeWidth={1.2} />
                  <Dots points={[[at, y]]} s={s} colour={INK.output} r={5} />
                  <Dots points={(way ? [at] : sources.slice(0, 50)).map((t) => [y, t] as const)} s={s} colour={way ? INK.g : INK.bad} r={5} />
                </>
              )}
              <Handle s={s} x={lo} y={-4.6} lock="x" step={0.25} r={6} colour={INK.f} onMove={setLo} label="Left end of the domain" />
              <Handle s={s} x={hi} y={-4.6} lock="x" step={0.25} r={6} colour={INK.f} onMove={setHi} label="Right end of the domain" />
              <line x1={s.x(lo)} x2={s.x(hi)} y1={s.y(-4.6)} y2={s.y(-4.6)} stroke={INK.f} strokeWidth={3} opacity={0.6} pointerEvents="none" />
              <Handle s={s} x={at} y={0} lock="x" step={0.25} r={6} onMove={(v) => setX(v)} label="Input x" />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.f, label: 'f on the domain you chose' },
            { colour: way ? INK.g : INK.bad, label: way ? 'its inverse' : 'mirror image, not a function', dashed: !way },
          ]}
        />
      </Stage>
      <DemoControls>
        <FormulaField formula={formula} label="A function to run backwards" presets={['x^2', 'x^3', '2x - 1', '1/x', 'sin(x)', '2^x']} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setEnds([0, 3])}>Keep 0 to 3 only</ActionButton>
          <ActionButton onClick={() => setEnds([-5, 5])}>Everything on the chart</ActionButton>
        </div>
        <DemoCallout tone={way ? undefined : 'rose'}>
          {way && inverse
            ? `From x = ${show(lo)} to ${show(hi)} the graph only ${way}, so every output comes from exactly one input and there is an inverse. f(${show(at)}) = ${show(y)}, and the inverse takes ${show(y)} back to ${show(inverse(y))}.`
            : !Number.isFinite(y)
              ? `The formula has no value at ${show(at)}, so this domain has a gap in it. Move the orange ends to avoid the gap.`
              : sources.length > 1
                ? `The output ${show(y)} comes from ${sources.length > 50 ? 'a whole stretch of' : sources.length} inputs here: ${sources.slice(0, 5).map((t) => show(t, 3)).join(', ')}${sources.length > 5 ? ' and more' : ''}. Going backwards there is no telling which, so there is no inverse. Move the orange ends closer until the graph only rises or only falls.`
                : `The graph does not simply rise or fall all the way from ${show(lo)} to ${show(hi)}, so some outputs come from more than one input or the domain has a gap in it. Try other values of x, or bring the orange ends closer.`}
        </DemoCallout>
        <DemoNote>The yellow dot chooses an input; the two orange dots at the bottom set where the domain starts and ends. Whether the graph rises or falls throughout is checked at six hundred points.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
