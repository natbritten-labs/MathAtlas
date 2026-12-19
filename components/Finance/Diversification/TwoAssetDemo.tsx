'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { leastRiskShare, mixTwo } from '@/lib/finance/portfolio';
import { Plot } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { fmt, pct, pctTick } from '../shared/format';
import { FIN } from '../shared/palette';

/** Two assets mixed in any proportion, at any correlation, in the risk-return plane. */
export function TwoAssetDemo() {
  const [a, setA] = useState({ mean: 0.08, sd: 0.18 });
  const [b, setB] = useState({ mean: 0.05, sd: 0.12 });
  const [rho, setRho] = useState(0.1);
  const [w, setW] = useState(0.5);
  const now = mixTwo(a, b, rho, w);
  const best = leastRiskShare(a, b, rho);
  const low = mixTwo(a, b, rho, best);
  const curve = (r: number) => Array.from({ length: 101 }, (_, i) => mixTwo(a, b, r, i / 100)).map((p) => [p.sd, p.mean] as [number, number]);
  const average = w * a.sd + (1 - w) * b.sd;
  const saved = average - now.sd;
  const hiX = Math.max(a.sd, b.sd) * 1.2 + 0.01;
  const ys = [a.mean, b.mean];
  const lowest = Math.min(a.sd, b.sd);

  return (
    <DemoFrame>
      <Plot
        label={`${pct(w, 0)} in A and ${pct(1 - w, 0)} in B at a correlation of ${fmt(rho, 2)}: expected return ${pct(now.mean, 1)}, risk ${pct(now.sd, 1)}.`}
        x={[0, hiX]}
        y={[Math.max(0, Math.min(...ys) - 0.02), Math.max(...ys) + 0.02]}
        height={310}
        xLabel="Risk (standard deviation of a year’s return)"
        yLabel="Expected return a year"
        fx={pctTick}
        fy={pctTick}
        readout={false}
        lines={[
          { pts: curve(1), color: FIN.actual, dash: true, width: 1.2, opacity: 0.6, label: 'correlation 1 and −1' },
          { pts: curve(-1), color: FIN.actual, dash: true, width: 1.2, opacity: 0.6 },
          { pts: curve(rho), color: FIN.stock, label: `every mix at correlation ${fmt(rho, 2)}`, width: 2.8 },
        ]}
        points={[
          { x: a.sd, y: a.mean, color: FIN.option, label: 'A' },
          { x: b.sd, y: b.mean, color: FIN.bond, label: 'B' },
          { x: low.sd, y: low.mean, color: FIN.model, hollow: true },
          { x: now.sd, y: now.mean, color: FIN.stock, r: 7 },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={pct(now.mean, 2)} label="expected return of your mix" tone="emerald" />
          <DemoStat value={pct(now.sd, 2)} label="risk of your mix" />
          <DemoStat value={pct(average, 2)} label="average of the two risks" tone="amber" />
          <DemoStat value={`${pct(best, 0)} A`} label="mix with the least risk (hollow dot)" tone="amber" />
        </StatRow>
        <DemoCallout>
          {w === 0 || w === 1 ? (
            <>Everything is in {w === 1 ? 'A' : 'B'}, so nothing is spread. Move the share to follow the curve between the two.</>
          ) : rho > 0.995 ? (
            <>At a correlation of 1 the two always move together, so mixing them only averages their risks. The curve is a straight line.</>
          ) : low.sd < 0.0005 ? (
            <>With a correlation of −1 the two cancel. At {pct(best, 1)} in A the risk disappears altogether, and you would still expect {pct(low.mean, 1)} a year. Pairs like this are very hard to find in practice.</>
          ) : now.sd < lowest - 1e-6 ? (
            <>
              Your mix has less risk than either asset on its own: {pct(now.sd, 1)}, against {pct(a.sd, 0)} for A and {pct(b.sd, 0)} for B. The return is still the plain average of the two.
            </>
          ) : (
            <>
              The return of a mix is the average of the two returns, but the risk is {pct(saved, 1)} less than the average of the two risks. Good and bad years partly cancel whenever the correlation is below 1.
            </>
          )}
        </DemoCallout>
        <ControlGrid columns={2}>
          <LabeledSlider label="Share in A" value={w} displayValue={pct(w, 0)} min={0} max={1} step={0.01} onValueChange={setW} />
          <LabeledSlider label="Correlation between A and B" value={rho} displayValue={fmt(rho, 2)} min={-1} max={1} step={0.05} onValueChange={(v) => setRho(+v.toFixed(2))} />
          <RateSlider label="A: expected return" value={a.mean} onValue={(mean) => setA({ ...a, mean })} min={0.01} max={0.15} step={0.005} digits={1} tone="orange" />
          <RateSlider label="B: expected return" value={b.mean} onValue={(mean) => setB({ ...b, mean })} min={0.01} max={0.15} step={0.005} digits={1} tone="cyan" />
          <RateSlider label="A: risk" value={a.sd} onValue={(sd) => setA({ ...a, sd })} min={0.01} max={0.4} step={0.01} digits={0} tone="orange" />
          <RateSlider label="B: risk" value={b.sd} onValue={(sd) => setB({ ...b, sd })} min={0.01} max={0.4} step={0.01} digits={0} tone="cyan" />
        </ControlGrid>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setW(Math.round(best * 100) / 100)}>Go to the least risk</ActionButton>
        </div>
        <DemoNote>A and B are invented. The shares run from 0 to 1, so nothing is borrowed or sold short.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
