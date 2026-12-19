'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { GEV_PER_FM_IN_NEWTONS, isBroken, pairEnergy, pairForce, type ChargePair } from '@/lib/yang-mills/strings';
import { Chart, Stage } from '../shared/Chart';
import { C } from '../shared/palette';

const KINDS: { value: ChargePair; label: string; mark: [string, string] }[] = [
  { value: 'heavy', label: 'Quarks in pure Yang–Mills', mark: ['q', 'q̄'] },
  { value: 'light', label: 'Quarks, with light quarks about', mark: ['q', 'q̄'] },
  { value: 'adjoint', label: 'Gluon charges', mark: ['g', 'g'] },
  { value: 'electric', label: 'Electric charges', mark: ['+', '−'] },
];
const MAX = 2.4;

/** Drag two charges apart and watch the field between them. */
export function PullApart() {
  const svg = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);
  const [kind, setKind] = useState<ChargePair>('heavy');
  const [r, setR] = useState(0.9);
  const broken = isBroken(kind, r);
  const energy = pairEnergy(kind, r);
  const force = pairForce(kind, r) * GEV_PER_FM_IN_NEWTONS;
  const tonnes = force / 9806.65;
  const mark = KINDS.find((k) => k.value === kind)!.mark;
  const move = (clientX: number) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return;
    const half = Math.abs(clientX - box.left - box.width / 2);
    setR(Math.round(Math.min(MAX, Math.max(0.15, (half / (box.width / 2 - 26)) * MAX)) * 100) / 100);
  };
  const series = KINDS.filter((k) => k.value !== 'electric').map((k) => ({
    kind: 'line' as const,
    color: k.value === kind ? C.gauge : C.faint,
    name: k.value === kind ? 'energy' : undefined,
    width: k.value === kind ? 2.8 : 1.4,
    points: Array.from({ length: 120 }, (_, i) => 0.1 + (i * (MAX - 0.1)) / 119).map((x) => [x, pairEnergy(k.value, x)] as const),
  }));

  return (
    <DemoFrame>
      <Stage
        svgRef={svg}
        height={170}
        label="Two charges and the field between them. Drag a charge, or use the slider below."
        style={{ touchAction: 'pan-y', cursor: 'ew-resize' }}
        onPointerDown={(e) => { setDragging(true); e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX); }}
        onPointerMove={(e) => dragging && move(e.clientX)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        {(w, h) => {
          const d = (r / MAX) * (w / 2 - 26);
          const a = w / 2 - d;
          const b = w / 2 + d;
          const y = h / 2 + 6;
          const tube = kind === 'adjoint' ? 17 : 11;
          return (
            <>
              <text x={12} y={18} fontSize={12} fill={C.text}>drag a charge</text>
              {kind === 'electric' &&
                [-60, -40, -22, -7, 7, 22, 40, 60].map((o) => (
                  <path key={o} d={`M${a},${y} Q${w / 2},${y + o * (0.4 + (1.7 * r) / MAX)} ${b},${y}`} fill="none" stroke={C.matter} strokeOpacity={Math.min(1, 0.25 + 0.16 / r)} strokeWidth={1.6} />
                ))}
              {kind !== 'electric' && !broken && (
                <>
                  <rect x={a} y={y - tube} width={b - a} height={2 * tube} rx={tube} fill={C.gauge} opacity={0.28} />
                  {[-0.5, 0, 0.5].map((o) => <line key={o} x1={a} x2={b} y1={y + o * tube} y2={y + o * tube} stroke={C.gauge} strokeWidth={1.6} />)}
                </>
              )}
              {broken &&
                [[a, 1], [b, -1]].map(([x, side]) => (
                  <g key={x}>
                    <rect x={Math.min(x, x + side * 34)} y={y - tube} width={34} height={2 * tube} rx={tube} fill={C.gauge} opacity={0.28} />
                    <circle cx={x + side * 34} cy={y} r={8} fill={C.data} />
                  </g>
                ))}
              {[a, b].map((x, i) => (
                <g key={i}>
                  <circle cx={x} cy={y} r={15} fill={C.matter} />
                  <text x={x} y={y + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.background}>{mark[i]}</text>
                </g>
              ))}
            </>
          );
        }}
      </Stage>
      <Chart
        label="Energy against separation"
        x={[0, MAX]}
        y={[-1, 4]}
        xLabel="separation R, in femtometres"
        yLabel="energy in GeV"
        height={240}
        series={[...series, ...(kind === 'electric' ? [{ kind: 'line' as const, color: C.matter, name: 'energy', width: 2.8, points: Array.from({ length: 80 }, (_, i) => 0.05 + (i * (MAX - 0.05)) / 79).map((x) => [x, pairEnergy('electric', x)] as const) }] : []), { kind: 'dots', color: C.text, points: [[r, energy]] }]}
      />
      <DemoControls>
        <OptionGroup aria-label="Kind of charge" options={KINDS.map(({ value, label }) => ({ value, label }))} value={kind} onValueChange={setKind} itemClassName="h-auto min-h-8 whitespace-normal py-1 text-left" />
        <LabeledSlider label="Separation" tone="blue" value={r} displayValue={`${r.toFixed(2)} fm`} min={0.15} max={MAX} step={0.01} onValueChange={setR} />
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={kind === 'electric' ? `${(energy * 1000).toFixed(2)} MeV` : `${energy.toFixed(2)} GeV`} label="energy of the pair" />
          <DemoStat value={force === 0 ? 'none' : tonnes > 1 ? `${tonnes.toFixed(1)} tonnes` : `${(tonnes * 1000).toFixed(1)} kg`} label="pull, as a weight on Earth" tone="amber" />
        </div>
        <DemoCallout>
          {kind === 'electric' ? (
            <><strong>Field lines spread out.</strong> The pull falls as 1/R², and a finite energy separates the charges completely.</>
          ) : broken ? (
            <><strong>The string has snapped.</strong> {kind === 'light' ? 'Making a light quark and antiquark, the amber discs, costs less than stretching further. You have two mesons, and still no quark on its own.' : 'Gluons from the field, the amber discs, have gathered round each charge and cancelled it. SU(2) strings can hold only charges that gluons cannot screen.'}</>
          ) : kind === 'heavy' ? (
            <><strong>The field stays in a tube.</strong> Its energy grows by about 1 GeV for each femtometre, so the pull settles at a constant {(pairForce('heavy', 5) * GEV_PER_FM_IN_NEWTONS / 9806.65).toFixed(0)} tonnes however far apart the quarks are. In the pure theory nothing can cut it.</>
          ) : (
            <><strong>The tube holds for now.</strong> Keep pulling past about 1.25 fm.</>
          )}
        </DemoCallout>
        <DemoNote>
          A drawn model with measured inputs, not a simulation: σ from √σ = 440 MeV, the −π/(12R) term of a vibrating string, and breaking at 1.25 fm from lattice QCD with two light quarks (Bali and others, 2005). The 8/3 for gluon charges is the
          approximate Casimir scaling seen on the lattice, and its breaking distance is only illustrative.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
