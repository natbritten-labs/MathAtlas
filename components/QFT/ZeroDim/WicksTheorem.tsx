'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  MAX_LEGS,
  feynmanDiagrams,
  makeDiagramCensus,
  pairingCoefficient,
  ratEquals,
  ratToString,
  rational,
  seriesCoefficients,
  sumOfWeights,
  type Diagram,
  type Observable,
  type Rational,
} from '@/lib/qft/zero-dimensional';
import { INK, useChunkedLoop } from '../shared/canvas';
import { ChordPairings } from './ChordPairings';
import { DiagramDrawing } from './DiagramDrawing';
import { PanelHeading } from './shared';

/**
 * Wick's theorem in two steps. First the Gaussian moments as counts of
 * pairings (ChordPairings). Then the interacting theory: every Wick pairing
 * of the legs of V four-point vertices and E external legs is enumerated,
 * turned into a multigraph and sorted into isomorphism classes, and each
 * class is drawn as a Feynman diagram with its symmetry factor. The sum of
 * 1/S is checked against the exact series coefficient as a fraction.
 */

const GROUP_ORDER = [1, 24, 1152, 82944, 7962624];
const CONNECTED_SERIES: Record<number, { observable: Observable; name: React.ReactNode }> = {
  0: { observable: 'logZ', name: 'log Z' },
  2: {
    observable: 'x2',
    name: (
      <>
        ⟨x<sup>2</sup>⟩
      </>
    ),
  },
  4: {
    observable: 'x4c',
    name: (
      <>
        the connected ⟨x<sup>4</sup>⟩
      </>
    ),
  },
};

const magnitude = (r: Rational) => rational(r.num < BigInt(0) ? -r.num : r.num, r.den);

/** ±(m/S) λ^V as markup. */
function Contribution({ diagram }: { diagram: Diagram }) {
  const V = diagram.vertices;
  const num = diagram.weight.num.toString();
  const den = diagram.weight.den.toString();
  if (V === 0) return <>{num}</>;
  return (
    <>
      {V % 2 === 1 ? '−' : '+'}
      {num !== '1' ? num : ''}λ{V > 1 && <sup>{V}</sup>}
      {den !== '1' ? `/${den}` : ''}
    </>
  );
}

function DiagramCard({ diagram }: { diagram: Diagram }) {
  const each = diagram.pairings / diagram.labellings;
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-center">
      <DiagramDrawing diagram={diagram} className="mx-auto w-full max-w-[150px]" />
      <div className="font-mono text-sm font-semibold text-slate-100">S = {diagram.symmetryFactor.toLocaleString('en-US')}</div>
      <div className="text-[10px] leading-tight text-slate-400">
        {each.toLocaleString('en-US')} pairings
        {diagram.labellings > 1 && <> × {diagram.labellings} ways to attach the legs</>}
      </div>
      <div className="mt-1 font-mono text-xs text-rose-300">
        <Contribution diagram={diagram} />
      </div>
      <div className={`text-[10px] ${diagram.connected ? 'text-emerald-300' : 'text-slate-500'}`}>
        {diagram.connected ? 'connected' : 'in separate pieces'}
      </div>
    </div>
  );
}

export function WicksTheorem() {
  const [V, setV] = useState(2);
  const [E, setE] = useState(0);
  const [connectedOnly, setConnectedOnly] = useState(false);
  const [results, setResults] = useState<Record<string, Diagram[]>>(() => ({ '2-0': feynmanDiagrams(2, 0) }));
  const [progress, setProgress] = useState({ fraction: 0, seen: 0 });

  const key = `${V}-${E}`;
  const census = useMemo(() => makeDiagramCensus(V, E), [V, E]);
  const diagrams = results[key];
  const running = !diagrams;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (performance.now() - start < budgetMs) {
        if (!census.step()) {
          setResults((r) => ({ ...r, [key]: census.result() }));
          return false;
        }
      }
      setProgress({ fraction: census.progress(), seen: census.pairingsSeen() });
    },
    running,
    { budgetMs: 8 },
  );

  const chooseV = (next: number) => {
    setV(next);
    if (4 * next + E > MAX_LEGS) setE(MAX_LEGS - 4 * next >= 2 ? 2 : 0);
  };

  const shown = diagrams ? (connectedOnly ? diagrams.filter((d) => d.connected) : diagrams) : [];
  const sum = sumOfWeights(shown);
  const series = CONNECTED_SERIES[E];
  const target = connectedOnly ? magnitude(seriesCoefficients(series.observable, V)[V]) : pairingCoefficient(V, E);
  const agrees = ratEquals(sum, target);
  const total = census.total;
  const power = V > 1 ? <sup>{V}</sup> : null;

  return (
    <DemoFrame>
      <PanelHeading step="1" title="A Gaussian average counts pairings">
        Tap two dots to join them, or step through every pairing. With no interaction, the average of x multiplied by
        itself 2n times is the number of ways to pair the copies up.
      </PanelHeading>
      <ChordPairings />

      <PanelHeading step="2" title="Add vertices: every pairing becomes a diagram">
        Each power of λ brings a factor x<sup>4</sup>, drawn as a rose vertex with four legs. Choose how many, and how
        many external copies of x; the computer pairs up all the legs in every possible way and sorts the results by
        shape.
      </PanelHeading>
      <div className="max-h-[560px] overflow-y-auto border-t p-3" style={{ background: INK.background }}>
        {running ? (
          <div className="flex h-40 flex-col items-center justify-center gap-3 text-sm text-slate-300">
            <div>
              Pairing up {4 * V + E} legs: {progress.seen.toLocaleString('en-US')} of {total.toLocaleString('en-US')}{' '}
              pairings
            </div>
            <div
              className="h-2 w-64 max-w-full overflow-hidden rounded bg-white/10"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(100 * progress.fraction)}
              aria-label="Enumerating Wick pairings"
            >
              <div className="h-full bg-violet-400" style={{ width: `${100 * progress.fraction}%` }} />
            </div>
          </div>
        ) : shown.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-400">
            No connected diagram here: with no vertices and {E === 0 ? 'no external legs' : 'four external legs'}{' '}
            nothing joins everything into one piece.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
            {shown.map((d, i) => (
              <DiagramCard key={`${key}-${i}`} diagram={d} />
            ))}
          </div>
        )}
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Vertices V</span>
            <OptionGroup
              aria-label="Number of vertices"
              value={V}
              onValueChange={chooseV}
              options={[0, 1, 2, 3, 4].map((v) => ({ value: v, label: String(v), tone: 'rose' as const }))}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">External legs E</span>
            <OptionGroup
              aria-label="Number of external legs"
              value={E}
              onValueChange={setE}
              options={[0, 2, 4].map((e) => ({ value: e, label: String(e), disabled: 4 * V + e > MAX_LEGS }))}
            />
          </div>
          <ToggleButton pressed={connectedOnly} onPressedChange={setConnectedOnly} tone="emerald">
            Connected only
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={total.toLocaleString('en-US')} label={`Wick pairings of ${4 * V + E} legs, all enumerated`} />
          <DemoStat
            value={GROUP_ORDER[V].toLocaleString('en-US')}
            label="relabellings (4!)^V V! of legs and vertices that change nothing"
            tone="rose"
          />
          <DemoStat
            value={diagrams ? String(diagrams.length) : '…'}
            label={
              diagrams
                ? `distinct diagrams, ${diagrams.filter((d) => d.connected).length} of them connected`
                : 'distinct diagrams'
            }
          />
          <DemoStat value={diagrams ? ratToString(sum) : '…'} label="Σ 1/S over the diagrams shown" tone="emerald" />
        </div>

        {diagrams && (
          <DemoCallout tone={agrees ? 'emerald' : 'rose'}>
            <span className="font-mono">
              Σ 1/S ={' '}
              {shown.length > 1 && shown.length <= 8 && <>{shown.map((d) => ratToString(d.weight)).join(' + ')} = </>}
              {ratToString(sum)}
            </span>
            .{' '}
            {connectedOnly ? (
              <>
                The coefficient of (−λ){power} in {series.name}, found separately by dividing and taking logarithms of
                power series, is <span className="font-mono">{ratToString(target)}</span>
              </>
            ) : (
              <>
                All the pairings divided by all the relabellings is{' '}
                <span className="font-mono">
                  {total.toLocaleString('en-US')}/{GROUP_ORDER[V].toLocaleString('en-US')} = {ratToString(target)}
                </span>
              </>
            )}
            : {agrees ? 'the same fraction, exactly.' : 'these should agree and do not.'} A diagram is a label for a
            pile of pairings that all give the same term, and its symmetry factor S says how big the pile is: (4!)
            <sup>V</sup> V!/S pairings each.
            {connectedOnly && E === 0 && ' Dropping the diagrams in separate pieces is the same as taking the logarithm.'}
            {connectedOnly && E === 2 && ' Dropping the vacuum bubbles is the same as dividing by Z.'}
          </DemoCallout>
        )}

        <DemoNote>
          Rose discs are interaction vertices, each worth −λ; white lines are propagators, each worth 1 in this
          theory; open circles are the external copies of x, which are labelled, so a shape that can take its
          external legs in several ways counts once for each. The enumeration is capped at {MAX_LEGS} legs
          (34,459,425 pairings, a few seconds), so four vertices allow at most two external legs. Fractions are exact.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
