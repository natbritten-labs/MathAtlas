'use client';

import { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import {
  BLOOD_FREQUENCIES,
  BLOOD_TYPES,
  bloodCompatible,
  donorMatchChance,
  poolComposition,
  randomPool,
  solvePool,
  type BloodType,
} from '@/lib/auctions-and-market-design/kidney';
import { KIDNEY_PAIRED_DONATION } from '@/lib/auctions-and-market-design/data';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';

/**
 * Why some patients wait: the ABO compatibility grid, the chance a random
 * donor suits each patient, who ends up in exchange pools, and who is left
 * unmatched after the exchange has done its best.
 */

const TYPE_COLORS: Record<BloodType, string> = { O: '#f472b6', A: '#38bdf8', B: '#a78bfa', AB: '#a3e635' };

/** Share of each patient type left without a transplant over many solved pools. */
function whoWaits(seed: number): Record<BloodType, { inPool: number; left: number }> {
  const out = Object.fromEntries(BLOOD_TYPES.map((t) => [t, { inPool: 0, left: 0 }])) as Record<BloodType, { inPool: number; left: number }>;
  const rand = mulberry32(seed);
  for (let k = 0; k < 40; k++) {
    const { pool, edges } = randomPool(rand, 16, 0);
    const got = new Set(solvePool(pool, edges, 3, 0).exchanges.flatMap((e) => e.nodes));
    for (const p of pool) {
      out[p.patient].inPool++;
      if (!got.has(p.id)) out[p.patient].left++;
    }
  }
  return out;
}

export function BloodTypeBarriers() {
  const [patient, setPatient] = useState<BloodType>('O');
  const [pra, setPra] = useState(0.05);
  const [waits, setWaits] = useState<Record<BloodType, { inPool: number; left: number }> | null>(null);
  const comp = useMemo(() => poolComposition(), []);

  useEffect(() => {
    const t = window.setTimeout(() => setWaits(whoWaits(17)), 40);
    return () => window.clearTimeout(t);
  }, []);

  const chance = donorMatchChance(patient, pra);
  const leftShare = (t: BloodType) => (waits && waits[t].inPool > 0 ? waits[t].left / waits[t].inPool : NaN);
  const [fy22, fy23] = KIDNEY_PAIRED_DONATION;

  const bar = (v: number, color: string, label: string) => (
    <div key={label} className="flex items-center gap-2 text-xs">
      <span className="w-28 shrink-0 text-slate-400">{label}</span>
      <span className="relative h-3.5 flex-1 rounded-sm" style={{ background: 'rgba(148,163,184,0.1)' }}>
        <span className="absolute inset-y-0 left-0 rounded-sm" style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%`, background: color }} />
      </span>
      <span className="w-10 text-right tabular-nums text-slate-200">{Number.isFinite(v) ? `${Math.round(v * 100)}%` : '…'}</span>
    </div>
  );

  return (
    <DemoFrame>
      <div className="grid gap-5 p-4 md:grid-cols-[auto_1fr]" style={{ background: INK.background }}>
        <div>
          <div className="mb-1 text-xs text-slate-400">Can this donor (row) give to this patient (column)?</div>
          <table className="border-separate text-xs" style={{ borderSpacing: 3 }}>
            <thead>
              <tr>
                <th />
                {BLOOD_TYPES.map((p) => (
                  <th key={p} className="px-1">
                    <button type="button" onClick={() => setPatient(p)} className="rounded px-2 py-0.5 font-semibold" style={{ color: TYPE_COLORS[p], outline: patient === p ? `1px solid ${TYPE_COLORS[p]}` : 'none' }}>
                      {p}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {BLOOD_TYPES.map((d) => (
                <tr key={d}>
                  <td className="min-w-7 pr-1 font-semibold" style={{ color: TYPE_COLORS[d] }}>
                    {d}
                  </td>
                  {BLOOD_TYPES.map((p) => {
                    const ok = bloodCompatible(d, p);
                    return (
                      <td key={p}>
                        <span
                          className="flex h-9 w-11 items-center justify-center rounded"
                          style={{
                            background: ok ? 'rgba(52,211,153,0.22)' : 'rgba(244,63,94,0.12)',
                            color: ok ? INK.good : INK.bad,
                            border: patient === p ? `1px solid ${TYPE_COLORS[p]}` : '1px solid transparent',
                          }}
                        >
                          {ok ? '✓' : '×'}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-1 text-[11px] text-slate-400">Blood types in the model (roughly US shares): {BLOOD_TYPES.map((t) => `${t} ${Math.round(BLOOD_FREQUENCIES[t] * 100)}%`).join(' · ')}</div>
        </div>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs text-slate-300">Chance a random donor can give to a patient of each type</div>
            {BLOOD_TYPES.map((t) => bar(donorMatchChance(t, pra), TYPE_COLORS[t], `patient ${t}`))}
          </div>
          <div className="space-y-1.5">
            <div className="text-xs text-slate-300">Patients by type: everyone, and in exchange pools</div>
            {BLOOD_TYPES.map((t) => (
              <div key={t} className="space-y-0.5">
                {bar(comp[t].population, `${TYPE_COLORS[t]}88`, `${t}: all patients`)}
                {bar(comp[t].pool, TYPE_COLORS[t], `${t}: in the pool`)}
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <div className="text-xs text-slate-300">Left waiting after the exchange (40 pools of 16 pairs, 3-cycles)</div>
            {BLOOD_TYPES.map((t) => bar(leftShare(t), TYPE_COLORS[t], `patient ${t}`))}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round(chance * 100)}%`} label={`random donors who suit a type ${patient} patient`} tone="amber" />
          <DemoStat value={fy22.transplants.toLocaleString('en-US')} label={`US paired-exchange transplants, FY ${fy22.fiscalYear}`} />
          <DemoStat value={fy23.transplants.toLocaleString('en-US')} label={`FY ${fy23.fiscalYear}, ${Math.round(fy23.shareOfLivingDonor * 100)}% of living-donor kidneys`} />
        </div>
        <DemoCallout>
          {patient === 'O' ? (
            <>
              A type O patient can take only an O kidney, and only {Math.round(chance * 100)}% of random donors suit her at this
              sensitisation. Pairs with O patients are the likeliest to be incompatible, so they make up{' '}
              {Math.round(comp.O.pool * 100)}% of the pool against {Math.round(comp.O.population * 100)}% of patients, and the O
              donors who could help them are snapped up by everyone else.
            </>
          ) : patient === 'AB' ? (
            <>
              A type AB patient can take any kidney, so her own donor almost always suits her and AB patients are rare in pools.
              Her AB donor, though, can give only to other AB patients: a pair with an AB donor is hard to place in a swap.
            </>
          ) : (
            <>
              A type {patient} patient can take {patient} or O kidneys: {Math.round(chance * 100)}% of random donors at this
              sensitisation. Raise the sensitisation slider to see why highly sensitised patients wait longest of all, whatever
              their blood type.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <OptionGroup aria-label="Patient blood type" value={patient} onValueChange={setPatient} options={BLOOD_TYPES.map((t) => ({ value: t, label: `Patient ${t}` }))} />
          <LabeledSlider
            label="Patient’s sensitisation (chance of reacting to a donor)"
            value={pra}
            displayValue={`${Math.round(pra * 100)}%`}
            min={0}
            max={0.95}
            step={0.05}
            onValueChange={setPra}
          />
        </div>
        <DemoNote>
          Compatibility is ABO only; tissue reactions are modelled as a fixed chance per donor. Pool shares are computed exactly
          from the blood-type frequencies and the module’s sensitisation mix (70% of patients at 5%, 20% at 45%, 10% at 90%).
          US figures: HRSA report to Congress, fiscal years 2022 and 2023.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
