'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { alexanderFromSeifert, alexanderMatrix, alexanderPolynomial, formatAlexander } from '@/lib/knots/alexander';
import { arcsOf } from '@/lib/knots/arcs';
import { diagramCurves } from '@/lib/knots/curves';
import { componentCount } from '@/lib/knots/diagram';
import { projectCurves } from '@/lib/knots/project';
import { seifert } from '@/lib/knots/seifert';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { Knot } from '../shared/Knot';
import { useProjection } from '../shared/useProjection';
import { COLOURS } from '../shared/palette';

/**
 * Δ(t) two ways, live from whatever the camera sees: Fox calculus on the Wirtinger presentation (one
 * row per crossing, one column per arc, any minor) and det(V − tVᵀ) from the Seifert matrix of the
 * same diagram. Pull the knot and the matrix changes size; the polynomial does not.
 */

const KNOTS = ['3_1', '4_1', '5_1', '5_2', '6_1', '6_2', '7_4', '8_19'] as const;
const MAX_SHOWN = 10;
const MAX_COMPUTED = 40;

/** An entry of the Fox matrix, e.g. "1 − t". */
function entry(p: readonly bigint[]): string {
  const terms: string[] = [];
  p.forEach((c, k) => {
    if (c === BigInt(0)) return;
    const n = Number(c);
    const mag = Math.abs(n);
    const body = k === 0 ? String(mag) : `${mag === 1 ? '' : mag}t${k > 1 ? '²³⁴'[k - 2] ?? `^${k}` : ''}`;
    terms.push(terms.length === 0 ? (n < 0 ? `−${body}` : body) : n < 0 ? ` − ${body}` : ` + ${body}`);
  });
  return terms.join('') || '0';
}

export function AlexanderTwoWays() {
  const [id, setId] = useState<(typeof KNOTS)[number]>('5_2');
  const [relax, setRelax] = useState(true);
  const curves = useMemo(() => diagramCurves(diagramOf(findKnot(id)!)), [id]);
  const { projection, update, setProjection } = useProjection(curves);
  // A new curve starts from the straight-on view, even before the viewer reports one.
  useEffect(() => {
    try {
      setProjection(projectCurves(curves));
    } catch {
      // Degenerate view: keep the last diagram until the viewer reports a new one.
    }
  }, [curves, setProjection]);
  const [range, setRange] = useState<[number, number] | null>(null);
  const d = projection.diagram;
  const n = d.x.length;
  const knot = componentCount(d) === 1;
  const computed = useMemo(() => {
    if (!knot || n > MAX_COMPUTED) return null;
    const fox = alexanderPolynomial(d);
    const seif = alexanderFromSeifert(seifert(d).V);
    return { fox, seif, matrix: n <= MAX_SHOWN ? alexanderMatrix(d) : null, arcs: arcsOf(d) };
  }, [d, knot, n]);
  const record = findKnot(id)!;
  const agree = computed && computed.fox.join() === computed.seif.join() && computed.fox.join() === record.alexander.join();

  // Track the range of crossing counts seen, to make the point that the matrix size is not an invariant.
  const seen = range ?? [n, n];
  if (n < seen[0] || n > seen[1]) setRange([Math.min(seen[0], n), Math.max(seen[1], n)]);

  const arcColour = (k: number) => COLOURS[k % COLOURS.length];
  const pieceColour = computed
    ? (piece: { after: number }) => {
        if (piece.after < 0) return arcColour(0);
        return arcColour(computed.arcs.arcOf.get(d.x[piece.after][2]) ?? 0);
      }
    : undefined;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <KnotViewer3D
          curves={curves}
          relax={relax}
          draggable
          onChange={update}
          height={320}
          ariaLabel={`A knotted tube, ${prettyName(id)}. Drag it or turn it; the diagram beside it is what the camera sees.`}
        />
        <div className="p-2">
          <DiagramView
            drawing={projection.drawing}
            height={300}
            pieceColour={pieceColour}
            marks={n <= MAX_SHOWN ? d.x.map((_, i) => ({ index: i, colour: '#e2e8f0', label: String(i + 1) })) : undefined}
            ariaLabel={`The diagram the camera sees: ${n} crossings, arcs in colour.`}
          />
        </div>
      </div>
      <div className="space-y-3 p-4">
        {computed?.matrix ? (
          <div className="overflow-x-auto">
            <div className="mb-1 text-xs text-muted-foreground">
              Fox matrix: a row for each crossing, a column for each arc (coloured as in the diagram). Delete the last row and column, take the determinant.
            </div>
            <table className="border-collapse font-mono text-xs tabular-nums">
              <thead>
                <tr>
                  <th />
                  {computed.matrix[0].map((_, c) => (
                    <th key={c} className="px-1.5 pb-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: arcColour(c) }} aria-label={`arc ${c + 1}`} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {computed.matrix.map((row, r) => (
                  <tr key={r} className={r === n - 1 ? 'opacity-35' : undefined}>
                    <td className="pr-2 text-muted-foreground">{r + 1}</td>
                    {row.map((p, c) => (
                      <td key={c} className={`whitespace-nowrap px-1.5 py-0.5 text-center ${c === row.length - 1 ? 'opacity-35' : ''}`}>
                        {entry(p)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {n > MAX_COMPUTED
              ? `This view has ${n} crossings; turn the knot to a simpler view.`
              : `This view has ${n} crossings, so the Fox matrix is ${n} × ${n}: too big to print, but still computed.`}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={computed ? formatAlexander(computed.fox) : '–'} label="Δ(t) by Fox calculus" tone="cyan" />
          <DemoStat value={computed ? formatAlexander(computed.seif) : '–'} label="Δ(t) = det(V − tVᵀ) from Seifert" tone="cyan" />
          <DemoStat value={formatAlexander(record.alexander)} label="KnotInfo" tone="orange" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Knot" options={KNOTS.map((k) => ({ value: k, label: <Knot name={k} /> }))} value={id} onValueChange={(k) => { setId(k); setRange(null); }} />
          <ToggleButton pressed={relax} onPressedChange={setRelax}>
            Relax
          </ToggleButton>
        </div>
        <DemoCallout>
          {!computed ? (
            <>The current view is too tangled to compute quickly. Turn the knot or let it relax.</>
          ) : seen[1] > seen[0] ? (
            <>
              You have seen views with {seen[0]} to {seen[1]} crossings, so the Fox matrix has changed size, yet both methods still give{' '}
              {formatAlexander(computed.fox)}{agree ? ', the polynomial KnotInfo lists for ' : ' '}
              {agree ? <Knot name={id} /> : null}. The matrix belongs to the picture; its minors do not.
            </>
          ) : (
            <>
              Each crossing gives a relation between three arcs, and each relation gives a row: 1 − t for the arc on top, t for the arc going underneath and −1 for
              the arc coming out (a left-handed crossing gives t − 1, 1 and −t). Any minor of size {n - 1} gives Δ(t) up to a factor ±t<sup>k</sup>.{' '}
              {agree ? 'The Seifert matrix of the same diagram gives the same answer, and so does KnotInfo.' : ''} Drag the tube to change the view.
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">Polynomials normalised so that Δ(1) = 1 and Δ(t) = Δ(1/t). Data: KnotInfo (Livingston and Moore).</p>
      </DemoControls>
    </DemoFrame>
  );
}
