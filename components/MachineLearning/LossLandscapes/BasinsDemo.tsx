'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { pathThrough } from '@/components/CollatzConjecture/shared/chart';
import { SURFACES, basinMap, nearestMinimum, runOptimizer, type Vec2 } from '@/lib/machine-learning/optim';
import { PlaneView, Legend } from '../shared/PlaneView';
import { surfaceDomain } from '../shared/surface';
import { CLASS_RGB, CLASS_HEX, INK } from '../shared/palette';

/**
 * Where you start decides where you end: the plane coloured by which minimum gradient descent
 * reaches from each starting point. Adding gradient noise, as minibatch training does, lets a
 * run hop between basins.
 */

const CELLS = 48;
type Kind = 'wells' | 'saddle';

export function BasinsDemo() {
  const [kind, setKind] = useState<Kind>('wells');
  const s = SURFACES[kind];
  const [start, setStart] = useState<Vec2>([-1.6, -1.7]);
  const [noise, setNoise] = useState(0);
  const [seed, setSeed] = useState(1);
  const map = useMemo(() => basinMap(s, CELLS, 0.2, 300), [s]);
  const run = useMemo(() => runOptimizer(s, 'gd', start, { lr: 0.2, beta: 0, noise, seed }, 400), [s, start, noise, seed]);
  const end = run.path[run.path.length - 1];
  const which = nearestMinimum(s, end, noise > 0 ? 0.7 : 0.2);
  const clean = useMemo(() => nearestMinimum(s, runOptimizer(s, 'gd', start, { lr: 0.2, beta: 0 }, 400).path[400] ?? start), [s, start]);
  const depths = s.minima.map((m) => s.f(m));
  const deepest = depths.indexOf(Math.min(...depths));
  const shares = s.minima.map((_, k) => map.filter((v) => v === k).length / map.length);
  const domain = surfaceDomain(s);
  const heat = (x: number, y: number): [number, number, number, number] => {
    const c = Math.min(CELLS - 1, Math.max(0, Math.floor(((x - domain.x0) / (domain.x1 - domain.x0)) * CELLS)));
    const r = Math.min(CELLS - 1, Math.max(0, Math.floor(((domain.y1 - y) / (domain.y1 - domain.y0)) * CELLS)));
    const k = map[r * CELLS + c];
    if (k < 0) return [20, 20, 36, 255];
    const [R, G, B] = CLASS_RGB[k % 3];
    return [10 + (R - 10) * 0.35, 10 + (G - 10) * 0.35, 26 + (B - 26) * 0.35, 255];
  };

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView domain={domain} label="Basins of attraction: each colour is the set of starts that end in one minimum" heat={heat} heatVersion={kind} heatCells={CELLS} onTap={(x, y) => setStart([x, y])}>
          {({ sx, sy }) => (
            <g>
              <path d={pathThrough(run.path.map(([x, y]) => [sx(x), sy(y)]))} fill="none" stroke={INK.text} strokeWidth={1.5} />
              {s.minima.map((m, i) => (
                <circle key={i} cx={sx(m[0])} cy={sy(m[1])} r={7} fill={CLASS_HEX[i % 3]} stroke={INK.background} strokeWidth={2} />
              ))}
              <circle cx={sx(start[0])} cy={sy(start[1])} r={6} fill={INK.pick} stroke={INK.background} />
            </g>
          )}
        </PlaneView>
        <Legend
          items={[
            ...s.minima.map((_, i) => ({ colour: CLASS_HEX[i % 3], label: `minimum ${i + 1}, loss ${depths[i].toFixed(2)}${i === deepest ? ' (lowest)' : ''}` })),
            { colour: INK.pick, label: 'start (tap)' },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<Kind>
          aria-label="Loss surface"
          value={kind}
          onValueChange={(k) => {
            setKind(k);
            setStart(k === 'saddle' ? [-1.8, 0] : [-1.6, -1.7]);
          }}
          options={[
            { value: 'wells', label: 'Three wells' },
            { value: 'saddle', label: 'Saddle' },
          ]}
        />
        <LabeledSlider label="Gradient noise (minibatch jitter)" value={noise} displayValue={noise.toFixed(2)} min={0} max={1.5} step={0.05} onValueChange={setNoise} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((v) => v + 1)} disabled={noise === 0}>
            New noise
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={which < 0 ? 'none' : `minimum ${which + 1}`} label="where this run ends" />
          <DemoStat value={`${(100 * (shares[deepest] ?? 0)).toFixed(0)}%`} label="of starts reach the lowest minimum" />
          <DemoStat value={s.f(end).toFixed(3)} label="final loss" />
        </div>
        <DemoCallout>
          {kind === 'saddle' && Math.abs(start[1]) < 1e-9 && noise === 0 ? (
            <>This start sits exactly on the ridge, so noiseless descent slides into the saddle point and stops. Any noise at all tips it into one of the two valleys.</>
          ) : noise > 0 && which !== clean ? (
            <>
              Without noise this start ends in minimum {clean + 1}; with noise {noise.toFixed(2)} it ended in {which < 0 ? 'no minimum yet' : `minimum ${which + 1}`}. Noisy gradients can
              shake a run over a ridge into a neighbouring basin, one reason minibatch training explores more than full-batch descent.
            </>
          ) : (
            <>
              Gradient descent only ever goes downhill, so the basin you start in decides the answer: {which === deepest ? 'this start happens to reach the lowest minimum' : 'this start ends in a minimum that is not the lowest'}.
              Only {(100 * (shares[deepest] ?? 0)).toFixed(0)}% of the plane drains to the lowest one.
            </>
          )}
        </DemoCallout>
        <DemoNote>The colour map runs noiseless descent (η = 0.2, 300 steps) from each of {CELLS * CELLS} starts. The white path is the run from your start.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
