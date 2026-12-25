'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { antenna, arrivalGap, HANFORD_LIVINGSTON, photonNoise, reachOf } from '@/lib/relativity/waves';
import { arrow, Callout, clamp, disc, fmt, Grip, INK, KeepPoint, Key, label, LabeledSlider, Legend, line, Pair, Panel, polyline, sci, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const TAU = 2 * Math.PI;
const H = 1e-21;
const SAMPLE = 0.002;
const SPAN = 0.1;
/** Fixed noise, so that the picture only grows or shrinks as the laser is turned. */
const NOISE = (() => {
  let s = 4711;
  const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
  return Array.from({ length: 600 }, () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r()));
})();
/** A short burst: a few waves of rising pitch. */
const burst = (t: number) => (t < 0 || t > SPAN ? 0 : Math.sin(Math.PI * (t / SPAN)) ** 2 * Math.sin(TAU * (45 * t + 550 * t * t)));

/** Point the sky at a detector: where it hears well, where it is deaf, and how much light it takes. */
export function LIGODetectorSim() {
  const box = useRef<HTMLDivElement>(null);
  // Source on the sky dome: projected position in the unit disc, and which half.
  const [at, setAt] = useState<[number, number]>([0.35, 0.3]);
  const [log, setLog] = useState(3);
  const [t, setT] = useState(0.066);
  const [running] = useRunning();
  useSimLoop((dt) => setT((v) => (v > SPAN + 0.03 ? -0.02 : v + 0.025 * dt)), running, box);
  const sheet = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const r = Math.min(1, Math.hypot(at[0], at[1]));
  // Equal areas on the disc are equal areas on the sky: r = √2 sin(θ/2).
  const theta = 2 * Math.asin(r / Math.SQRT2);
  const phi = Math.atan2(at[1], at[0]);
  const f = antenna(theta, phi, 0);
  const best = reachOf(theta, phi);
  const pattern = Math.abs(f.plus) >= Math.abs(f.cross) ? Math.sign(f.plus) * best : Math.sign(f.cross) * best;
  const watts = 10 ** log;
  const noise = photonNoise(watts, SAMPLE);
  const dl = H * best * 4000;
  const heard = (best * H * 0.6 * Math.sqrt(SPAN / SAMPLE / 2)) / noise;
  // The line through Hanford and Livingston, drawn along the horizon in this simplified sky.
  const along = Math.sin(theta) * Math.cos(phi - 2.4);
  const gap = arrivalGap(HANFORD_LIVINGSTON, Math.acos(clamp(along, -1, 1))) * 1000;

  useEffect(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 160;
    const ctx = c.getContext('2d');
    if (!ctx || typeof ctx.createImageData !== 'function') return;
    const img = ctx.createImageData(160, 160);
    for (let j = 0; j < 160; j++)
      for (let i = 0; i < 160; i++) {
        const x = (i + 0.5) / 80 - 1;
        const y = 1 - (j + 0.5) / 80;
        const q = Math.hypot(x, y);
        const v = q > 1 ? 0 : reachOf(2 * Math.asin(q / Math.SQRT2), Math.atan2(y, x));
        img.data.set([10 + 235 * v * v, 12 + 160 * v, 40 + 60 * v, q > 1 ? 0 : 255], 4 * (j * 160 + i));
      }
    ctx.putImageData(img, 0, 0);
    sheet.current = c;
    setReady(true);
  }, []);
  const samples = useMemo(() => Array.from({ length: Math.round((SPAN + 0.04) / SAMPLE) }, (_, i) => {
    const s = -0.02 + i * SAMPLE;
    return { s, signal: H * pattern * burst(s), noise: NOISE[i] };
  }), [pattern]);
  const stretch = pattern * burst(t);
  const put = (x: number, y: number) => {
    const q = Math.hypot(x, y);
    setAt(q > 0.995 ? [(x / q) * 0.995, (y / q) * 0.995] : [x, y]);
  };
  const geo = (w: number, h: number) => ({ R: Math.min(w, h) / 2 - 22, cx: w / 2, cy: h / 2 });

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The sky over the detector: drag the source" tone={INK.light}>
            <Stage<true>
              label="Sky dome coloured by how well the detector hears each direction"
              height={(w) => clamp(w * 0.9, 300, 380)}
              draw={(ctx, w, h) => {
                const { R, cx, cy } = geo(w, h);
                if (ready && sheet.current) ctx.drawImage(sheet.current, cx - R, cy - R, 2 * R, 2 * R);
                ctx.strokeStyle = INK.axis;
                ctx.beginPath();
                ctx.arc(cx, cy, R, 0, TAU);
                ctx.stroke();
                label(ctx, 'horizon', cx, cy + R + 11, INK.dim, 'center', SMALL);
                arrow(ctx, cx, cy, cx + R * 0.32, cy, INK.data, 3);
                arrow(ctx, cx, cy, cx, cy - R * 0.32, INK.exact, 3);
              }}
              pointer={{
                start: (x, y, w, h) => {
                  const { R, cx, cy } = geo(w, h);
                  put((x - cx) / R, (cy - y) / R);
                  return true;
                },
                move: (x, y, _, w, h) => {
                  const { R, cx, cy } = geo(w, h);
                  put((x - cx) / R, (cy - y) / R);
                },
              }}
              overlay={(w, h) => {
                const { R, cx, cy } = geo(w, h);
                return <Grip x={cx + at[0] * R} y={cy - at[1] * R} colour={INK.event} name="Source on the sky" value={`${fmt((theta * 180) / Math.PI, 0)} degrees from overhead`} onMove={(x, y) => put((x - cx) / R, (cy - y) / R)} onNudge={(d, e) => put(at[0] + 0.03 * d, at[1] + 0.03 * e)} />;
              }}
            />
          </Panel>
          <Panel title="The detector, its stretching hugely exaggerated" tone={INK.home}>
            <Stage
              label="An interferometer: laser, mirrors, two arms and the light at the output"
              height={(w) => clamp(w * 0.9, 300, 380)}
              draw={(ctx, w, h) => {
                const [cx, cy] = [w * 0.36, h * 0.66];
                const L = Math.min(w * 0.5, h * 0.5);
                const a = L * (1 + 0.16 * stretch);
                const b = L * (1 - 0.16 * stretch);
                line(ctx, 12, cy, cx, cy, INK.light, 3);
                line(ctx, cx, cy, cx + a, cy, INK.light, 2.4);
                line(ctx, cx, cy, cx, cy - b, INK.light, 2.4);
                line(ctx, cx + L, cy - 18, cx + L, cy + 18, INK.grid, 6);
                line(ctx, cx - 18, cy - L, cx + 18, cy - L, INK.grid, 6);
                line(ctx, cx + a, cy - 15, cx + a, cy + 15, INK.data, 5);
                line(ctx, cx - 15, cy - b, cx + 15, cy - b, INK.exact, 5);
                line(ctx, cx - 12, cy + 12, cx + 12, cy - 12, INK.event, 3);
                // Light at the output, nearly dark when the arms are equal.
                const out = Math.sin(0.9 * stretch) ** 2;
                line(ctx, cx, cy, cx, h - 34, `rgba(253,224,71,${0.08 + 0.9 * out})`, 3);
                disc(ctx, cx, h - 30, 9, `rgba(253,224,71,${0.12 + 0.88 * out})`);
                label(ctx, 'laser', 12, cy - 13, INK.dim, 'left', SMALL);
                label(ctx, 'light sensor', cx + 16, h - 30, INK.dim, 'left', SMALL);
                label(ctx, '4 km', cx + L / 2, cy + 14, INK.dim, 'center', SMALL);
              }}
            />
          </Panel>
        </Pair>
        <Stage
          label="Recorded signal over the noise of the laser light"
          height={() => 170}
          draw={(ctx, w, h) => {
            label(ctx, 'arm difference as recorded', 8, 13, INK.home, 'left', SMALL);
            const mid = h / 2 + 8;
            const k = (h / 2 - 26) / Math.max(1.3 * H, 2.4 * noise);
            const X = (s: number) => ((s + 0.02) / (SPAN + 0.04)) * w;
            line(ctx, 0, mid, w, mid, INK.axis);
            polyline(ctx, samples.map((q) => [X(q.s), mid - k * (q.signal + noise * q.noise)]), INK.home, 1.4);
            polyline(ctx, Array.from({ length: 300 }, (_, i) => {
              const s = -0.02 + (i / 299) * (SPAN + 0.04);
              return [X(s), mid - k * H * pattern * burst(s)] as [number, number];
            }), INK.light, 2);
            line(ctx, X(clamp(t, -0.02, SPAN + 0.02)), 24, X(clamp(t, -0.02, SPAN + 0.02)), h, INK.grid, 1.5);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.data}>first arm</Key>
          <Key colour={INK.exact}>second arm</Key>
          <Key colour={INK.light}>the wave alone</Key>
          <Key colour={INK.home}>wave and noise together</Key>
        </Legend>
        <LabeledSlider label="Light circulating in the arms" value={log} min={0} max={6} step={0.05} displayValue={watts < 1000 ? `${fmt(watts, 0)} W` : `${fmt(watts / 1000, watts < 10000 ? 1 : 0)} kW`} onValueChange={setLog} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setAt([0, 0])}>Overhead</ActionButton>
          <ActionButton onClick={() => setAt([0.703, 0.703])}>Between the arms, low down</ActionButton>
          <ActionButton onClick={() => setLog(5.55)}>LIGO’s light</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(100 * best, 0)}%`} label="of the best hearing" />
          <DemoStat value={withMath(best < 0.005 ? '0 m' : `${sci(dl)} m`)} label="difference between the arms, at most" />
          <DemoStat value={`${fmt(Math.abs(gap), 1)} ms`} label={`${gap >= 0 ? 'later' : 'earlier'} at a twin 3,000 km away`} />
        </div>
        <Callout>
          {best < 0.08 ? (
            <>A blind spot. The wave stretches both arms alike, and the light notices nothing. This is one reason to build more than one detector.</>
          ) : heard < 3 ? (
            <>The arms come to differ by {sci(dl)} metres, and a proton is about 1.7 × 10<sup>−15</sup> metres across. In {watts < 1000 ? `${fmt(watts, 0)} ${Math.round(watts) === 1 ? 'watt' : 'watts'}` : `${fmt(watts / 1000, 0)} ${Math.round(watts / 1000) === 1 ? 'kilowatt' : 'kilowatts'}`} of light there are too few photons to show it. Turn the light up.</>
          ) : (
            <>There it is. {best > 0.9 ? 'Straight overhead or underfoot is where the detector hears best. ' : ''}Light comes in grains, and with more grains the brightness can be measured more finely. {Math.abs(gap) < 0.05 ? 'A twin elsewhere hears the same thing at the same moment, so the wave came from somewhere on the ring of sky midway between them.' : `A twin elsewhere hears the same thing ${fmt(Math.abs(gap), 1)} ms ${gap >= 0 ? 'later' : 'earlier'}, which narrows down where it came from.`}</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">The noise shown is only that of counting photons, for mirrors that send the light down each arm once. The real detectors must also beat trembling ground, warm mirrors and, at high power, the push of the light itself.</p>
      </DemoControls>
      <KeepPoint name="source" x={at[0]} y={at[1]} max={0.996} onRestore={(x, y) => setAt([x, y])} />
    </DemoFrame>
  );
}
