'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { advanceSu2Sim, besselI, loopEstimate, makeLoopSeries, makeSu2Sim, recordLoops, su2LoopAverages, type LoopSeries, type Su2Sim } from '@/lib/qft/lattice-gauge';
import { raisedArea } from '@/lib/yang-mills/strings';
import { Chart, Stage } from '../shared/Chart';
import { C } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';
import { sci } from '../shared/sci';

const WARM = 30;
const CAP = 240;
const MAX = 3;

interface Run {
  sim: Su2Sim;
  series: LoopSeries;
}

function step(run: Run): boolean {
  if (!advanceSu2Sim(run.sim, 648)) return true;
  if (run.sim.updates > WARM) recordLoops(run.series, su2LoopAverages(run.sim.lat, run.sim.links, MAX));
  return run.series.count < CAP;
}

const power = (x: number) => (x >= 0.001 ? x.toFixed(4) : sci(x));

/** Span a Wilson loop with tiles, raise bumps in the surface, and compare the bookkeeping with a simulation. */
export function TileTheLoop() {
  const ref = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(1);
  const [R, setR] = useState(3);
  const [T, setT] = useState(3);
  const [raised, setRaised] = useState<boolean[]>(Array(9).fill(false));
  const { sim: run, finished } = useSimulation<Run>(ref, `${beta}`, () => ({ sim: makeSu2Sim([6, 6, 6, 6], beta, 5, 'hot'), series: makeLoopSeries(MAX, CAP) }), step);
  const tiles = Array.from({ length: R * T }, (_, k) => raised[Math.floor(k / R) * MAX + (k % R)]);
  const area = raisedArea(tiles, R, T);
  const u = besselI(2, beta) / besselI(1, beta);
  const measured = loopEstimate(run.series, R, T);
  const bumps = tiles.filter(Boolean).length;
  const flip = (i: number, j: number) => setRaised((r) => r.map((v, k) => (k === j * MAX + i ? !v : v)));
  const clear = measured.value > 2.5 * measured.error;
  const dots = [];
  for (let r = 1; r <= MAX; r++) {
    for (let t = r; t <= MAX; t++) {
      const e = loopEstimate(run.series, r, t);
      if (e.value > 2.5 * e.error) dots.push({ x: r * t, y: e.value, error: e.error });
    }
  }

  return (
    <DemoFrame>
      <div ref={ref} className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Stage height={300} label={`A ${R} by ${T} loop spanned by ${area} tiles. Press a tile to raise or lower it.`}>
          {(w, h) => {
            const s = Math.min((w - 40) / ((R + T) * 0.87), (h - 90) / ((R + T) * 0.5 + 0.8));
            const px = (x: number, y: number, z: number) => [w / 2 + (x - y - (R - T) / 2) * 0.87 * s, 60 + ((x + y) * 0.5 - z) * s + 0.3 * s] as const;
            const poly = (pts: readonly (readonly [number, number, number])[]) => pts.map(([x, y, z]) => px(x, y, z).map((v) => v.toFixed(1)).join(',')).join(' ');
            return (
              <>
                <text x={12} y={18} fontSize={12} fill={C.text}>press a tile to raise it</text>
                {tiles.map((up, k) => {
                  const i = k % R;
                  const j = Math.floor(k / R);
                  const z = up ? 0.8 : 0;
                  return (
                    <g key={k} onClick={() => flip(i, j)} className="cursor-pointer">
                      {up && (
                        <>
                          <polygon points={poly([[i, j + 1, 0], [i + 1, j + 1, 0], [i + 1, j + 1, z], [i, j + 1, z]])} fill="#c2410c" stroke={C.background} />
                          <polygon points={poly([[i + 1, j, 0], [i + 1, j + 1, 0], [i + 1, j + 1, z], [i + 1, j, z]])} fill="#9a3412" stroke={C.background} />
                        </>
                      )}
                      <polygon points={poly([[i, j, z], [i + 1, j, z], [i + 1, j + 1, z], [i, j + 1, z]])} fill={up ? C.gauge : '#7c4a1e'} stroke={C.background} strokeWidth={1.5} />
                    </g>
                  );
                })}
                <polygon points={poly([[0, 0, 0], [R, 0, 0], [R, T, 0], [0, T, 0]])} fill="none" stroke={C.matter} strokeWidth={3} pointerEvents="none" />
              </>
            );
          }}
        </Stage>
        <Chart
          label="Wilson loops against their area"
          x={[0, 9.5]}
          y={[1e-7, 1]}
          logY
          xLabel="least area of the loop, in plaquettes"
          yLabel="average loop"
          height={300}
          xTicks={[1, 2, 3, 4, 6, 9]}
          series={[
            { kind: 'line', color: C.exact, name: 'flat surface, uᴬ', points: [[0, 1], [9.5, u ** 9.5]] },
            { kind: 'dots', color: C.sampled, name: 'simulated', points: dots.map((d) => [d.x, d.y]), errors: dots.map((d) => d.error) },
            { kind: 'dots', color: C.gauge, name: 'your surface', points: [[R * T, u ** area]], hollow: true },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Coupling β" value={beta} displayValue={beta.toFixed(1)} min={0.2} max={2.6} step={0.1} onValueChange={setBeta} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Width R of the loop" tone="blue" value={R} displayValue={`${R}`} min={1} max={MAX} step={1} onValueChange={setR} />
          <LabeledSlider label="Length T of the loop" tone="blue" value={T} displayValue={`${T}`} min={1} max={MAX} step={1} onValueChange={setT} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { const k = tiles.indexOf(false); if (k >= 0) flip(k % R, Math.floor(k / R)); }} disabled={bumps === R * T}>Raise a tile</ActionButton>
          <ActionButton onClick={() => setRaised(Array(9).fill(false))} disabled={raised.every((v) => !v)}>Flatten</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={area} label="tiles in your surface" />
          <DemoStat value={power(u ** area)} label="weight u^(tiles)" tone="emerald" />
          <DemoStat value={clear ? power(measured.value) : run.series.count < 8 ? '…' : 'noise'} label={clear ? `simulated loop, ± ${power(measured.error)}` : 'simulated loop'} tone="amber" />
        </div>
        <DemoCallout>
          {bumps > 0 ? (
            <><strong>Your surface has {area - R * T} more tiles than the flat one,</strong> so its weight is smaller by u<sup>{area - R * T}</sup> = {power(u ** (area - R * T))}. The strong-coupling expansion adds up all such surfaces. At small β the flat one wins easily.</>
          ) : beta <= 1.4 ? (
            <><strong>At strong coupling the loop pays by the tile.</strong> Each unit of area costs a factor u = {u.toFixed(3)}, so the logarithm is a straight line in the area. That is confinement, with tension −ln u = {(-Math.log(u)).toFixed(2)}.</>
          ) : (
            <><strong>The flat surface is no longer enough.</strong> The simulated loops lie above the green line, because rough surfaces now contribute a lot between them. They still fall with the area.</>
          )}
        </DemoCallout>
        <DemoNote>
          SU(2) in four dimensions on a 6⁴ lattice, {finished ? `${CAP} measurements` : `${run.series.count} of ${CAP} measurements so far`}. Loops too small to tell from zero are not plotted.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
