'use client';

import { useEffect, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { quadrupole, waveTowards, type Body, type Shake } from '@/lib/relativity/waves';
import { Callout, clamp, disc, fmt, Grip, INK, Keep, KeepPoint, Key, label, LabeledSlider, Legend, line, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

type Mode = 'orbit' | 'hand' | 'pulse';
const DT = 0.02;
const SPEED = 2.2;
const KEEP = 700;
const REACH = 9;
/** Bodies at time t; for the reader's hand, the second body moves opposite to the first. */
function bodies(mode: Mode, t: number, omega: number, hand: readonly [number, number]): Body[] {
  if (mode === 'orbit') return [1, -1].map((s) => ({ m: 1, x: s * 0.8 * Math.cos(omega * t), y: s * 0.8 * Math.sin(omega * t) }));
  if (mode === 'hand') return [1, -1].map((s) => ({ m: 1, x: s * hand[0], y: s * hand[1] }));
  const r = 0.75 + 0.3 * Math.sin(omega * t);
  // A shell breathing in and out: a round body, seen edge on.
  return Array.from({ length: 24 }, (_, i) => ({ m: 1 / 12, x: r * Math.cos((i * Math.PI) / 12), y: r * Math.sin((i * Math.PI) / 12) }));
}
interface Sim {
  t: number;
  hand: [number, number];
  speed: [number, number];
  q: Shake[];
  /** Second derivatives, newest last. */
  shakes: Shake[];
}
/** A round shell keeps its quadrupole equal in all three directions, and those equal parts send no wave. */
const strain = (mode: Mode, s: Shake, phi: number) => (mode === 'pulse' ? 0 : waveTowards(s, phi));
function advance(sim: Sim, mode: Mode, omega: number, aim: readonly [number, number]) {
  sim.t += DT;
  // The mass follows the reader's hand on a stiff, damped spring, so that its motion is smooth.
  for (const i of [0, 1] as const) {
    sim.speed[i] += DT * (60 * (aim[i] - sim.hand[i]) - 14 * sim.speed[i]);
    sim.hand[i] += DT * sim.speed[i];
  }
  sim.q.push(quadrupole(bodies(mode, sim.t, omega, sim.hand)));
  const [a, b, c] = sim.q.slice(-3);
  if (sim.q.length > 3) sim.q.shift();
  sim.shakes.push(c && b ? ([0, 1, 2].map((i) => (c[i] - 2 * b[i] + a[i]) / (DT * DT)) as unknown as Shake) : [0, 0, 0]);
  if (sim.shakes.length > KEEP) sim.shakes.shift();
}
function start(mode: Mode, omega: number): Sim {
  const sim: Sim = { t: 0, hand: [1.1, 0], speed: [0, 0], q: [], shakes: [] };
  // The first view of the shaken pair: it has just been shaken.
  for (let i = 0; i < 420; i++) advance(sim, mode, omega, mode === 'hand' && i > 120 && i < 330 ? [1.1 + 0.55 * Math.sin(i * 0.09), 0.3 * Math.sin(i * 0.045)] : [1.1, 0]);
  return sim;
}

/** Shake masses and watch gravitational waves leave them. */
export function GravWaveVisualizer() {
  const box = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>('orbit');
  const [omega, setOmega] = useState(1.8);
  const [aim, setAim] = useState<[number, number]>([1.1, 0]);
  const [phi, setPhi] = useState(0.35);
  const [, setFrame] = useState(0);
  const sim = useRef<Sim | null>(null);
  sim.current ??= start('orbit', 1.8);
  const owed = useRef(0);
  const sheet = useRef<{ c: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData } | null>(null);
  const [running, setRunning] = useRunning();
  useEffect(() => {
    const c = document.createElement('canvas');
    c.width = 176;
    c.height = 110;
    const ctx = c.getContext('2d');
    if (ctx && typeof ctx.createImageData === 'function') sheet.current = { c, ctx, img: ctx.createImageData(176, 110) };
  }, []);
  useSimLoop((dt) => {
    owed.current = Math.min(0.12, owed.current + dt * 1.2);
    while (owed.current >= DT) {
      owed.current -= DT;
      if (sim.current) advance(sim.current, mode, omega, aim);
    }
    setFrame((n) => n + 1);
  }, running, box);
  const choose = (m: Mode) => {
    setMode(m);
    setAim([1.1, 0]);
    sim.current = start(m, omega);
  };
  const S = sim.current;
  const at = (r: number, angle: number) => {
    const back = r / SPEED / DT;
    const i = S.shakes.length - 1 - back;
    if (i < 1) return 0;
    const k = Math.floor(i);
    const f = i - k;
    const [a, b] = [S.shakes[k], S.shakes[Math.min(S.shakes.length - 1, k + 1)]];
    return strain(mode, [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])], angle);
  };
  const D = 6;
  const loud = Math.max(...Array.from({ length: 160 }, (_, i) => Math.abs(at(D + i * 0.03, phi))));
  const now = bodies(mode, S.t, omega, S.hand);
  const move = (x: number, y: number) => {
    const r = Math.hypot(x, y);
    const k = r > 1.7 ? 1.7 / r : r < 0.25 ? 0.25 / Math.max(r, 1e-6) : 1;
    setAim([x * k, y * k]);
  };

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Waves spreading from moving masses, seen in the plane of their motion"
          height={(w) => clamp(w * 0.6, 280, 500)}
          draw={(ctx, w, h) => {
            const u = Math.max(w / 2 / REACH, h / 2 / 5.6);
            const s = sheet.current;
            if (s) {
              const { width: W, height: H, data } = s.img;
              for (let j = 0; j < H; j++)
                for (let i = 0; i < W; i++) {
                  const x = (((i + 0.5) / W) * w - w / 2) / u;
                  const y = (h / 2 - ((j + 0.5) / H) * h) / u;
                  const r = Math.hypot(x, y);
                  const v = r < 0.9 ? 0 : Math.tanh((at(r, Math.atan2(y, x)) / Math.sqrt(0.6 + r)) * 0.42) * clamp((r - 0.9) / 0.9, 0, 1);
                  const k = 4 * (j * W + i);
                  const a = Math.abs(v);
                  const [R, G, B] = v > 0 ? [232, 121, 249] : [56, 189, 248];
                  data[k] = 10 + a * (R - 10);
                  data[k + 1] = 10 + a * (G - 10);
                  data[k + 2] = 26 + a * (B - 26);
                  data[k + 3] = 255;
                }
              s.ctx.putImageData(s.img, 0, 0);
              ctx.imageSmoothingEnabled = true;
              ctx.drawImage(s.c, 0, 0, w, h);
            }
            for (const b of now) disc(ctx, w / 2 + b.x * u, h / 2 - b.y * u, mode === 'pulse' ? 4 : 10, INK.mass);
            const [dx, dy] = [w / 2 + D * u * Math.cos(phi), h / 2 - D * u * Math.sin(phi)];
            // A detector: two arms, along and across the line of sight.
            const stretch = 1 + 0.12 * clamp(at(D, phi), -3, 3);
            for (const [a, l] of [[phi + Math.PI / 2, 26 * stretch], [phi, 26 / stretch]]) line(ctx, dx - l * Math.cos(a) / 2, dy + l * Math.sin(a) / 2, dx + l * Math.cos(a) / 2, dy - l * Math.sin(a) / 2, INK.event, 3);
          }}
          overlay={(w, h) => {
            const u = Math.max(w / 2 / REACH, h / 2 / 5.6);
            const reach = Math.min(D * u, w / 2 - 22);
            return (
              <>
                {mode === 'hand' && <Grip x={w / 2 + aim[0] * u} y={h / 2 - aim[1] * u} colour={INK.event} name="One of the two masses" value={`${fmt(aim[0], 1)}, ${fmt(aim[1], 1)}`} size={26} onMove={(x, y) => move((x - w / 2) / u, (h / 2 - y) / u)} onNudge={(d, e) => move(aim[0] + 0.25 * d, aim[1] + 0.25 * e)} />}
                <Grip x={w / 2 + reach * Math.cos(phi)} y={clamp(h / 2 - D * u * Math.sin(phi), 14, h - 14)} colour={INK.data} name="Detector" value={`${fmt((phi * 180) / Math.PI, 0)} degrees`} size={34} onMove={(x, y) => setPhi(Math.atan2(h / 2 - y, x - w / 2))} onNudge={(d, e) => setPhi(phi + 0.05 * (e - d))} />
              </>
            );
          }}
        />
        <Stage
          label="What the detector records"
          height={() => 130}
          draw={(ctx, w, h) => {
            label(ctx, 'recorded by the detector', 8, 13, INK.data, 'left', SMALL);
            label(ctx, 'now', w - 8, 13, INK.dim, 'right', SMALL);
            const mid = h / 2 + 8;
            line(ctx, 0, mid, w, mid, INK.axis);
            const n = 260;
            polyline(ctx, Array.from({ length: n }, (_, i) => [w - (i / n) * w, mid - clamp(at(D + i * 0.045, phi) * 11, -46, 46)]), INK.data, 2);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mass} dot>masses</Key>
          <Key colour={INK.mover} dot>stretched across your line of sight</Key>
          <Key colour={INK.home} dot>squeezed</Key>
          <Key colour={INK.data} dot>detector: drag it round</Key>
        </Legend>
        <OptionGroup aria-label="Source" value={mode} onValueChange={choose} options={[{ value: 'orbit', label: 'Two bodies in orbit' }, { value: 'hand', label: 'Shake them yourself' }, { value: 'pulse', label: 'A round star breathing' }]} />
        {mode !== 'hand' && <LabeledSlider label={mode === 'orbit' ? 'Speed of the orbit' : 'Speed of the breathing'} value={omega} min={0.5} max={3} step={0.05} displayValue={`${fmt(omega / (2 * Math.PI), 2)} turns a second`} onValueChange={setOmega} />}
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(loud, 1)} label="strength at the detector" />
          <DemoStat value={mode === 'orbit' ? `${fmt((2 * omega) / (2 * Math.PI), 2)} a second` : mode === 'pulse' ? 'none' : loud > 0.3 ? 'your rhythm' : 'silence'} label="waves arriving" />
        </div>
        <Callout>
          {mode === 'pulse' ? (
            <>The star swells and shrinks, and not a ripple leaves it. Outside a round body gravity depends only on its mass, and that stays the same. To make waves, matter has to move out of round.</>
          ) : mode === 'hand' ? (
            loud < 0.3 ? (
              <>Quiet. Grab a mass and shake it; its partner moves the opposite way, because nothing can push off from empty space. Steady motion sends nothing. Only changes of speed do.</>
            ) : (
              <>Your waves are travelling outwards at the speed of light, and will go on without you. Try shaking twice as fast: the waves become much stronger.</>
            )
          ) : (
            <>
              The masses take {fmt((2 * Math.PI) / omega, 1)} seconds to go round, and two waves arrive in that time, since after half a turn the pair looks the same again. {omega > 2.2 ? 'At this speed the waves are strong, and in reality they would carry away energy and draw the pair together.' : 'Speed the orbit up, and the strength grows as the square of the speed.'}
            </>
          )}
        </Callout>
      </DemoControls>
      <KeepPoint name="mass" x={aim[0]} y={aim[1]} min={0.24} max={1.71} onRestore={(x, y) => setAim([x, y])} />
      <Keep name="detector" value={phi} min={-7} max={7} onRestore={setPhi} />
    </DemoFrame>
  );
}
