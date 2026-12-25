'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { hill, LIMITS_2025 as LIMITS, predictions, roll, type Hill } from '@/lib/cosmology/inflation';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, PlayButtons, SMALL, Stage, trace, useRunning, useSimLoop } from '../shared/kit';

const HILLS: readonly { value: Hill; label: string }[] = [
  { value: 'plateau', label: 'Plateau' },
  { value: 'square', label: 'Bowl, x²' },
  { value: 'quartic', label: 'Steep bowl, x⁴' },
  { value: 'linear', label: 'Straight slope' },
  { value: 'cosine', label: 'Rolling hills' },
];
const TRACKS = HILLS.map(({ value }) => {
  const p = hill(value);
  const r = roll(p, p.start);
  return { value, points: [50, 52, 54, 56, 58, 60].map((n) => predictions(p, r, n)).filter((v) => v !== null).map((v) => [v.tilt, v.waves] as [number, number]) };
});
const AXES = { x: [0.93, 1], y: [0.0012, 0.6], logY: true, xTicks: [0.94, 0.96, 0.98, 1], yTicks: [0.003, 0.01, 0.03, 0.1, 0.3], xName: 'tilt: less strength in small ripples ←', yName: 'ripples of space itself, r', left: 40 } as const;
/** Let a field roll down a hill, and compare the sky it would leave with the measured one. */
export function RollDemo() {
  const [kind, setKind] = useState<Hill>('plateau');
  const [begin, setBegin] = useState(1);
  const [before, setBefore] = useState(56);
  const [n, setN] = useState(0);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const p = useMemo(() => hill(kind), [kind]);
  const x0 = begin * p.start;
  const r = useMemo(() => roll(p, x0), [p, x0]);
  const found = useMemo(() => predictions(p, r, before), [p, r, before]);
  const last = r.n[r.n.length - 1];
  const rest = useRef(0);
  useEffect(() => {
    setN(0);
    rest.current = 0;
  }, [r]);
  useSimLoop((dt) => {
    if (n < last) return setN((v) => Math.min(last, v + dt * Math.max(3, last / 9)));
    rest.current += dt;
    if (rest.current > 2.5) {
      rest.current = 0;
      setN(0);
    }
  }, running, box);
  const i = clamp(Math.round((n / last) * (r.n.length - 1)), 0, r.n.length - 1);
  const x = r.x[i];
  const [a, b] = [p.range[0], Math.max(p.range[1], x0 + 0.5)];
  const top = Math.max(...trace(p.v, a, b, 60).map(([, y]) => y));
  const tiltOff = found ? Math.abs(found.tilt - LIMITS.tilt) / LIMITS.error : NaN;
  const good = !!found && found.waves < LIMITS.waves && tiltOff < 2;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="A field rolls down its hill">
            <Stage
              label="Energy of the field against its value, with the field rolling down"
              height={(w) => clamp(w * 0.94, 310, 400)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [a, b], y: [0, top * 1.16], xTicks: [], yTicks: [], xName: 'value of the field', yName: 'energy of empty space', left: 14, bottom: 28 });
                const curve = trace(p.v, a, b, 200);
                c.fill(curve, 'rgba(232, 121, 249, 0.1)');
                c.curve(curve, INK.energy, 2.6);
                if (found) {
                  // The stretch in which the ripples were made that we see in the sky.
                  const end = predictions(p, r, Math.max(1, before - 8));
                  if (end) c.curve(trace(p.v, Math.min(end.x, found.x), Math.max(end.x, found.x), 30), INK.light, 6);
                  label(ctx, 'our sky', c.X(found.x), c.Y(p.v(found.x)) + 20, INK.light, 'center', SMALL);
                }
                disc(ctx, c.X(x), c.Y(p.v(x)) - 10, 9, INK.model);
              }}
            />
          </Panel>
          <Panel title="The sky it leaves behind">
            <Stage
              label="Tilt of the ripples and strength of gravitational waves, compared with measurements"
              height={(w) => clamp(w * 0.94, 310, 400)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { ...AXES, yText: (v) => String(v) });
                const band = (t: number, e: number, fill: string, edge: string, dash: number[]) =>
                  c.inside(() => {
                    const [x1, x2, y] = [c.X(t - 2 * e), c.X(t + 2 * e), c.Y(LIMITS.waves)];
                    ctx.fillStyle = fill;
                    ctx.fillRect(x1, y, x2 - x1, c.bottom - y);
                    ctx.setLineDash(dash);
                    ctx.strokeStyle = edge;
                    ctx.lineWidth = 1.4;
                    ctx.strokeRect(x1, y, x2 - x1, c.bottom - y + 6);
                    ctx.setLineDash([]);
                  });
                band(LIMITS.tilt, LIMITS.error, INK.dataSoft, INK.data, []);
                band(LIMITS.withGalaxies.tilt, LIMITS.withGalaxies.error, 'rgba(0,0,0,0)', INK.data, [4, 4]);
                TRACKS.forEach((t) => c.curve(t.points, t.value === kind ? INK.energy : INK.old, t.value === kind ? 5 : 3));
                if (found) {
                  c.dot(found.tilt, found.waves, INK.here, 7);
                  c.dot(found.tilt, found.waves, INK.model, 5);
                }
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.model} dot>the field, and its sky</Key>
          <Key colour={INK.data}>allowed by measurements (95%)</Key>
          <Key colour={INK.data} dashed>the same with DESI’s galaxies</Key>
          <Key colour={INK.old}>other hills, 50 to 60 e-folds</Key>
        </Legend>
        <OptionGroup aria-label="Shape of the hill" value={kind} onValueChange={(k) => { setKind(k); setBegin(1); }} options={HILLS} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Where the field starts" value={begin} min={0.2} max={1.1} step={0.01} displayValue={`${fmt(100 * begin, 0)}% of the way up`} onValueChange={setBegin} />
          <LabeledSlider label="Our sky left contact this long before the end" value={before} min={45} max={65} step={1} displayValue={`${before} e-folds`} onValueChange={setBefore} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { setN(0); setRunning(true); }}>Roll again</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(n, 0)} label={`e-folds so far, of ${r.ended ? fmt(r.total, 0) : 'more than 400'}`} />
          <DemoStat value={found ? fmt(found.tilt, 3) : '–'} label={`tilt n_s; measured ${LIMITS.tilt} ± ${LIMITS.error}`} tone={found && tiltOff >= 2 ? 'rose' : undefined} />
          <DemoStat value={found ? fmt(found.waves, 4) : '–'} label={`waves r; measured below ${LIMITS.waves}`} tone={found && found.waves >= LIMITS.waves ? 'rose' : undefined} />
          <DemoStat value={found ? (good ? 'allowed' : 'ruled out') : 'too short'} label="by the sky, at 95%" tone={good ? undefined : 'rose'} />
        </div>
        <Callout>
          {!r.ended ? <>From this height it would go on for more than 400 e-folds. The demo stops counting there.</>
            : !found ? <>Inflation lasted only {fmt(r.total, 1)} e-folds, too little for a sky like ours. Start higher up.</>
              : good ? <>This hill passes. Plateaus make weak ripples of space, which nobody has seen yet. If r is found near {fmt(found.waves, 3)}, it would speak strongly for a hill like this.</>
                : found.waves >= LIMITS.waves ? <>This hill is too steep. It would have made ripples of space with r = {fmt(found.waves, 3)}, and they would have been seen.</>
                  : <>Its ripples of space are weak enough, but the tilt is {fmt(tiltOff, 1)} standard errors off.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">The roll is computed exactly and the two predictions by the usual first-order formulas. Limits: Planck, ACT, SPT and BICEP/Keck together, arXiv:2512.10613. With galaxies included the tilt moves, so do not take a verdict close to the edge too seriously.</p>
      </DemoControls>
    </DemoFrame>
  );
}
