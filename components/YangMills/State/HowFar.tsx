'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { SU2_4D, SU3_4D } from '@/lib/yang-mills/data';
import { provenBeta, spacingFm, type SpacingSource } from '@/lib/yang-mills/status';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';

/** Radius of a proton's charge, about 0.84 fm, as a yardstick. */
const PROTON = 0.84;
const LO = 0.02;
const HI = 20;

/** The range of couplings where the gap is a theorem, beside the range that simulations use. */
export function HowFar() {
  const [group, setGroup] = useState<'2' | '3'>('3');
  const [pos, setPos] = useState(0.33);
  const n = Number(group) as 2 | 3;
  const beta = LO * (HI / LO) ** pos;
  const proven = provenBeta(n);
  const rows = n === 2 ? SU2_4D : SU3_4D;
  const last = rows[rows.length - 1];
  const here = spacingFm(n, beta);
  const edge = spacingFm(n, proven).fm;
  const curve = (source: SpacingSource) => Array.from({ length: 240 }, (_, i) => LO * (HI / LO) ** (i / 239)).map((b) => ({ b, ...spacingFm(n, b) })).filter((p) => p.source === source).map((p) => [p.b, p.fm] as const);
  const zone = beta < proven ? 'proven' : beta < rows[0].beta ? 'gap' : beta <= last.beta ? 'data' : 'beyond';

  return (
    <DemoFrame>
      <Chart
        label="Lattice spacing against coupling, with the range where the gap is proved"
        x={[LO, HI]}
        y={[1e-5, 3]}
        logX
        logY
        xLabel="β = 2N/g² (the continuum is at the far right, β = ∞)"
        yLabel="lattice spacing in femtometres"
        height={350}
        xTicks={[0.1, 1, 10]}
        formatX={(v) => String(v)}
        series={[
          { kind: 'line', color: C.exact, name: 'strong-coupling expansion', points: curve('expansion') },
          { kind: 'dots', color: C.data, name: 'published lattices', points: rows.map((r) => [r.beta, spacingFm(n, r.beta).fm]) },
          { kind: 'line', color: C.open, name: 'asymptotic freedom, two loops', points: curve('running'), dashed: true },
          { kind: 'dots', color: C.gauge, name: 'your β', points: Number.isFinite(here.fm) ? [[beta, here.fm]] : [], width: 5 },
        ]}
      >
        {({ x, box }) => (
          <>
            <rect x={box.left} y={box.top} width={x(proven) - box.left} height={box.bottom - box.top} fill={C.exact} opacity={0.14} />
            <line x1={x(beta)} x2={x(beta)} y1={box.top} y2={box.bottom} stroke={C.gauge} strokeWidth={1.2} strokeDasharray="3 3" />
            <text x={(box.left + x(proven)) / 2} y={box.bottom - 26} textAnchor="middle" fontSize={12} fill={C.exact}>gap</text>
            <text x={(box.left + x(proven)) / 2} y={box.bottom - 11} textAnchor="middle" fontSize={12} fill={C.exact}>proved</text>
          </>
        )}
      </Chart>
      <DemoControls>
        <OptionGroup aria-label="Gauge group" options={[{ value: '3', label: 'SU(3)' }, { value: '2', label: 'SU(2)' }] as const} value={group} onValueChange={setGroup} />
        <LabeledSlider label="Coupling β" value={pos} displayValue={beta < 1 ? beta.toFixed(3) : beta.toFixed(2)} min={0} max={1} step={0.005} onValueChange={setPos} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={Number.isFinite(here.fm) ? `${here.fm >= 0.001 ? here.fm.toFixed(3) : here.fm.toFixed(5)}` : '–'} label="spacing at your β, in fm" />
          <DemoStat value={proven.toFixed(3)} label="edge of the proved range" tone="emerald" />
          <DemoStat value={`${Math.round(last.beta / proven)} ×`} label="from there to the finest lattice plotted" tone="amber" />
        </div>
        <DemoCallout tone={zone === 'proven' ? 'emerald' : zone === 'data' ? 'amber' : undefined}>
          {zone === 'proven' ? (
            <><strong>Here the gap is a theorem.</strong> At the edge of this range the spacing is about {edge.toFixed(2)} fm, and the charge radius of a proton is {PROTON} fm. A lattice this coarse has no room for any detail inside a particle.</>
          ) : zone === 'gap' ? (
            <><strong>No theorem in this stretch.</strong> {here.source === 'expansion' ? 'The expansion still works as a calculation, and simulations agree with it, but the proof’s estimates have run out.' : 'Strong coupling is failing and the continuum behaviour has not started. Simulations pass through without trouble.'}</>
          ) : zone === 'data' ? (
            <><strong>This is where the numbers come from.</strong> The spacing is {here.fm.toFixed(3)} fm, fine enough to extrapolate. The gap is measured to about a per cent and proved nowhere.</>
          ) : (
            <><strong>Past the finest lattice plotted.</strong> Raising β by 1 divides the spacing by about {(spacingFm(n, beta).fm / spacingFm(n, beta + 1).fm).toFixed(1)}. A proof has to hold all the way out, with a gap that stays above zero in GeV while a tends to zero.</>
          )}
        </DemoCallout>
        <DemoNote>
          Proved range: Shen, Zhu and Zhu, arXiv:2204.12737 (2022), β &lt; N²/48 in four dimensions after converting their normalisation. Other proofs have other constants, and all need strong coupling. Lattices: Athenodorou and Teper, arXiv:2106.00364, with √σ = 440 MeV.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
