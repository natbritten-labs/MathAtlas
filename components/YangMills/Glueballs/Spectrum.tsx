'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { SPECTRA } from '@/lib/yang-mills/data';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';

const FAMILIES = ['++', '-+', '+-', '--'] as const;
const COLORS = [C.gauge, C.matter, C.sampled, C.open];
const sup = (j: number, pc: string) => `${j}^(${pc.replaceAll('-', '−')})`;

/** SU(3) glueball masses from three lattice calculations, by spin, parity and charge conjugation. */
export function Spectrum() {
  const [set, setSet] = useState('at21');
  const [units, setUnits] = useState<'mev' | 'ratio'>('mev');
  const [picked, setPicked] = useState(0);
  const data = SPECTRA.find((s) => s.id === set)!;
  const states = data.states;
  const ground = states[0];
  const scale = (mev: number) => (units === 'mev' ? mev / 1000 : mev / ground.mev);
  const index = Math.min(picked, states.length - 1);
  const s = states[index];
  const top = units === 'mev' ? 4.6 : 2.8;

  return (
    <DemoFrame>
      <Chart
        label="Glueball masses in four families"
        x={[-0.5, 3.5]}
        y={[0, top]}
        yLabel={units === 'mev' ? 'mass in GeV' : 'mass ÷ lightest mass'}
        height={380}
        xTicks={[0, 1, 2, 3]}
        formatX={(v) => `PC = ${FAMILIES[v]?.replaceAll('-', '−') ?? ''}`}
        legend={false}
        series={[]}
      >
        {({ x, y, box }) => (
          <>
            <rect x={box.left} y={y(scale(ground.mev))} width={box.right - box.left} height={box.bottom - y(scale(ground.mev))} fill={C.gauge} opacity={0.08} />
            <text x={(x(1.5) + x(2)) / 2} y={(y(scale(ground.mev)) + box.bottom) / 2} textAnchor="middle" fontSize={13} fill={C.gauge}>the mass gap: no states here</text>
            {states.map((state, i) => {
              const f = FAMILIES.indexOf(state.pc);
              const half = Math.min(34, (x(1) - x(0)) * 0.24);
              // Neighbouring labels go on alternate sides when two states are close.
              const crowded = states.some((o, k) => k !== i && o.pc === state.pc && Math.abs(scale(o.mev) - scale(state.mev)) < top * 0.04 && o.mev < state.mev);
              const cy = y(scale(state.mev));
              const err = Math.max(3, Math.abs(y(scale(state.mev + state.error)) - cy));
              return (
                <g key={i} onClick={() => setPicked(i)} className="cursor-pointer">
                  <rect x={x(f) - half - 22} y={cy - Math.max(err, 9)} width={2 * half + 44} height={2 * Math.max(err, 9)} fill="transparent" />
                  <rect x={x(f) - half} y={cy - err} width={2 * half} height={2 * err} fill={COLORS[f]} opacity={i === index ? 1 : 0.6} stroke={i === index ? C.text : 'none'} strokeWidth={1.5} rx={2} />
                  <text x={crowded ? x(f) - half - 4 : x(f) + half + 4} y={cy + 4} textAnchor={crowded ? 'end' : 'start'} fontSize={12.5} fill={C.text}>{state.j}{state.excited ? '*' : ''}</text>
                </g>
              );
            })}
          </>
        )}
      </Chart>
      <DemoControls>
        <OptionGroup aria-label="Calculation" options={SPECTRA.map((d) => ({ value: d.id, label: d.label }))} value={set} onValueChange={(v) => { setSet(v); setPicked(0); }} itemClassName="h-auto min-h-8 whitespace-normal py-1 text-left" />
        <OptionGroup aria-label="Units" options={[{ value: 'mev', label: 'GeV' }, { value: 'ratio', label: 'Ratio to the lightest' }] as const} value={units} onValueChange={setUnits} />
        <div>
          <p className="mb-2 text-sm text-muted-foreground">Pick a state</p>
          <OptionGroup aria-label="State" options={states.map((state, i) => ({ value: String(i), label: `${sup(state.j, state.pc)}${state.excited ? ' excited' : ''}` }))} value={String(index)} onValueChange={(v) => setPicked(Number(v))} itemClassName="text-base" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={`${s.mev}`} label={`mass in MeV, ± ${s.error}${s.scale ? `, scale ± ${s.scale}` : ''}`} />
          <DemoStat value={(s.mev / ground.mev).toFixed(2)} label="times the lightest" tone="amber" />
          <DemoStat value={(s.mev / 938.272).toFixed(2)} label="times a proton" tone="blue" />
        </div>
        <DemoCallout>
          {index === 0 ? (
            <><strong>The lightest is a scalar, <MathText>{sup(0, '++')}</MathText>.</strong> Its mass, about {(ground.mev / 1000).toFixed(2)} GeV, is the mass gap of SU(3) Yang–Mills theory in this calculation. It weighs more than a proton and is made of fields with no mass.</>
          ) : units === 'mev' && s.scale ? (
            <><strong><MathText>{sup(s.j, s.pc)}</MathText> at {s.mev} MeV.</strong> The second error, {s.scale} MeV, comes from converting lattice units to MeV. It moves every state together, so switch to ratios to compare calculations fairly.</>
          ) : (
            <><strong><MathText>{sup(s.j, s.pc)}</MathText> at {(s.mev / ground.mev).toFixed(2)} times the gap.</strong> {s.mev < 2 * ground.mev ? 'It is too light to fall apart into two of the lightest glueballs, so in the pure theory it is stable against that.' : 'It is heavier than two of the lightest glueballs, so it may be able to decay into them, which makes its mass harder to define.'}</>
          )}
          <span className="mt-2 block text-xs text-muted-foreground">Numbers show the spin J; * marks an excited state. Source: {data.label}, {data.cite}.</span>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
