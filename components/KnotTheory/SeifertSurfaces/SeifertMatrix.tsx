'use client';

import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { DemoCallout, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { alexanderFromSeifert, formatAlexander } from '@/lib/knots/alexander';
import { loopCurve } from '@/lib/knots/seifert';
import { signatureFromSeifert } from '@/lib/knots/signature';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { KnotPicker } from '../shared/KnotPicker';
import { Knot } from '../shared/Knot';
import { minus } from '../shared/format';
import { SurfaceViewer3D } from './SurfaceViewer3D';
import { useSurface } from './useSurface';

/**
 * The Seifert matrix read off the surface: pick an entry and see its two loops, the second pushed off
 * the surface. From V come the Alexander polynomial det(V − tVᵀ) and the signature of V + Vᵀ, both
 * checked against KnotInfo.
 */

const FIRST = '#fde047';
const SECOND = '#c084fc';

export function SeifertMatrix() {
  const [id, setId] = useState('5_2');
  const [cell, setCell] = useState<[number, number] | null>(null);
  const d = useMemo(() => diagramOf(findKnot(id)!), [id]);
  const record = findKnot(id)!;
  const { S, pic, surface } = useSurface(d);
  const V = S.V;
  const m = V.length;
  const [i, j] = cell && cell[0] < m && cell[1] < m ? cell : [0, 0];
  const loops = useMemo(() => {
    if (!m) return [];
    const a = { curve: loopCurve(S, pic, surface, S.loops[i], -0.15, 0.014), colour: FIRST };
    const b = { curve: loopCurve(S, pic, surface, S.loops[j], 0.2, 0.05), colour: SECOND };
    return [a, b];
  }, [S, pic, surface, i, j, m]);
  const delta = useMemo(() => alexanderFromSeifert(V), [V]);
  const sigma = useMemo(() => signatureFromSeifert(V), [V]);
  const alexOk = delta.length === record.alexander.length && delta.every((v, k) => v === record.alexander[k]);
  const sigOk = sigma === record.signature;

  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-[1fr_17rem]">
        <SurfaceViewer3D
          surface={surface}
          colourBy="sides"
          showKnot
          loops={loops}
          height={400}
          ariaLabel={`The Seifert surface of ${prettyName(id)} with loop ${i + 1} in yellow and loop ${j + 1}, pushed off the surface, in violet.`}
        />
        <div className="space-y-3 p-4">
          <div className="text-xs text-muted-foreground">Seifert matrix V (click an entry)</div>
          {m === 0 ? (
            <p className="text-sm">No loops: the surface is a disc.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="border-collapse font-mono text-sm tabular-nums">
                <tbody>
                  {V.map((row, r) => (
                    <tr key={r}>
                      {row.map((v, c) => (
                        <td key={c} className="p-0.5">
                          <button
                            type="button"
                            onClick={() => setCell([r, c])}
                            aria-pressed={r === i && c === j}
                            aria-label={`Entry in row ${r + 1}, column ${c + 1}: ${v}`}
                            className={cn(
                              'h-8 w-9 rounded border text-center',
                              r === i && c === j ? 'border-primary bg-primary/20 ring-1 ring-primary' : r === i || c === j ? 'bg-accent/40' : 'hover:bg-accent',
                            )}
                          >
                            {minus(v)}
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <DemoStat value={m ? `lk(γ${i + 1}, γ${j + 1}⁺) = ${minus(V[i][j])}` : '–'} label="Selected entry" tone="amber" />
          <DemoStat value={formatAlexander(delta)} label="det(V − tVᵀ), normalised" tone="cyan" />
          <DemoStat value={minus(sigma)} label="Signature of V + Vᵀ" tone="cyan" />
        </div>
      </div>
      <DemoControls>
        <KnotPicker value={id} onChange={(k) => { setId(k); setCell(null); }} max={9} />
        <DemoCallout>
          {m === 0 ? (
            <>A disc has no loops, so its Seifert matrix is empty and its Alexander polynomial is 1.</>
          ) : !cell ? (
            <>
              The surface of <Knot name={id} /> has genus {S.genus}, so it carries {m} independent loops, one for each way round a handle. Entry V
              <sub>ij</sub> is the linking number of loop i with loop j pushed slightly off the surface on its blue side. Click an entry to see its two loops:
              yellow on the surface, violet pushed off.
            </>
          ) : i === j ? (
            <>
              A diagonal entry: loop {i + 1} against a copy of itself pushed off the surface. They link {minus(V[i][i])} {Math.abs(V[i][i]) === 1 ? 'time' : 'times'},
              because the half twists of the bands the loop crosses wind the copy round it. Swapping the order of a pair of loops can change the entry: the matrix
              need not be symmetric.
            </>
          ) : (
            <>
              V<sub>{i + 1}{j + 1}</sub> = {minus(V[i][j])} and V<sub>{j + 1}{i + 1}</sub> = {minus(V[j][i])}. The difference, {minus(V[i][j] - V[j][i])}, is the
              number of times the two loops cross on the surface, counted with signs:{' '}
              {V[i][j] - V[j][i] === 0 ? 'these two can be pulled apart on the surface.' : 'these two cross, like the two loops round a handle.'}
            </>
          )}{' '}
          {m > 0 && (
            <>
              From V, det(V − tV<sup>T</sup>) gives the Alexander polynomial and V + V<sup>T</sup> the signature:{' '}
              {alexOk && sigOk ? 'both agree with KnotInfo.' : 'compare them with KnotInfo below.'}
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          KnotInfo (Livingston and Moore): Δ(t) = {formatAlexander(record.alexander)}, signature {minus(record.signature)}.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
