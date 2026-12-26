'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { chaosTone, DOUBLINGS, lines, patternLength, PILE_UP, settled } from '@/lib/chaos/routes';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage } from '../shared/kit';

const RATE = 44100;
const PITCH = 440;
const PRESETS = [{ r: 2.9, name: 'A plain tone' }, { r: 3.3, name: 'One octave down' }, { r: 3.5, name: 'Two' }, { r: 3.555, name: 'Three' }, { r: 3.6, name: 'Rough' }, { r: 3.8284, name: 'A clear window' }, { r: 4, name: 'Noise' }];
/** The logistic rule as an instrument: each doubling adds a note an octave lower. */
export function HearDoublingDemo() {
  const [r, setR] = useState(3.5);
  const box = useRef<HTMLDivElement>(null);
  const sound = useSound(box);
  const values = useMemo(() => settled(r, 256), [r]);
  const spectrum = useMemo(() => lines(values), [values]);
  const length = useMemo(() => patternLength(r), [r]);
  const wave = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i < 16; i++) for (let k = 0; k < 14; k++) out.push([i + k / 14, values[i] * Math.sin((Math.PI * k) / 14) ** 2]);
    return out;
  }, [values]);
  const dots = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < 420; i++) {
      const q = 2.8 + (1.2 * i) / 419;
      for (const v of settled(q, 60, 600)) out.push(q, v);
    }
    return out;
  }, []);
  const play = (at: number) => sound.play((ctx, out) => playSamples(ctx, out, chaosTone(at, 1.8, RATE, PITCH), RATE, { onEnded: sound.ended }));
  const lowest = length ? PITCH / length : null;
  const doubled = length !== null && Math.log2(length) % 1 === 0;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Values that the logistic rule settles into for each setting of the dial. Tap to set the dial."
          height={(w) => clamp(w * 0.34, 190, 280)}
          pointer={{
            start: (px, _y, w) => {
              setR(Number(clamp(2.8 + ((px - 34) / (w - 48)) * 1.2, 2.8, 4).toFixed(4)));
              return {};
            },
            move: (px, _y, _s, w) => setR(Number(clamp(2.8 + ((px - 34) / (w - 48)) * 1.2, 2.8, 4).toFixed(4))),
          }}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [2.8, 4], y: [0, 1], xTicks: [2.8, 3, 3.2, 3.4, 3.6, 3.8, 4], yTicks: [0, 0.5, 1], xName: 'dial', yName: 'values that come up', left: 34 });
            c.dust(dots, INK.crowd, 1.1);
            c.upright(r, INK.one, [], 1.6);
          }}
        />
        <Pair>
          <Panel title="Sixteen swings of the sound">
            <Stage
              label="Waveform of the sound"
              height={(w) => clamp(w * 0.55, 180, 240)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 16], y: [0, 1.05], xTicks: [0, 4, 8, 12, 16], xName: 'swings, each 1/440 of a second', left: 14 });
                c.curve(wave, INK.one, 2);
              }}
            />
          </Panel>
          <Panel title="The notes in it">
            <Stage
              label="Loudness of each frequency up to 440 hertz"
              height={(w) => clamp(w * 0.55, 180, 240)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 460], y: [1e-5, 1], logY: true, xTicks: [0, 110, 220, 330, 440], xName: 'frequency, Hz', left: 14 });
                for (let k = 1; k < spectrum.length; k++) for (const f of [(k / 256) * PITCH, (1 - k / 256) * PITCH]) c.bar(f - 0.9, f + 0.9, Math.max(1e-5, spectrum[k]), INK.crowd);
                c.bar(438, 442, 1, INK.theory);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.theory}>the tone itself, 440 Hz</Key>
          <Key colour={INK.crowd}>what the changing swings add</Key>
        </Legend>
        <LabeledSlider label="Dial r" value={r} min={2.8} max={4} step={0.0001} displayValue={r.toFixed(4)} onValueChange={setR} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (sound.playing ? sound.stop() : play(r))} disabled={!sound.supported} primary>{sound.playing ? 'Stop' : 'Listen'}</ActionButton>
          {PRESETS.map((p) => (
            <ActionButton key={p.r} onClick={() => { setR(p.r); if (sound.playing) play(p.r); }}>{p.name}</ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={length ?? 'none found'} label="swings before it repeats (searched up to 64)" />
          <DemoStat value={lowest ? `${fmt(lowest, lowest < 100 ? 1 : 0)} Hz` : '—'} label="lowest note" />
        </div>
        <Callout>
          {length === 1
            ? 'Every swing is like the last. You hear one steady tone.'
            : length && doubled
              ? `The swings repeat every ${length}. That puts a note ${Math.log2(length)} octave${length === 2 ? '' : 's'} below the tone. Each further octave needs a turn of the dial about 4.669 times smaller than the last, so infinitely many fit in before ${fmt(PILE_UP, 4)}.`
              : length
                ? `Order again, in the middle of chaos: the swings repeat every ${length}. Such windows are open at the smallest turns of the dial, however far you zoom in.`
                : r < PILE_UP
                  ? 'The pattern is too long for this search, but it does repeat. The octaves are piling up.'
                  : 'No pattern was found. The notes have run together into a hiss, although a steady rule makes each swing from the last.'}
        </Callout>
        <DemoNote>The doublings come at {DOUBLINGS.slice(0, 4).map((d) => fmt(d, 4)).join(', ')} and so on. The sound lasts under two seconds and is not loud.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
