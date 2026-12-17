'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, FONT, PixelSvg, WRAP_STAT, superscript } from '@/components/CollatzConjecture/shared/chart';
import { ANTIHYDRA_CODE, CHAMPIONS, TuringRun } from '@/lib/collatz/turing';
import { PLANCK_STEP, PLANCK_TIME, minEnergy, stepDuration } from '@/lib/computation/zeno';
import { INK } from '../shared/palette';

/**
 * A Zeno machine runs step k in 2⁻ᵏ seconds. Slide through its steps: the chart shows each step's
 * duration on a logarithmic scale against the Planck time, and a real Turing machine runs alongside
 * for the same number of steps. BB(4) halts long before the steps become physically meaningless;
 * BB(5) and Antihydra do not.
 */

const MAX_K = 240;
/** The Sun's luminosity in watts (IAU 2015 nominal value): the energy it radiates in one second. */
const SUN_JOULES = 3.828e26;

type MachineId = 'bb4' | 'bb5' | 'antihydra';

const MACHINES: Record<MachineId, { label: string; code: string; needs: string }> = {
  bb4: { label: 'BB(4)', code: CHAMPIONS.find((c) => c.id === 'bb4')!.code, needs: 'halts after 107 steps' },
  bb5: { label: 'BB(5)', code: CHAMPIONS.find((c) => c.id === 'bb5')!.code, needs: 'halts after 47,176,870 steps' },
  antihydra: { label: 'Antihydra', code: ANTIHYDRA_CODE, needs: 'halts only if a Collatz-like question has an unexpected answer' },
};

/** x as "m × 10ᵉ" with two significant figures, deterministic for hydration. */
function sci(x: number): string {
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(x));
  const m = x / 10 ** e;
  const mm = m.toFixed(1);
  if (mm === '10.0') return `1.0 × 10${superscript(e + 1)}`;
  return `${mm} × 10${superscript(e)}`;
}

export function ZenoDemo() {
  const [k, setK] = useState(100);
  const [id, setId] = useState<MachineId>('bb4');
  const m = MACHINES[id];

  const run = useMemo(() => {
    const r = new TuringRun(m.code);
    r.run(k);
    return { steps: r.steps, halted: r.halted, ones: r.ones };
  }, [m.code, k]);

  const tau = stepDuration(Math.max(k, 1));
  const energy = minEnergy(tau);
  const pastPlanck = k >= PLANCK_STEP;
  const pastSun = energy > SUN_JOULES;

  let tone: 'teal' | 'emerald' | 'orange' | 'rose' = 'teal';
  let callout: string;
  if (run.halted) {
    tone = 'emerald';
    callout = `${m.label} halted at step ${run.steps}, ${run.steps < PLANCK_STEP ? `before step ${PLANCK_STEP}, where a step would last less than the Planck time` : 'past the Planck time'}. A Zeno machine sees it halt within the second, but an ordinary computer runs ${run.steps} steps in well under a microsecond anyway.`;
  } else if (k === 0) {
    callout = `Step k takes 2⁻ᵏ seconds, so all infinitely many steps fit in one second. Slide to run the Zeno machine; ${m.label} ${m.needs}.`;
  } else if (pastSun) {
    tone = 'rose';
    callout = `Step ${k} lasts 2${superscript(-k)} seconds, and by the Margolus–Levitin bound needs more energy than the Sun radiates in a second. ${m.label} has done ${k} steps and ${m.needs}.`;
  } else if (pastPlanck) {
    tone = 'orange';
    callout = `Step ${k} would last ${sci(tau)} seconds, below the Planck time of ${sci(PLANCK_TIME)} s, where known physics no longer describes anything. ${m.label} has done only ${k} steps and ${m.needs}.`;
  } else {
    callout = `After ${k} steps, 1 − 2${superscript(-k)} of the second has passed. ${m.label} is still running; it ${m.needs}.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={230} label="Duration of each Zeno step on a logarithmic scale, against the Planck time.">
          {(w, h) => {
            const box = { left: 52, right: w - 12, top: 12, bottom: h - 36 };
            const x = (v: number) => box.left + (v / MAX_K) * (box.right - box.left);
            const yLo = -75;
            const y = (lg: number) => box.top + (lg / yLo) * (box.bottom - box.top);
            const lg = (step: number) => -step * Math.log10(2);
            const planckY = y(Math.log10(PLANCK_TIME));
            return (
              <>
                <Axes
                  box={box}
                  x={x}
                  y={y}
                  xTicks={[0, 40, 80, 120, 160, 200, 240]}
                  yTicks={[0, -15, -30, -45, -60, -75]}
                  formatY={(v) => (v === 0 ? '1 s' : `10${superscript(v)}`)}
                  xLabel="step k"
                />
                <rect x={x(PLANCK_STEP)} y={planckY} width={box.right - x(PLANCK_STEP)} height={box.bottom - planckY} fill={INK.reject} opacity={0.08} />
                <line x1={box.left} x2={box.right} y1={planckY} y2={planckY} stroke={INK.reject} strokeDasharray="5 4" />
                <text x={box.right - 4} y={planckY - 5} textAnchor="end" fontSize={FONT.tick} fill={INK.reject}>
                  Planck time
                </text>
                <line x1={x(0)} y1={y(0)} x2={x(MAX_K)} y2={y(lg(MAX_K))} stroke={INK.dim} strokeWidth={1.5} />
                <line x1={x(0)} y1={y(0)} x2={x(k)} y2={y(lg(k))} stroke={INK.machine} strokeWidth={2.5} />
                <circle cx={x(k)} cy={y(lg(k))} r={5} fill={INK.current} />
                {id === 'bb4' && (
                  <g>
                    <line x1={x(107)} x2={x(107)} y1={box.top} y2={box.bottom} stroke={INK.accept} strokeDasharray="3 3" />
                    <text x={x(107) - 4} y={box.top + 12} textAnchor="end" fontSize={FONT.tick} fill={INK.accept}>
                      BB(4) halts
                    </text>
                  </g>
                )}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Machine"
          value={id}
          onValueChange={setId}
          options={(Object.keys(MACHINES) as MachineId[]).map((v) => ({ value: v, label: MACHINES[v].label }))}
        />
        <LabeledSlider label="Zeno steps taken" value={k} min={0} max={MAX_K} onValueChange={setK} displayValue={k} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run.halted ? `halted at ${run.steps}` : `${run.steps} steps`} label={m.label} tone={run.halted ? 'emerald' : undefined} className={WRAP_STAT} />
          <DemoStat value={k === 0 ? '—' : `${sci(tau)} s`} label="Last step lasts" tone={pastPlanck ? 'rose' : undefined} className={WRAP_STAT} />
          <DemoStat value={k === 0 ? '—' : `${sci(energy)} J`} label="Energy for that step" tone={pastSun ? 'rose' : undefined} className={WRAP_STAT} />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Step k lasts 2⁻ᵏ s; the Planck time, about {sci(PLANCK_TIME)} s, falls between steps {PLANCK_STEP - 1} and {PLANCK_STEP}. The energy is the Margolus–Levitin minimum
          πħ/(2τ) for a step of length τ. For comparison, the Sun radiates about {sci(SUN_JOULES)} J each second.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
