'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { classicalMds, components, correlation, graphDistances, knnGraph, swissRoll } from '@/lib/machine-learning/manifold';
import { pca, project } from '@/lib/machine-learning/pca';
import { PlaneView } from '../shared/PlaneView';
import { INK } from '../shared/palette';

/**
 * Isomap against PCA on a Swiss roll. Left: the roll in 3D with its nearest-neighbour graph; edges
 * that jump between layers (short circuits) are rose. Right: the 2D layout. Colour runs along the
 * roll, so a good unrolling shows a smooth rainbow.
 */

const N = 300;
const T0 = 1.5 * Math.PI;
const T1 = 1.5 * Math.PI * 2.4;
/** Edges joining points this far apart along the roll cross between layers. */
const SHORTCUT = 1.5;
/** How far the view tilts from looking straight down the roll's axis. */
const TILT = 0.5;

export const alongColour = (t: number) => `hsl(${Math.round(260 - 220 * ((t - T0) / (T1 - T0)))}, 85%, 62%)`;

type Method = 'pca' | 'isomap';

export function SwissRollDemo() {
  const roll = useMemo(() => swissRoll(N, 0, 7), []);
  const pts = useMemo(() => roll.map((r) => r.p), [roll]);
  const ts = useMemo(() => roll.map((r) => r.t), [roll]);
  const [kRaw, setK] = useState(8);
  const k = useDeferredValue(kRaw);
  const [angle, setAngle] = useState(20);
  const [method, setMethod] = useState<Method>('isomap');

  const graph = useMemo(() => knnGraph(pts, k), [pts, k]);
  const shortcuts = useMemo(() => {
    const seen = new Set<string>();
    const out: [number, number][] = [];
    graph.forEach((nb, i) =>
      nb.forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!seen.has(key) && Math.abs(ts[i] - ts[j]) > SHORTCUT) {
          seen.add(key);
          out.push([i, j]);
        }
      }),
    );
    return out;
  }, [graph, ts]);
  const iso = useMemo(() => {
    const D = graphDistances(pts, k);
    return { Y: classicalMds(D), pieces: components(D) };
  }, [pts, k]);
  const lin = useMemo(() => {
    const p = pca(pts);
    return pts.map((x) => project(p, x, 2) as [number, number]);
  }, [pts]);
  const Y = method === 'isomap' ? iso.Y : lin;
  const recovered = Math.max(
    ...[0, 1].map((c) =>
      Math.abs(
        correlation(
          Y.map((y) => y[c]),
          ts,
        ),
      ),
    ),
  );

  // 3D view: look nearly down the roll's axis, turned by the slider, then tilted a little.
  const a = (angle * Math.PI) / 180;
  const view = pts.map(([x, y, z]) => {
    const depth = x * Math.sin(a) + z * Math.cos(a);
    return { X: x * Math.cos(a) - z * Math.sin(a), Y: depth * Math.cos(TILT) + (y - 5) * Math.sin(TILT), depth: (y - 5) * Math.cos(TILT) - depth * Math.sin(TILT) };
  });
  const order = view.map((_, i) => i).sort((i, j) => view[j].depth - view[i].depth);
  const R = 13;
  const domain3 = { x0: -R, x1: R, y0: -R, y1: R };
  const ex = Y.map((y) => y[0]);
  const ey = Y.map((y) => y[1]);
  const span = Math.max(Math.max(...ex) - Math.min(...ex), Math.max(...ey) - Math.min(...ey)) / 2 + 1;
  const cx = (Math.max(...ex) + Math.min(...ex)) / 2;
  const cy = (Math.max(...ey) + Math.min(...ey)) / 2;
  const domain2 = { x0: cx - span, x1: cx + span, y0: cy - span, y1: cy + span };

  let callout: React.ReactNode;
  if (method === 'pca')
    callout = (
      <>
        PCA can only rotate and flatten, so it squashes the roll flat and lays the layers on top of each other: colours from opposite ends of the sheet land side by side. The best
        straight axis tracks position along the roll with correlation only {recovered.toFixed(2)}. Switch to Isomap.
      </>
    );
  else if (iso.pieces > 1)
    callout = (
      <>
        With only {k} neighbours each, the graph falls into {iso.pieces} separate pieces, and distances between pieces are undefined. Isomap needs a connected graph; raise the
        number of neighbours.
      </>
    );
  else if (shortcuts.length > 0 && recovered < 0.95)
    callout = (
      <>
        {shortcuts.length} edges (rose) now jump straight across the gap between layers. Each short circuit makes far-apart parts of the sheet look close, and the unrolling folds
        back on itself: correlation {recovered.toFixed(2)}. Too large a neighbourhood stops seeing the manifold.
      </>
    );
  else
    callout = (
      <>
        Isomap measures distance along the graph, hop by hop, as an ant walking on the sheet would, and then lays the points out to match those distances. The roll comes out flat:
        one axis follows position along the roll with correlation {recovered.toFixed(2)}.{' '}
        {shortcuts.length > 0 ? `${shortcuts.length} short-circuit edges have appeared, but not enough yet to spoil it.` : 'Now raise the number of neighbours until it breaks.'}
      </>
    );

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <figure className="space-y-1">
          <figcaption>The roll in 3D, with each point joined to its {k} nearest neighbours</figcaption>
          <PlaneView
            domain={domain3}
            axes={false}
            maxSize={340}
            label={`A Swiss roll of ${N} points with its ${k}-nearest-neighbour graph; ${shortcuts.length} edges cross between layers`}
            points={order.map((i) => ({ x: view[i].X, y: view[i].Y, fill: alongColour(ts[i]), r: 2.6 }))}
          >
            {({ sx, sy }) => (
              <g>
                {graph.flatMap((nb, i) =>
                  nb.map(({ j }) =>
                    i < j || !graph[j].some((e) => e.j === i) ? (
                      <line key={`${i}-${j}`} x1={sx(view[i].X)} y1={sy(view[i].Y)} x2={sx(view[j].X)} y2={sy(view[j].Y)} stroke={INK.grid} strokeWidth={0.7} />
                    ) : null,
                  ),
                )}
                {shortcuts.map(([i, j]) => (
                  <line key={`s${i}-${j}`} x1={sx(view[i].X)} y1={sy(view[i].Y)} x2={sx(view[j].X)} y2={sy(view[j].Y)} stroke={INK.test} strokeWidth={1.4} />
                ))}
              </g>
            )}
          </PlaneView>
        </figure>
        <figure className="space-y-1">
          <figcaption>{method === 'isomap' ? 'Isomap' : 'PCA'}: the same points laid out in 2D</figcaption>
          <PlaneView
            domain={domain2}
            axes={false}
            maxSize={340}
            label={`The ${method === 'isomap' ? 'Isomap' : 'PCA'} layout of the Swiss roll, coloured by position along the roll`}
            points={Y.map(([x, y], i) => ({ x, y, fill: alongColour(ts[i]), r: 2.6 }))}
          />
        </figure>
        <div className="sm:col-span-2">
          <div className="h-2 rounded-sm" style={{ background: `linear-gradient(to right, ${[0, 0.25, 0.5, 0.75, 1].map((f) => alongColour(T0 + f * (T1 - T0))).join(', ')})` }} />
          <div className="mt-1 flex justify-between">
            <span>inner end of the roll</span>
            <span>outer end</span>
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<Method>
          aria-label="Layout method"
          value={method}
          onValueChange={setMethod}
          options={[
            { value: 'pca', label: 'PCA' },
            { value: 'isomap', label: 'Isomap' },
          ]}
        />
        <LabeledSlider label="Neighbours per point" value={kRaw} displayValue={String(kRaw)} min={2} max={40} step={1} onValueChange={(v) => setK(Math.round(v))} />
        <LabeledSlider label="Turn the roll" value={angle} displayValue={`${angle}°`} min={-180} max={180} step={1} onValueChange={(v) => setAngle(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={recovered.toFixed(2)} label="best axis vs position along the roll (|r|)" />
          <DemoStat value={String(shortcuts.length)} label="edges between layers" alarming={shortcuts.length > 0} />
          <DemoStat value={String(iso.pieces)} label="pieces of the graph" alarming={iso.pieces > 1} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          {N} points on a rolled-up rectangle, generated with a fixed seed. Isomap (Tenenbaum, de Silva and Langford, 2000): shortest paths along the nearest-neighbour graph, then
          classical multidimensional scaling. |r| is the larger correlation of the two layout axes with position along the roll.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
