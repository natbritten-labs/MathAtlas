'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { GRID, sample, type Curve } from '@/lib/functional-analysis/curves';
import { pluck, stringTones } from '@/lib/functional-analysis/spectra';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, polyline, SketchPad, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const BASE = 147;
const COUNT = 10;
const WEIGHTS = {
  even: { name: 'Even', at: () => 1 },
  middle: { name: 'Heavy middle', at: (x: number) => 0.5 + 3 * Math.exp(-((x - 0.5) ** 2) / 0.012) },
  half: { name: 'Half thick, half thin', at: (x: number) => (x < 0.5 ? 0.4 : 2.6) },
  beads: { name: 'Four beads', at: (x: number) => 0.3 + 3.4 * [0.2, 0.4, 0.6, 0.8].reduce((s, c) => s + Math.exp(-((x - c) ** 2) / 0.0006), 0) },
  bell: { name: 'Light middle', at: (x: number) => 0.25 + 9 * (x - 0.5) ** 2 },
} as const;
export function HearOperatorDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [rho, setRho] = useState<Curve>(() => sample(WEIGHTS.middle.at));
  const [at, setAt] = useState(0.3);
  const [mode, setMode] = useState(0);
  const [running, setRunning] = useRunning();
  const clock = useRef(0);
  const [, tick] = useState(0);
  const { play, stop, playing, supported } = useSound(box);
  const tones = useMemo(() => stringTones(rho, COUNT), [rho]);
  const loud = useMemo(() => pluck(tones, rho, at), [tones, rho, at]);
  const pitch = tones.map((t) => Math.sqrt(t.value) / Math.PI);
  const ratio = pitch.map((p) => p / pitch[0]);
  const drifts = ratio.slice(1, 6).map((r, k) => Math.abs(r - (k + 2)));
  const drift = Math.max(...drifts);
  const stray = drifts.indexOf(drift) + 2;
  useSimLoop((dt) => {
    clock.current += dt;
    tick((n) => n + 1);
  }, running, box);
  const ring = (only: number | null) =>
    play((ctx, out) => {
      const rate = ctx.sampleRate;
      const n = Math.floor(rate * 2.6);
      const data = new Float32Array(n);
      const parts = tones.map((_, k) => ({ w: (2 * Math.PI * BASE * pitch[k]) / rate, a: only === null ? loud[k] : k === only ? 1 : 0, d: (1.1 + 0.35 * k) / rate }));
      const total = parts.reduce((s, p) => s + Math.abs(p.a), 0) || 1;
      for (const p of parts) if (p.a && p.w < Math.PI) for (let i = 0; i < n; i++) data[i] += ((0.8 * p.a) / total) * Math.sin(p.w * i) * Math.exp(-p.d * i);
      return playSamples(ctx, out, data, rate, { onEnded: stop });
    });
  const top = Math.max(...loud.map(Math.abs), 1e-9);
  return (
    <DemoFrame>
      <div ref={box}>
        <SketchPad
          f={rho}
          onDraw={(g) => setRho((r) => g(r).map((v) => clamp(v, 0.15, 4)))}
          name="How heavy the string is at each place"
          axes={{ y: [0, 4], yTicks: [0, 1, 2, 3, 4], yName: 'weight per length. Draw it', xName: 'place along the string' }}
          height={(w) => clamp(w * 0.34, 170, 220)}
        />
        <Stage
          label="The plucked string moving"
          height={(w) => clamp(w * 0.26, 130, 180)}
          draw={(ctx, w, h) => {
            const [l, r, m] = [34, w - 12, h / 2];
            line(ctx, l, m, r, m, INK.grid);
            const t = clock.current * 1.4;
            const pts = Array.from(GRID, (x, i): [number, number] => [l + x * (r - l), m - (h * 0.36) * tones.reduce((s, q, k) => s + loud[k] * q.shape[i] * Math.cos(Math.PI * pitch[k] * t), 0)]);
            const full: [number, number][] = [[l, m], ...pts, [r, m]];
            polyline(ctx, full, INK.one, 1);
            full.slice(1, -1).forEach(([x, y], i) => i % 2 || disc(ctx, x, y, 0.8 + 1.7 * Math.sqrt(rho[i]), INK.one));
            const wave: [number, number][] = [[l, m], ...Array.from(tones[mode].shape, (v, i): [number, number] => [l + GRID[i] * (r - l), m - v * h * 0.17]), [r, m]];
            polyline(ctx, wave, INK.out, 1.6, [5, 4]);
            label(ctx, 'the string, slowed down', 10, 13, INK.dim, 'left', SMALL);
          }}
        />
        <Stage<number>
          label={`The spectrum. Tones at ${ratio.slice(0, 6).map((v) => fmt(v, 2)).join(', ')} times the lowest`}
          height={() => 168}
          pointer={{
            start: (px, _py, w) => {
              const x = ((px - 40) / (w - 54)) * 11;
              const k = ratio.reduce((b, v, i) => (Math.abs(v - x) < Math.abs(ratio[b] - x) ? i : b), 0);
              setMode(k);
              ring(k);
              return k;
            },
            move: () => {},
          }}
          onKeyDown={(e) => {
            const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!d) return;
            e.preventDefault();
            setMode((k) => clamp(k + d, 0, COUNT - 1));
          }}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, 11], y: [0, 1.1], xTicks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], yTicks: [], yName: 'loudness of each tone after the pluck. Touch one to hear it alone', xName: 'pitch, as a multiple of the lowest', left: 40 });
            ratio.forEach((v, k) => {
              if (v > 11) return;
              line(ctx, c.X(v), c.bottom, c.X(v), c.Y(Math.max(0.04, Math.abs(loud[k]) / top)), k === mode ? INK.out : INK.one, k === mode ? 5 : 3);
            });
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the string and its tones</Key>
          <Key colour={INK.out} dashed>eigenfunction {mode + 1}, the shape of the chosen tone</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (playing ? stop() : ring(null))} disabled={!supported}>{playing ? 'Stop the sound' : 'Pluck and listen'}</ActionButton>
          <ActionButton onClick={() => setRunning(!running)}>{running ? 'Hold still' : 'Let it move'}</ActionButton>
          {(Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).map((k) => <ActionButton key={k} onClick={() => setRho(sample(WEIGHTS[k].at))}>{WEIGHTS[k].name}</ActionButton>)}
        </div>
        <LabeledSlider label="Pluck at" value={at} min={0.05} max={0.95} step={0.01} onValueChange={setAt} displayValue={fmt(at, 2)} />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {ratio.slice(0, 6).map((r, k) => <DemoStat key={k} value={fmt(r, 2)} label={k ? `tone ${k + 1}` : 'lowest tone'} />)}
        </div>
        <Callout tone={drift < 0.03 ? 'teal' : undefined}>
          {drift < 0.03
            ? <>The tones stand at whole multiples of the lowest, and the ear joins them into one clear note. That is the spectrum of −<em>u</em>″ on an even string.</>
            : <>The tones no longer stand at whole multiples: tone {stray} is at {fmt(ratio[stray - 1], 2)} times the lowest, not {stray}. The ear hears something between a string and a bell. You have changed the operator, and its spectrum is what you hear.</>}
        </Callout>
        <DemoNote>The tones solve −<em>u</em>″ = λρ<em>u</em> with <em>u</em> = 0 at both ends, where ρ is the weight you draw; the pitch goes with √λ. The string is cut into 128 pieces, and the first {COUNT} tones are used. High tones die away faster, as in a real string; how much faster is chosen to sound natural and is not part of the equation. An even string of weight 1 sounds at {BASE} Hz.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
