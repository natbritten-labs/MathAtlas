'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { searchPoints, smallestWholePoint, tangentChain, toDecimal, trichotomy, type RationalPoint } from '@/lib/fermat/curves';
import { shortBig } from '@/lib/fermat/text';
import { Board, Ink, Key, PixelSvg, linear, pathThrough, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const CASES = [
  { id: 'none', n: 2, D: 3, label: 'x² + y² = 3', note: 'No rational point at all, and remainders modulo 3 prove it. A curve of genus 0 has none or infinitely many.' },
  { id: 'circle', n: 2, D: 5, label: 'x² + y² = 5', note: 'One point, such as (1, 2), and a line can be swept from it to find infinitely many.' },
  { id: 'nine', n: 3, D: 9, label: 'x³ + y³ = 9', note: 'Start at (2, 1). The tangent there meets the curve once more, at a rational point, and the step can be repeated. The points never come back to where they started, so there are infinitely many. Look how fast the numbers grow.' },
  { id: 'one', n: 3, D: 1, label: 'x³ + y³ = 1', note: 'Also genus 1, but the tangents at the two known points lead nowhere new. Euler’s theorem on cubes says that (1, 0) and (0, 1) are all there is.' },
  { id: 'seventeen', n: 4, D: 17, label: 'x⁴ + y⁴ = 17', note: 'Genus 3. Faltings’s theorem says the list is finite, and it does not say how long it is or when to stop looking. In 2001 Victor Flynn and Joseph Wetherell proved that (1, 2), (2, 1) and their mirror images are the whole list.' },
  { id: 'fermat', n: 4, D: 1, label: 'x⁴ + y⁴ = 1', note: 'Genus 3 again. Finite, says Faltings. Only the trivial points, says Fermat. The first statement does not give the second.' },
] as const;
type Id = (typeof CASES)[number]['id'];

/** The three kinds of curve, sorted by genus, with their rational points. */
export function GenusAndPoints() {
  const [id, setId] = useState<Id>('nine');
  const [steps, setSteps] = useState(3);
  const c = CASES.find((k) => k.id === id)!;
  const { genus, verdict } = trichotomy(c.n);
  const chain = useMemo<RationalPoint[]>(() => {
    const start = c.n === 3 ? smallestWholePoint(3, c.D) : null;
    // Begin with the larger coordinate first: (2, 1) rather than (1, 2).
    return start ? tangentChain({ u: start.v, v: start.u, w: start.w }, 6) : [];
  }, [c]);
  const found = useMemo(() => searchPoints(c.n, c.D, 30), [c]);
  const shown = c.n === 3 && chain.length > 1 ? chain.slice(0, steps) : [];
  const even = c.n % 2 === 0;
  const span = even ? c.D ** (1 / c.n) * 1.25 : c.D === 1 ? 2 : 4;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(360, w * 0.9)} label={`The curve ${c.label} with its known rational points.`}>
          {(w, h) => {
            const s = Math.min(w, h) - 12;
            const X = linear(-span, span, (w - s) / 2, (w + s) / 2);
            const Y = linear(-span, span, (h + s) / 2, (h - s) / 2);
            const curve: [number, number][] = [];
            if (even)
              for (let i = 0; i <= 240; i++) {
                const t = (i / 240) * 2 * Math.PI;
                const [a, b] = [Math.cos(t), Math.sin(t)];
                const r = c.D ** (1 / c.n);
                curve.push([X(Math.sign(a) * r * Math.abs(a) ** (2 / c.n)), Y(Math.sign(b) * r * Math.abs(b) ** (2 / c.n))]);
              }
            else
              for (let i = 0; i <= 600; i++) {
                const v = -span + (2 * span * i) / 600;
                const y = Math.cbrt(c.D - v ** 3);
                curve.push([X(v), Math.abs(y) <= span * 1.02 ? Y(y) : NaN]);
              }
            const dots = found.flatMap((p) => {
              const [a, b] = toDecimal(p);
              const signs: [number, number][] = even ? [[a, b], [-a, b], [a, -b], [-a, -b]] : [[a, b]];
              return signs;
            });
            return (
              <>
                <line x1={X(-span)} x2={X(span)} y1={Y(0)} y2={Y(0)} stroke={INK.axis} />
                <line x1={X(0)} x2={X(0)} y1={Y(-span)} y2={Y(span)} stroke={INK.axis} />
                <path d={pathThrough(curve)} stroke={INK.z} strokeWidth={2.2} fill="none" />
                {shown.slice(0, -1).map((p, i) => {
                  const [a, b] = toDecimal(p);
                  const [a2, b2] = toDecimal(shown[i + 1]);
                  return <line key={i} x1={X(a)} y1={Y(b)} x2={X(a2)} y2={Y(b2)} stroke={INK.picked} strokeOpacity={0.7} strokeDasharray="5 4" />;
                })}
                {dots.map(([a, b], i) => <circle key={`d${i}`} cx={X(a)} cy={Y(b)} r={3.6} fill={INK.data} />)}
                {shown.map((p, i) => {
                  const [a, b] = toDecimal(p);
                  if (Math.abs(a) > span || Math.abs(b) > span) return null;
                  return (
                    <g key={`c${i}`}>
                      <circle cx={X(a)} cy={Y(b)} r={6} fill={INK.picked} />
                      <text x={X(a) + 9} y={Y(b) - 6} fontSize={12} fill={INK.picked}>{i + 1}</text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.data, even ? 'rational points with denominator up to 30' : 'rational points with x, y ≥ 0 and denominator up to 30'], ...(shown.length ? [[INK.picked, 'reached by tangents'] as const] : [])]} />
        {shown.length > 0 && (
          <ol className="space-y-1 font-mono text-xs">
            {shown.map((p, i) => (
              <li key={i} className="[overflow-wrap:anywhere]">
                <Ink c={INK.picked}>{i + 1}.</Ink> x = <Ink c={INK.x}>{shortBig(p.u, 20)}</Ink> / {shortBig(p.w, 20)}, y = <Ink c={INK.y}>{shortBig(p.v, 20)}</Ink> / {shortBig(p.w, 20)}
              </li>
            ))}
          </ol>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Curve" options={CASES.map((k) => ({ value: k.id, label: k.label }))} value={id} onValueChange={(v) => setId(v as Id)} />
        <LabeledSlider label="Tangent steps" value={Math.min(steps, 6)} min={1} max={6} onValueChange={setSteps} disabled={chain.length < 2} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={genus} label={`genus, for degree ${c.n}`} />
          <DemoStat className="[&>div:first-child]:whitespace-normal [&>div:first-child]:text-base" value={verdict} label="rational points, by genus" tone="violet" />
        </div>
        <DemoCallout tone={genus === 0 ? 'amber' : genus === 1 ? 'emerald' : 'violet'}>{c.note}</DemoCallout>
        <DemoNote>
          Every point shown satisfies x{superscript(c.n)} + y{superscript(c.n)} = {c.D} exactly. The statement by genus is a theorem: classical for genus 0 and 1, and Faltings’s for genus 2 and more.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
