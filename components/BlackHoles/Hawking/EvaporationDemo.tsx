'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MASS_EVAPORATING_NOW, evaporationHistory, evaporationTime, hawkingPower, hawkingTemperature, massEvaporatingIn } from '@/lib/black-holes/hawking';
import { AGE_OF_UNIVERSE_YEARS, C, YEAR, formatDuration, sci, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, PlayButtons, clamp, decades, disc, drawAxes, drawCurve, label, makePlot, pow10, useCanvas, useSimLoop, vmark } from '../shared/kit';

/**
 * A primordial black hole evaporating from its birth, early in the Big Bang, to its end. The mass
 * loss dM/dt = −P(M)/c² is integrated numerically (RK4) and drawn over the closed form
 * M(t) = M₀(1 − t/τ)^(1/3); time runs on a log scale from one second to a hundred billion years.
 */

const T_LO = Math.log10(1 / YEAR);
const T_HI = 11;
const M_LO = 9;
const M_HI = 13;
/** One megaton of TNT, J. */
const MEGATON = 4.184e15;
const LAST_SECOND_J = massEvaporatingIn(1) * C * C;

export function EvaporationDemo() {
  const [logM0, setLogM0] = useState(Math.log10(MASS_EVAPORATING_NOW));
  const [logT, setLogT] = useState(T_LO);
  const [running, setRunning] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);

  const m0 = 10 ** logM0;
  const tau = evaporationTime(m0);
  const history = useMemo(() => evaporationHistory(m0, 240), [m0]);
  const t = 10 ** logT * YEAR;
  const left = t >= tau ? 0 : m0 * Math.cbrt(1 - t / tau);
  const gone = left === 0;
  const ageS = AGE_OF_UNIVERSE_YEARS * YEAR;
  const nowLeft = ageS >= tau ? 0 : Math.cbrt(1 - ageS / tau);

  useSimLoop(
    (dt) => {
      setLogT((v) => {
        const next = v + dt * 1.6;
        if (next >= T_HI) {
          setRunning(false);
          return T_HI;
        }
        return next;
      });
    },
    running,
    frameRef,
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [T_LO, T_HI], [M_LO - 2, M_HI + 0.3], { left: 58, right: 14, top: 16, bottom: 40 });
      drawAxes(ctx, plot, decades(10 ** T_LO, 10 ** T_HI, width < 500 ? 4 : 2), decades(10 ** (M_LO - 2), 10 ** M_HI, 2), {
        xLabel: 'time since the hole formed (years)',
        yLabel: 'mass (kg)',
        fmtX: pow10,
        fmtY: pow10,
      });
      const today = Math.log10(AGE_OF_UNIVERSE_YEARS);
      vmark(ctx, plot.x(today), plot.top, plot.top + plot.height, INK.data);
      label(ctx, 'today', plot.x(today) - 5, plot.top + 12, INK.data, 'right');
      const floor = M_LO - 2;
      const exact: [number, number][] = [];
      for (let x = T_LO; x <= T_HI; x += 0.02) {
        const s = 10 ** x * YEAR;
        if (s >= tau) break;
        exact.push([x, Math.max(floor, Math.log10(m0 * Math.cbrt(1 - s / tau)))]);
      }
      if (Math.log10(tau / YEAR) < T_HI) exact.push([Math.log10(tau / YEAR), floor]);
      drawCurve(ctx, plot, exact, INK.exact, 1.4, [6, 4]);
      const numeric: [number, number][] = history.filter((p) => p.t > 0 && p.m > 0).map((p) => [Math.log10(p.t / YEAR), Math.log10(p.m)]);
      drawCurve(ctx, plot, numeric, INK.gr, 2.4);
      if (!gone) disc(ctx, plot.x(logT), plot.y(Math.log10(left)), 6, INK.light);
      else {
        const end = Math.log10(tau / YEAR);
        if (end >= T_LO) disc(ctx, plot.x(end), plot.y(floor), 6, INK.captured);
      }
    },
    [logM0, logT, history],
  );

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <CanvasBox>
          <canvas
            ref={ref}
            className="h-[280px] w-full sm:h-[320px]"
            role="img"
            aria-label={`A black hole born with ${sci(m0, 2)} kilograms evaporates completely after ${formatDuration(tau)}`}
          />
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="Mass at birth" aria-label="Mass at birth, as a power of ten in kilograms" value={logM0} displayValue={`${sci(m0, 2)} kg`} min={M_LO} max={M_HI} step={0.01} onValueChange={setLogM0} />
        <LabeledSlider
          label="Time since it formed"
          aria-label="Time since the hole formed, as a power of ten in years"
          value={logT}
          displayValue={formatDuration(Number(t.toPrecision(6)))}
          min={T_LO}
          max={T_HI}
          step={0.01}
          onValueChange={(v) => {
            setRunning(false);
            setLogT(v);
          }}
        />
        <PlayButtons running={running} onToggle={() => { if (!running && logT >= T_HI - 1e-6) setLogT(T_LO); setRunning(!running); }} onReset={() => { setRunning(false); setLogT(T_LO); }}>
          <ActionButton onClick={() => setLogM0(Math.log10(MASS_EVAPORATING_NOW))}>Ends today</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={gone ? 'gone' : `${sci(left, 3)} kg`} label="mass left" tone="teal" />
          <DemoStat value={gone ? '—' : `${sci(hawkingTemperature(left), 3)} K`} label="temperature" tone="amber" />
          <DemoStat className="col-span-2 sm:col-span-1" value={gone ? '—' : `${sci(hawkingPower(left), 3)} W`} label="power, photons only" />
          <DemoStat className="col-span-2 sm:col-span-1" value={formatDuration(tau)} label="whole lifetime" tone="fuchsia" />
        </div>
        <DemoCallout>
          {tau < ageS * 0.98 ? (
            <>
              A hole born with {sci(m0, 2)} kg would already be gone: it vanished {formatDuration(tau)} after it formed, {trim(ageS / tau)} times sooner than the age of the universe. Nearly all its
              mass goes in a final flash, because it shrinks fastest when it is smallest and hottest.
            </>
          ) : tau > ageS * 1.02 ? (
            <>
              A hole born with {sci(m0, 2)} kg is still here today with {trim(100 * nowLeft)}% of its mass, glowing at {sci(hawkingTemperature(m0 * nowLeft), 2)} K. It will last{' '}
              {formatDuration(tau - ageS)} more.
            </>
          ) : (
            <>
              A hole born with about {sci(m0, 2)} kg lasts the age of the universe: if any formed in the Big Bang with this mass, they would be ending now. Its last second alone releases about{' '}
              {sci(LAST_SECOND_J, 2)} J, some {sci(LAST_SECOND_J / MEGATON, 2)} megatons of TNT.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>numerical integration of dM/dt = −P/c²</Key>
          <Key colour={INK.exact} dashed>
            M₀(1 − t/τ)¹ᐟ³
          </Key>
          <Key colour={INK.data} dashed>
            the age of the universe, {trim(AGE_OF_UNIVERSE_YEARS / 1e9)} billion years
          </Key>
        </Legend>
        <DemoNote>
          Photons only, with no greybody factors. Counting every kind of particle the hole can emit, the mass that ends today is a few times larger, about 5 × 10¹¹ kg (Don Page,
          1976). No evaporating black hole has been seen.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
