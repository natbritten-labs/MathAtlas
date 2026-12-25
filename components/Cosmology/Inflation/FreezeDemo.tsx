'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { rippleField, rippleHeight } from '@/lib/cosmology/inflation';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, PlayButtons, SMALL, Stage, trace, useRunning, useSimLoop } from '../shared/kit';

const N = 128;
const FOLDS = 6;
/** Waves per side of the picture for the three that are followed, from long to short. */
const WAVES = [{ k: 2, colour: INK.gas, name: 'half the picture long' }, { k: 8, colour: INK.model, name: 'an eighth' }, { k: 32, colour: INK.dark, name: 'a thirty-second' }] as const;
const rate = (n: number) => 0.9 * Math.exp(n);
/** Quantum ripples stretched until they stop: how inflation would have drawn the first plan of the galaxies. */
export function FreezeDemo() {
  const [n, setN] = useState(0.6);
  const [tilt, setTilt] = useState(0.97);
  const [seed, setSeed] = useState(3);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const field = useMemo(() => rippleField(N, seed), [seed]);
  const small = useRef<HTMLCanvasElement | null>(null);
  const rest = useRef(0);
  useSimLoop((dt) => {
    if (n < FOLDS) return setN((v) => Math.min(FOLDS, v + 0.55 * dt));
    rest.current += dt;
    if (rest.current > 3) {
      rest.current = 0;
      setN(0);
    }
  }, running, box);
  const frozen = WAVES.filter((v) => v.k < rate(n)).length;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="A piece of space, growing with it">
            <Stage
              label="Random ripples in a square of space during inflation"
              height={(w) => clamp(w, 300, 420)}
              draw={(ctx, w, h) => {
                const v = field(rate(n), tilt);
                small.current ??= document.createElement('canvas');
                small.current.width = small.current.height = N;
                const c = small.current.getContext('2d');
                if (!c) return;
                const img = c.createImageData(N, N);
                for (let i = 0; i < N * N; i++) {
                  const t = clamp(v[i], -1, 1);
                  const s = Math.abs(t);
                  img.data[4 * i] = t > 0 ? 24 + 229 * s : 24 + 20 * s;
                  img.data[4 * i + 1] = t > 0 ? 24 + 200 * s : 24 + 110 * s;
                  img.data[4 * i + 2] = t > 0 ? 48 + 23 * s : 48 + 200 * s;
                  img.data[4 * i + 3] = 255;
                }
                c.putImageData(img, 0, 0);
                ctx.imageSmoothingEnabled = true;
                const side = Math.max(w, h);
                ctx.drawImage(small.current, (w - side) / 2, (h - side) / 2, side, side);
                // The largest distance over which anything can still happen.
                const r = side / rate(n) / 2;
                if (r < side * 0.7) {
                  ctx.strokeStyle = INK.here;
                  ctx.lineWidth = 2;
                  ctx.beginPath();
                  ctx.arc(w / 2, h / 2, Math.max(1.5, r), 0, 7);
                  ctx.stroke();
                }
              }}
            />
          </Panel>
          <Panel title="How high three of the waves are">
            <Stage
              label="Height of a long, a middle and a short wave against time"
              height={(w) => clamp(w, 300, 420)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, FOLDS], y: [0.5, 60], logY: true, xTicks: [0, 1, 2, 3, 4, 5, 6], yTicks: [1, 3, 10, 30], xName: 'e-folds', yName: 'height, frozen = 1', left: 34 });
                WAVES.forEach(({ k, colour }) => {
                  const f = (x: number) => rippleHeight(k / rate(x)) * (k / 4) ** ((tilt - 1) / 2);
                  c.curve(trace(f, 0, FOLDS), 'rgba(148, 163, 184, 0.3)', 1.4);
                  c.curve(trace(f, 0, Math.max(0.01, n), 100), colour, 2.8);
                  const cross = Math.log(k / 0.9);
                  if (n >= cross) c.dot(cross, f(cross), INK.here, 4);
                  c.dot(n, f(n), colour, 5);
                });
                label(ctx, '○ stretched beyond contact', c.right - 4, c.top + 10, INK.here, 'right', SMALL);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          {WAVES.map((v) => <Key key={v.k} colour={v.colour}>{v.name}</Key>)}
          <Key colour={INK.here}>circle: as far as contact reaches</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Time, in e-folds" value={n} min={0} max={FOLDS} step={0.02} displayValue={fmt(n, 1)} onValueChange={(v) => { setRunning(false); setN(v); }} />
          <LabeledSlider label="Tilt" value={tilt} min={0.4} max={1.6} step={0.01} displayValue={fmt(tilt, 2)} onValueChange={setTilt} />
        </div>
        <PlayButtons running={running} onToggle={() => { if (!running && n >= FOLDS) setN(0); setRunning(!running); }}>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Another universe</ActionButton>
          <ActionButton onClick={() => setTilt(0.97)}>Measured tilt</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(Math.exp(n), n < 2 ? 1 : 0)} times`} label="space has grown since the start" />
          <DemoStat value={`${frozen} of 3`} label="of the waves are frozen" />
          <DemoStat value={fmt(16 ** ((tilt - 1) / 2), 2)} label="final height of the short wave, long wave = 1" />
        </div>
        <Callout>
          {frozen === 0 ? <>Everything trembles. These are the ripples that every quantum field has, even in empty space.</>
            : frozen < 3 ? <>The long waves have become larger than the circle. Their two ends can no longer have to do with each other, so they stop. New ripples keep freezing on top of them.</>
              : tilt < 0.85 ? <>All frozen. With so much tilt the large patches rule and the small ones are faint.</>
                : tilt > 1.15 ? <>All frozen. With the tilt the other way small spots rule, and large patches are faint.</>
                  : <>All frozen, large and small nearly equally high. The microwave sky shows just this: ripples of every size with a slight preference for large ones.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">A flat sheet of a field without mass in a space that grows exponentially, computed wave by wave. The picture grows along with space. Very bright and very dark places are cut off, so the early trembling is stronger than it looks.</p>
      </DemoControls>
    </DemoFrame>
  );
}
