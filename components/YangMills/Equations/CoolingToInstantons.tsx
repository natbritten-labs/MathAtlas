'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { advanceCooling, chargeSlipped, COOLING_WARMUP, makeCooling, type CoolingRun } from '@/lib/yang-mills/lattice';
import { Chart, Stage } from '../shared/Chart';
import { C, diverging } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';

const SIZE = 8;
// Long enough for the noise to drain, and short enough that about half the runs still hold a lump.
const SWEEPS = 60;

function step(run: CoolingRun): boolean {
  advanceCooling(run, 256);
  return run.sweeps < SWEEPS;
}

/** The plane in which the charge density is largest, so that a lump is always in view. */
function bestSlice(density: Float64Array): number {
  const plane = SIZE * SIZE;
  let best = 0;
  let top = -1;
  for (let s = 0; s < density.length; s++) {
    if (Math.abs(density[s]) > top) {
      top = Math.abs(density[s]);
      best = Math.floor(s / plane);
    }
  }
  return best * plane;
}

/** Relax a random lattice field towards a minimum of the action and see whole units of charge appear. */
export function CoolingToInstantons() {
  const ref = useRef<HTMLDivElement>(null);
  const [seed, setSeed] = useState(13);
  const [running, setRunning] = useState(true);
  const { sim: run, finished } = useSimulation<CoolingRun>(ref, `${seed}`, () => makeCooling(SIZE, 2.3, seed), step, { running, slice: 6, every: 80 });
  const warming = run.sim.updates < COOLING_WARMUP;
  const action = run.action[run.action.length - 1] ?? NaN;
  const charge = run.charge[run.charge.length - 1] ?? NaN;
  const offset = bestSlice(run.density);
  // An instanton peaks at a density near 0.01 or more here, so that a field with nothing left is drawn dark.
  let peak = 0.004;
  for (const q of run.density) peak = Math.max(peak, Math.abs(q));

  return (
    <DemoFrame>
      <div ref={ref} className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Stage height={(w) => Math.min(300, w * 0.8)} label="Topological charge density on a slice of the lattice">
          {(w, h) => {
            const s = (Math.min(w, h) - 44) / SIZE;
            const x0 = (w - s * SIZE) / 2;
            return (
              <>
                <text x={12} y={18} fontSize={12} fill={C.text}>{warming ? 'stirring the field…' : 'charge density, slice with the peak'}</text>
                {Array.from({ length: SIZE * SIZE }, (_, i) => (
                  <rect key={i} x={x0 + s * (i % SIZE) + 0.5} y={30 + s * Math.floor(i / SIZE)} width={s - 1} height={s - 1} rx={3} fill={diverging(run.density[offset + i] / peak)} stroke={C.faint} strokeWidth={0.5} />
                ))}
              </>
            );
          }}
        </Stage>
        <Chart
          label="Action and charge against cooling sweeps"
          x={[0, SWEEPS]}
          y={[-2.5, 6]}
          xLabel="cooling sweeps"
          yLabel="units of one instanton"
          height={300}
          yTicks={[-2, -1, 0, 1, 2, 3, 4, 5, 6]}
          series={[
            { kind: 'line', color: C.gauge, name: 'action ÷ (8π²/g²)', points: run.action.map((a, i) => [i, a]) },
            { kind: 'line', color: C.matter, name: 'topological charge', points: run.charge.map((q, i) => [i, q]) },
          ]}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { setSeed((s) => s + 1); setRunning(true); }}>Another random field</ActionButton>
          <ToggleButton pressed={running} onPressedChange={setRunning} disabled={finished}>{finished ? 'Done' : running ? 'Running' : 'Paused'}</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={run.sweeps} label="cooling sweeps" tone="blue" />
          <DemoStat value={Number.isFinite(action) ? action.toFixed(2) : '…'} label="action, in instantons" />
          <DemoStat value={Number.isFinite(charge) ? (Math.abs(charge) < 0.005 ? 0 : charge).toFixed(2) : '…'} label="charge" tone="blue" />
        </div>
        <DemoCallout>
          {warming || run.sweeps < 3 ? (
            <><strong>A typical quantum field.</strong> Its action is hundreds of instantons’ worth, nearly all of it noise at the scale of one link. Cooling sets each link in turn to its best value.</>
          ) : run.sweeps < 25 ? (
            <><strong>The noise is draining away.</strong> Short ripples go first. Watch whether the orange curve levels off before it reaches zero.</>
          ) : action < 0.25 && chargeSlipped(run) ? (
            <><strong>The lump slipped through the lattice.</strong> The field held a unit of charge for a while. Then the lump shrank to the size of one spacing and vanished, which a continuous field does not allow. Try another field.</>
          ) : action < 0.25 ? (
            <><strong>This one cooled to nothing.</strong> Its charge was zero, or its lumps cancelled in pairs, so nothing stopped it reaching the vacuum. Try another field.</>
          ) : Math.abs(charge) > 0.5 && Math.abs(action - Math.abs(charge)) < 0.35 ? (
            <><strong>The action has settled near {Math.round(action)}, and so has the size of the charge.</strong> Equal action and charge mean the field is close to {charge > 0 ? 'self-dual: an instanton' : 'anti-self-dual: an anti-instanton'}. Nobody told the computer to look for one.</>
          ) : (
            <><strong>Still settling.</strong> The action is above the size of the charge, which is what a lump next to a lump of the opposite sign looks like, or one still losing its ripples.</>
          )}
        </DemoCallout>
        <DemoNote>
          SU(2) on an 8⁴ lattice, stirred at β = 2.3 and then cooled. On so coarse a lattice the measured charge of one instanton is nearer 0.8 than 1, and small instantons shrink and fall through the gaps, so a plateau can end
          suddenly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
