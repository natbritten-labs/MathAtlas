'use client';

import { useMemo, useRef, useState } from 'react';
import { playSamples } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { useDemoSound } from '@/components/WavesAndOptics/shared/kit';
import { cexp, cmul, residues, transfer, type C, type Machine } from '@/lib/diff-equations/kicks';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Keep, Key, label, layout, Legend, line, Pair, Panel, Row, SMALL, Stage, Stats, trace, type Axes } from '../shared/kit';

/** One unit is 100 Hz along the upright axis; fading rates are in 1/s. */
const U = 2 * Math.PI * 100;
const RATE = 11025;
const LONG = 1.6;
type P = readonly [number, number];
const AXES: Axes = { x: [-60, 12], y: [0, 1000], xTicks: [-60, -40, -20, 0], yTicks: [0, 200, 400, 600, 800, 1000], xName: 'fading (−) or growing (+), per second', yName: 'tone in Hz', left: 38, bottom: 36 };
const PRESETS: { name: string; poles: P[]; zeros: P[] }[] = [
  { name: 'A small bell', poles: [[-2.5, 262], [-4, 545], [-6, 880]], zeros: [[-30, 400], [-30, 700]] },
  { name: 'Wood', poles: [[-14, 262], [-38, 700], [-50, 930]], zeros: [[-40, 480], [-40, 820]] },
  { name: 'A tone struck out', poles: [[-2.5, 262], [-4, 545], [-6, 880]], zeros: [[-4, 545], [-30, 700]] },
  { name: 'Howling', poles: [[3, 330], [-8, 600], [-12, 900]], zeros: [[-30, 450], [-30, 760]] },
];
const unit = ([a, f]: P): C => [a / U, f / 100];
/** The map of all linear machines: move a pole and hear the tap change. */
export function MovePolesDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [poles, setPoles] = useState<P[]>(PRESETS[0].poles);
  const [zeros, setZeros] = useState<P[]>(PRESETS[0].zeros);
  const sound = useDemoSound(box);
  const m: Machine = useMemo(() => ({ poles: poles.map(unit), zeros: zeros.map(unit) }), [poles, zeros]);
  const r = useMemo(() => residues(m), [m]);
  // One term for each pair: the mirror image adds the complex conjugate.
  const parts = r.filter((q) => q.pole[1] > 0).map((q) => ({ ...q, size: 2 * Math.hypot(...q.weight) }));
  const loudest = Math.max(1e-300, ...parts.map((q) => q.size));
  const at = (t: number) => parts.reduce((s, q) => s + 2 * cmul(q.weight, cexp([q.pole[0] * U * t, q.pole[1] * U * t]))[0], 0) / loudest;
  const grows = poles.some((p) => p[0] > 0);
  const missing = parts.filter((q) => q.size < 0.03 * loudest).length;
  const slowest = Math.max(...poles.map((p) => p[0]));
  const spectrum = useMemo(() => {
    const v = trace((f) => Math.hypot(...transfer(m, [0, f / 100])), 1, 1000, 500);
    const top = Math.max(...v.map((p) => p[1]).filter(Number.isFinite));
    return v.map(([f, q]) => [f, 20 * Math.log10(Math.max(1e-6, q / top))] as const);
  }, [m]);
  const play = () => sound.play((ctx, out) => {
    const n = Math.round(RATE * LONG);
    const s = new Float32Array(n);
    let peak = 1e-9;
    for (let i = 0; i < n; i++) {
      s[i] = at(i / RATE);
      peak = Math.max(peak, Math.abs(s[i]));
    }
    // Always brought to the same modest level, however large the numbers grow.
    for (let i = 0; i < n; i++) s[i] *= 0.5 / peak;
    return playSamples(ctx, out, s, RATE, { onEnded: sound.ended });
  });
  const grips = [...poles.map((p, i) => ({ p, i, zero: false })), ...zeros.map((p, i) => ({ p, i, zero: true }))];
  const put = (zero: boolean, i: number, x: number, y: number) => {
    const next = (o: P[]) => o.map((q, k) => (k === i ? ([Math.round(clamp(x, -60, 10) * 2) / 2, Math.round(clamp(y, 60, 990))] as const) : q));
    if (zero) setZeros(next);
    else setPoles(next);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Drag the poles (×) and the zeros (○)">
            <Stage
              label="Map of fading rates and tones with three poles and two zeros"
              height={(w) => clamp(w * 1.05, 330, 440)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, AXES);
                c.inside(() => {
                  ctx.fillStyle = INK.warnSoft;
                  ctx.fillRect(c.X(0), c.top, c.right - c.X(0), c.bottom - c.top);
                });
                c.upright(0, INK.warn, [], 1.6);
                for (const [a, f] of poles) {
                  const [x, y] = [c.X(a), c.Y(f)];
                  line(ctx, x - 13, y - 13, x - 7, y - 7, INK.path, 2.6);
                  line(ctx, x + 13, y + 13, x + 7, y + 7, INK.path, 2.6);
                  line(ctx, x - 13, y + 13, x - 7, y + 7, INK.path, 2.6);
                  line(ctx, x + 13, y - 13, x + 7, y - 7, INK.path, 2.6);
                }
                label(ctx, 'grows', c.X(6), c.top + 12, INK.warn, 'center', SMALL);
              }}
              overlay={(w, h) => {
                const l = layout(w, h, AXES);
                return grips.map(({ p, i, zero }) => <Grip key={`${zero}${i}`} x={l.X(p[0])} y={l.Y(p[1])} colour={zero ? INK.start : INK.path} name={`${zero ? 'Zero' : 'Pole'} ${i + 1}`} value={`${fmt(p[0], 1)} per second, ${fmt(p[1], 0)} Hz`} onMove={(x, y) => put(zero, i, l.atX(x), l.atY(y))} onNudge={(x, y) => put(zero, i, p[0] + x, p[1] + 10 * y)} />);
              }}
            />
          </Panel>
          <div>
            <Panel title="The answer to a tap, first 40 milliseconds">
              <Stage
                label="Answer to a tap through time"
                height={(w) => clamp(w * 1.05, 330, 440) / 2 - 16}
                draw={(ctx, w, h) => {
                  const c = chart(ctx, w, h, { x: [0, 40], y: [-2.2, 2.2], xTicks: [0, 10, 20, 30, 40], yTicks: [0], xText: (v) => `${v}`, xName: 'milliseconds', left: 38, bottom: 34, top: 8 });
                  c.level(0, INK.axis, []);
                  c.curve(trace((t) => at(t / 1000), 0, 40, 700), INK.other, 2);
                }}
              />
            </Panel>
            <Panel title="How loud each steady tone comes out">
              <Stage
                label="Loudness of the answer to steady tones"
                height={(w) => clamp(w * 1.05, 330, 440) / 2 - 16}
                draw={(ctx, w, h) => {
                  const c = chart(ctx, w, h, { x: [0, 1000], y: [-80, 5], xTicks: [0, 250, 500, 750, 1000], yTicks: [-60, -40, -20, 0], xName: 'tone in Hz', left: 38, bottom: 34, top: 8 });
                  for (const [, f] of poles) c.upright(f, 'rgba(34, 211, 238, 0.4)');
                  c.curve(spectrum, INK.path, 2.2);
                }}
              />
            </Panel>
          </div>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>poles</Key>
          <Key colour={INK.start}>zeros</Key>
          <Key colour={INK.other}>answer to a tap</Key>
        </Legend>
        {grips.map(({ p, i, zero }) => (
          <span key={`k${zero}${i}`}>
            <Keep name={`${zero ? 'zero' : 'pole'} ${i + 1} fading`} value={p[0]} min={-60} max={10} onRestore={(v) => put(zero, i, v, p[1])} />
            <Keep name={`${zero ? 'zero' : 'pole'} ${i + 1} tone`} value={p[1]} min={60} max={990} onRestore={(v) => put(zero, i, p[0], v)} />
          </span>
        ))}
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Tap it" />
        <Row>{PRESETS.map((p) => <ActionButton key={p.name} onClick={() => { setPoles(p.poles); setZeros(p.zeros); }}>{p.name}</ActionButton>)}</Row>
        <Stats>
          <DemoStat value={slowest > 0 ? 'never' : slowest === 0 ? 'stays for ever' : `${fmt(Math.LN2 / -slowest, 2)} s`} label="until the longest tone has halved" alarming={grows} />
          {parts.map((q, i) => <DemoStat key={i} value={q.size < 0.001 * loudest ? 'silent' : `${fmt((100 * q.size) / loudest, 0)}%`} label={`strength of ${fmt(q.pole[1] * 100, 0)} Hz at the tap`} />)}
        </Stats>
        <Callout>
          {grows
            ? 'A pole has crossed the red line. The answer to a tap now grows until something breaks, like the howl of a microphone too near its loudspeaker. The sound is kept at a safe level here.'
            : missing
              ? `A zero sits on or near a pole and takes its tone out of the answer. ${missing === 1 ? 'That tone is' : 'Those tones are'} still in the machine, but a tap at this place cannot call it up and a listener would never know. This can hide a danger.`
              : `Each pole gives one tone. Its height is the pitch, and its distance from the red line is how fast the tone dies. Zeros only share out the strength. Move the poles away from the line and the bell turns to wood.`}
        </Callout>
        <DemoNote>Every pole has a mirror image below the axis, which is not drawn. The tone is made in your browser when you press the button.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
