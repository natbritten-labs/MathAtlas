'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { knead, kneadPartly, unkneadTimes, type Kneading, type Place } from '@/lib/chaos/stretch';
import { Callout, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, paste, picture, Stage } from '../shared/kit';

const SIDE = 192;
const MOST = 24;
const TINTS: [number, number, number][] = [[24, 32, 74], [232, 121, 249], [253, 224, 71], [15, 15, 32], [56, 189, 248]];
/** A cat's face, in memory of the cat that Vladimir Arnold drew for a rule of this kind. */
function cat(): Uint8Array {
  const out = new Uint8Array(SIDE * SIDE);
  for (let j = 0; j < SIDE; j++)
    for (let i = 0; i < SIDE; i++) {
      const x = (i + 0.5) / SIDE - 0.5;
      const y = (j + 0.5) / SIDE - 0.44;
      const m = Math.abs(x);
      const ear = m > 0.08 && m < 0.31 && y > 0.1 && y < 0.42 - Math.abs(m - 0.24) * 2.6;
      let c = Math.hypot(x, y * 1.08) < 0.32 || ear ? 1 : 0;
      if (Math.hypot((m - 0.13) * 1.1, y - 0.06) < 0.062) c = 2;
      if (Math.hypot((m - 0.13) * 2.6, y - 0.06) < 0.05) c = 3;
      if (y < -0.03 && y > -0.075 && m < (y + 0.08) * 0.8) c = 3;
      if (Math.abs(y + 0.115 - 0.9 * (m - 0.05) ** 2 * 8) < 0.011 && m < 0.12) c = 3;
      if (m > 0.13 && m < 0.44 && [0.0, 0.055, -0.055].some((k) => Math.abs(y + 0.09 - k * (m - 0.05) * 3.4) < 0.0065)) c = 4;
      out[j * SIDE + i] = c;
    }
  return out;
}
const cell = (v: number) => clamp(Math.floor(v * SIDE), 0, SIDE - 1);
const paint = (colour: (x: number, y: number) => number) =>
  picture(SIDE, SIDE, (d) => {
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) d.set([...TINTS[colour((i + 0.5) / SIDE, 1 - (j + 0.5) / SIDE)], 255], 4 * (j * SIDE + i));
  });
/** Roll the dough out, fold it over, and do it again. Then try to undo it. */
export function KneadDemo() {
  const [source, setSource] = useState(cat);
  const [times, setTimes] = useState(3);
  const [kind, setKind] = useState<Kneading>('fold');
  const [digits, setDigits] = useState(3);
  const [part, setPart] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => cancelAnimationFrame(timer.current ?? 0), []);
  const at = (p: Place) => source[cell(p[1]) * SIDE + cell(p[0])];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dough = useMemo(() => paint((x, y) => at(unkneadTimes(x, y, times, kind))), [source, times, kind]);
  const undone = useMemo(() => {
    const k = 10 ** digits;
    const round = (v: number) => clamp((Math.floor(v * k) + 0.5) / k, 0, 1 - 1e-9);
    return paint((x, y) => {
      let p: Place = [x, y];
      for (let i = 0; i < times; i++) p = knead(...p, kind);
      return at(unkneadTimes(round(p[0]), round(p[1]), times, kind));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, times, kind, digits]);
  const once = () => {
    if (part !== null || times >= MOST) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return setTimes(times + 1);
    const from = performance.now();
    const frame = (t: number) => {
      const s = (t - from) / 1700;
      if (s >= 1) {
        setPart(null);
        setTimes((n) => n + 1);
        return;
      }
      setPart(Math.max(0, s));
      timer.current = requestAnimationFrame(frame);
    };
    timer.current = requestAnimationFrame(frame);
  };
  const dab = (px: number, py: number, w: number, h: number) => {
    if (part !== null) return;
    const s = Math.min(w / 2, h) - 16;
    const [x, y] = [(px - (w - s) / 2) / s, 1 - (py - 8) / s];
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    setSource((old) => {
      const next = old.slice();
      for (let k = 0; k < 500; k++) {
        const a = k * 2.39996;
        const r = 0.035 * Math.sqrt(k / 500);
        const p = unkneadTimes(clamp(x + r * Math.cos(a), 0, 0.9999), clamp(y + r * Math.sin(a), 0, 0.9999), times, kind);
        next[cell(p[1]) * SIDE + cell(p[0])] = 2;
      }
      return next;
    });
  };
  const lost = times > digits * 3.32;
  return (
    <DemoFrame>
      <Panel title={`The dough after ${times} kneading${times === 1 ? '' : 's'}: draw on it with yellow`}>
        <Stage
          label="A square of dough with a picture on it, after some kneadings"
          height={(w) => Math.min(w / 2, 330) + 16}
          pointer={{ start: (x, y, w, h) => { dab(x, y, w, h); return {}; }, move: (x, y, _s, w, h) => dab(x, y, w, h) }}
          draw={(ctx, w, h) => {
            const s = Math.min(w / 2, h) - 16;
            const left = (w - s) / 2;
            const top = 8;
            if (part === null) {
              paste(ctx, dough, left, top, s, s);
              ctx.strokeStyle = INK.axis;
              ctx.strokeRect(left, top, s, s);
              return;
            }
            const n = 96;
            const wide = part <= 0.5 ? 1 + 2 * part : 2;
            for (let j = 0; j < n; j++)
              for (let i = 0; i < n; i++) {
                const [x, y] = [(i + 0.5) / n, (j + 0.5) / n];
                const [u, v] = kneadPartly(x, y, part, kind);
                const c = TINTS[at(unkneadTimes(x, y, times, kind))];
                ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
                ctx.fillRect(left + (u - 0.5 / n * wide) * s, top + (1 - v - 0.5 / n) * s, (s / n) * wide + 0.6, s / n + 0.6);
              }
          }}
        />
      </Panel>
      <Pair>
        <Panel title="The picture at the start">
          <Stage label="The picture before kneading" height={(w) => Math.min(w * 0.7, 260)} draw={(ctx, w, h) => paste(ctx, original(source), (w - h) / 2 + 6, 6, h - 12, h - 12)} />
        </Panel>
        <Panel title={`Kneaded, noted down to ${digits} digits, and run backwards`}>
          <Stage label="The picture recovered by running the kneading backwards from rounded positions" height={(w) => Math.min(w * 0.7, 260)} draw={(ctx, w, h) => paste(ctx, undone, (w - h) / 2 + 6, 6, h - 12, h - 12)} />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.two} dot>your paint: it goes back to where it came from</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={once} disabled={part !== null || times >= MOST} primary>Knead once</ActionButton>
          <ActionButton onClick={() => setTimes((n) => Math.max(0, n - 1))} disabled={part !== null || times === 0}>Undo one</ActionButton>
          <ActionButton onClick={() => { setSource(cat()); setTimes(0); }} disabled={part !== null}>New dough</ActionButton>
        </div>
        <OptionGroup aria-label="Way of kneading" options={[{ value: 'fold', label: 'Roll out and fold' }, { value: 'cut', label: 'Roll out, cut and stack' }]} value={kind} onValueChange={setKind} />
        <LabeledSlider label="Kneadings" value={times} min={0} max={MOST} onValueChange={(v) => part === null && setTimes(v)} />
        <LabeledSlider label="Digits noted for each grain" value={digits} min={1} max={7} onValueChange={setDigits} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={(2 ** times).toLocaleString('en-US')} label="layers of dough" />
          <DemoStat value={fmt(digits * 3.32, 0)} label="kneadings that the digits can undo, about" />
        </div>
        <Callout>
          {times === 0
            ? 'An untouched piece of dough. Knead it a few times and see how long you can follow the face.'
            : lost
              ? `Two grains that were neighbours can now be anywhere. Nothing random was done, and the exact rule can be run backwards. But ${digits} digits are not enough to do it: each kneading uses up one binary digit, and they have run out.`
              : times > 7
                ? 'To the eye the dough is an even mix. Yet the picture comes back from the noted positions, so the order is still in there, folded too fine to see.'
                : `Each kneading makes the dough twice as long and half as thick, then folds it. The face is in ${2 ** times} layers now. It is all there still.`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
const shown = new WeakMap<Uint8Array, HTMLCanvasElement | null>();
function original(source: Uint8Array): HTMLCanvasElement | null {
  if (!shown.has(source)) shown.set(source, paint((x, y) => source[cell(y) * SIDE + cell(x)]));
  return shown.get(source) ?? null;
}
