'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { betaCoefficients, helicityContribution, runCoupling } from '@/lib/yang-mills/running';
import { Chart, Stage } from '../shared/Chart';
import { C } from '../shared/palette';

const DOWN = -3;
const UP = 5;

/** Choose the particles and see the sign of the beta function, and the coupling it leads to. */
export function ScreenOrNot() {
  const [colours, setColours] = useState(3);
  const [fermions, setFermions] = useState(0);
  const [scalars, setScalars] = useState(0);
  const [alpha, setAlpha] = useState(0.12);
  const b = betaCoefficients({ colours, fermions, scalars });
  const abelian = colours === 1;
  const T = abelian ? 1 : 0.5;
  const CA = abelian ? 0 : colours;
  const bars = [
    { name: 'gluons', charge: helicityContribution(1, CA).charge, spin: helicityContribution(1, CA).spin },
    { name: 'quarks', charge: 2 * fermions * helicityContribution(0.5, T).charge, spin: 2 * fermions * helicityContribution(0.5, T).spin },
    { name: 'scalars', charge: scalars * helicityContribution(0, T).charge, spin: 0 },
    { name: 'total b₀', charge: b.b0, spin: 0 },
  ];
  const up = runCoupling(alpha, b, UP);
  const down = runCoupling(alpha, b, DOWN);
  const curve = [...down.slice(1).reverse(), ...up];
  const strong = curve.find((p) => p[1] >= 1);

  return (
    <DemoFrame>
      <div className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Stage height={300} label={`Contributions to b zero: gluons ${b.gluons.toFixed(2)}, quarks ${b.fermions.toFixed(2)}, scalars ${b.scalars.toFixed(2)}, total ${b.b0.toFixed(2)}`}>
          {(w, h) => {
            const top = Math.max(8, ...bars.map((x) => Math.abs(x.charge) + Math.abs(x.spin)));
            const mid = h / 2 + 4;
            const sy = (h / 2 - 48) / top;
            const bw = Math.min(46, w / 6);
            return (
              <>
                <text x={12} y={18} fontSize={12} fill={C.text}>weaker at short distance ↑</text>
                <text x={12} y={h - 10} fontSize={12} fill={C.text}>stronger at short distance ↓</text>
                <line x1={10} x2={w - 10} y1={mid} y2={mid} stroke={C.dim} />
                {bars.map((x, i) => {
                  const cx = ((i + 0.5) * w) / bars.length;
                  const total = x.charge + x.spin;
                  const last = i === 3;
                  const draw = (v: number, color: string, dx: number, width: number) => <rect x={cx + dx} y={v > 0 ? mid - v * sy : mid} width={width} height={Math.max(0.5, Math.abs(v) * sy)} fill={color} rx={2} />;
                  return (
                    <g key={x.name}>
                      {last ? draw(x.charge, C.gauge, -bw / 2, bw) : (
                        <>
                          {draw(x.charge, C.matter, -bw / 2, bw / 2 - 1)}
                          {draw(x.spin, C.data, 1, bw / 2 - 1)}
                        </>
                      )}
                      <text x={cx} y={34} textAnchor="middle" fontSize={11.5} fill={C.text}>{x.name}</text>
                      <text x={cx} y={h - 28} textAnchor="middle" fontSize={12} fontWeight={700} fill={last ? C.gauge : C.text}>{total > 0 ? '+' : ''}{total.toFixed(1)}</text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </Stage>
        <Chart
          label="Coupling against energy"
          x={[DOWN, UP]}
          y={[0, 1]}
          xLabel="energy, in powers of ten from the start"
          yLabel="coupling α = g²/4π"
          height={300}
          series={[
            { kind: 'line', color: C.gauge, name: 'running coupling, two loops', points: curve, width: 2.6 },
            { kind: 'dots', color: C.data, name: 'starting value', points: [[0, alpha]] },
          ]}
        />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 bg-[#0a0a1a] px-4 pb-2 text-xs text-slate-300">
        <span><span style={{ color: C.matter }}>■</span> charge, which screens</span>
        <span><span style={{ color: C.data }}>■</span> spin, which magnetises</span>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Colours N" value={colours} displayValue={abelian ? 'U(1)' : `SU(${colours})`} min={1} max={6} step={1} onValueChange={setColours} />
          <LabeledSlider label="Kinds of quark (spin ½)" tone="blue" value={fermions} displayValue={`${fermions}`} min={0} max={24} step={1} onValueChange={setFermions} />
          <LabeledSlider label="Kinds of charged scalar (spin 0)" tone="purple" value={scalars} displayValue={`${scalars}`} min={0} max={12} step={1} onValueChange={setScalars} />
          <LabeledSlider label="Coupling at the start" tone="amber" value={alpha} displayValue={alpha.toFixed(2)} min={0.03} max={0.5} step={0.01} onValueChange={setAlpha} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={b.b0.toFixed(2)} label="b₀ = 11N/3 − 2n_f/3 − n_s/6" alarming={b.b0 <= 0} />
          <DemoStat value={b.b1.toFixed(1)} label="second coefficient b₁" tone="violet" />
        </div>
        <DemoCallout tone={b.b0 > 0 ? 'emerald' : 'rose'}>
          {abelian ? (
            fermions + scalars === 0 ? <><strong>Light alone does not run.</strong> Photons have no charge, so with no matter about nothing changes the coupling.</> : <><strong>Electromagnetism: charge screens.</strong> Pairs in the vacuum line up to hide the charge, so closer in you see more of it. The coupling grows with energy and the formula eventually breaks down.</>
          ) : b.b0 > 0 && b.b1 < 0 ? (
            <><strong>Barely free.</strong> b₀ is still positive but b₁ is negative, so towards low energy the coupling levels off at a fixed value. William Caswell in 1974, and Tom Banks and Alex Zaks in 1982, pointed out that such a theory need have no mass gap.</>
          ) : b.b0 > 0 ? (
            <><strong>Asymptotically free.</strong> Gluons carry charge, which screens, and spin 1, which does the opposite twelve times as strongly. {strong ? `The coupling reaches 1 about ${Math.abs(strong[0]).toFixed(1)} powers of ten below the start, and there this calculation stops being reliable.` : 'Towards low energy the coupling grows, slowly here.'}</>
          ) : (
            <><strong>Too much matter.</strong> The quarks and scalars have won and the coupling grows with energy. For SU({colours}) with no scalars, freedom lasts up to {Math.ceil((11 * colours) / 2) - 1} kinds of quark.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
