'use client';

import { useRef, useState } from 'react';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CURVE_MONTHS, slopeSeries, tenorYield } from '@/lib/finance/bonds';
import { Plot } from '../shared/Plot';
import { StatRow } from '../shared/controls';
import { FIN } from '../shared/palette';

const LAST = CURVE_MONTHS.length - 1;
const SLOPE = slopeSeries();
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const name = (i: number) => `${MONTHS[+CURVE_MONTHS[i].date.slice(5, 7) - 1]} ${CURVE_MONTHS[i].date.slice(0, 4)}${i === LAST ? ` (to the ${+CURVE_MONTHS[i].date.slice(8, 10)}th)` : ''}`;
const find = (ym: string) => Math.max(0, CURVE_MONTHS.findIndex((m) => m.date.startsWith(ym)));
const MOMENTS = [
  { label: 'Steep: April 1992', at: find('1992-04') },
  { label: 'Inverted: February 2007', at: find('2007-02') },
  { label: 'Near zero: July 2020', at: find('2020-07') },
  { label: 'Deepest inversion: May 2023', at: find('2023-05') },
  { label: 'Latest', at: LAST },
];
const tenor = (t: number) => (t < 1 ? `${Math.round(t * 12)} mo` : `${t} yr`);

/** The US Treasury yield curve at the end of every month since 1990, and its slope. */
export function YieldCurveDemo() {
  const [at, setAt] = useState(LAST);
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  useLoop(box, playing, (dt) => {
    clock.current += dt;
    if (clock.current < 0.1) return;
    clock.current = 0;
    setAt((i) => Math.min(LAST, i + 1));
    if (at >= LAST - 1) setPlaying(false);
  });
  const month = CURVE_MONTHS[at];
  const slope = SLOPE[at][1];
  const go = (i: number) => {
    setPlaying(false);
    setAt(i);
  };
  const pick = (t: number) => {
    let best = 0;
    SLOPE.forEach(([u], i) => {
      if (Math.abs(u - t) < Math.abs(SLOPE[best][0] - t)) best = i;
    });
    go(best);
  };
  const inverted = slope < 0;
  const one = (v: number | null) => (v === null ? 'not sold' : `${v.toFixed(2)}%`);

  return (
    <DemoFrame>
      <div ref={box}>
        <Plot
          label={`US Treasury yields at the end of ${name(at)}: ${month.points.map(([t, v]) => `${tenor(t)} ${v}%`).join(', ')}.`}
          x={[0.2, 32]}
          y={[0, 9.5]}
          logX
          height={290}
          xTicks={[0.25, 0.5, 1, 2, 5, 10, 30]}
          fx={tenor}
          fy={(v) => `${v}%`}
          xLabel="Time until the bond is repaid"
          yLabel={`Yield at the end of ${name(at)}`}
          readout={false}
          legend={false}
          lines={[{ pts: month.points, color: inverted ? FIN.loss : FIN.bond, width: 2.8 }]}
          points={month.points.map(([x, y]) => ({ x, y, color: inverted ? FIN.loss : FIN.bond, r: 4 }))}
        />
        <Plot
          label={`Ten-year yield less three-month yield since 1990. At the end of ${name(at)} it was ${slope.toFixed(2)} points.`}
          x={[1990, 2027]}
          y={[-2.2, 4.2]}
          height={170}
          yLabel="10-year less 3-month yield, points"
          fx={(v) => String(Math.round(v))}
          fy={(v) => String(v).replace('-', '−')}
          readout={false}
          legend={false}
          onPick={pick}
          areas={[{ pts: SLOPE.map(([t, v]) => [t, Math.min(0, v)] as [number, number]), color: 'rgba(251, 113, 133, 0.5)' }]}
          lines={[{ pts: SLOPE, color: FIN.actual, width: 1.6 }]}
          points={[{ x: SLOPE[at][0], y: slope, color: inverted ? FIN.loss : FIN.bond }]}
        />
      </div>
      <DemoControls>
        <StatRow>
          <DemoStat value={one(tenorYield(month, 0.25))} label="3-month yield" tone="cyan" />
          <DemoStat value={one(tenorYield(month, 10))} label="10-year yield" tone="cyan" />
          <DemoStat value={one(tenorYield(month, 30))} label="30-year yield" tone="cyan" />
          <DemoStat value={`${slope < 0 ? '−' : '+'}${Math.abs(slope).toFixed(2)} points`} label="10-year less 3-month" tone={inverted ? 'rose' : 'emerald'} />
        </StatRow>
        <DemoCallout>
          {inverted ? (
            <>The curve is inverted: lending for three months paid more than lending for ten years. Investors accept that when they expect short rates to come down.</>
          ) : slope > 2.5 ? (
            <>A steep curve. Short rates were well below long ones, which usually means the central bank had cut them and investors expected them to rise again.</>
          ) : slope < 0.5 ? (
            <>An almost flat curve: lending for ten years paid only {slope.toFixed(2)} points more than lending for three months.</>
          ) : (
            <>An ordinary upward slope of {slope.toFixed(2)} points. Lenders usually ask for a little more to tie money up for longer.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { if (!playing && at >= LAST) setAt(0); setPlaying(!playing); }}>
            {playing ? 'Pause' : at >= LAST ? 'Play from 1990' : 'Play'}
          </ActionButton>
          {MOMENTS.map((m) => (
            <ActionButton key={m.label} onClick={() => go(m.at)}>
              {m.label}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider label="End of" value={at} displayValue={name(at)} min={0} max={LAST} onValueChange={go} />
        <DemoNote>
          Par yields on US Treasury securities, last business day of each month, from the US Department of the Treasury (latest: {CURVE_MONTHS[LAST].date}). The maturity axis is logarithmic. The 20- and 30-year points are missing when none were
          on offer.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
