'use client';

import React, { useEffect, useRef, useState } from 'react';
import { reynolds } from '@/lib/cellular-automata/gas';
import { mulberry } from '@/lib/cellular-automata/random';
import { TUNNEL, type Frame, type Shape } from '@/lib/cellular-automata/wind-tunnel';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, LabeledSlider, Legend, OptionGroup, PlayButtons, Stats, Swatch, count, disc, drawCells, rgb, useCanvas, useStill, useTick } from '../shared/Kit';
import { STORED_FLOWS } from '@/lib/cellular-automata/stored-flows';
import { useTunnel } from './useTunnel';

const { width: W, height: H, block: B } = TUNNEL;
const [LEFT, RIGHT, WALL] = [rgb(INK.live), rgb(INK.other), rgb('#94a3b8')];
const DOTS = 420;
/** Measured in the demo below this one, at the same filling. */
const VISCOSITY = 0.129;
const SHAPES: { value: Shape; label: string }[] = [{ value: 'disc', label: 'Disc' }, { value: 'plate', label: 'Plate' }, { value: 'wing', label: 'Tilted wing' }, { value: 'none', label: 'Nothing' }];

export function WindTunnel() {
  const [shape, setShape] = useState<Shape>('disc');
  const [speed, setSpeed] = useState(0.35);
  const [again, setAgain] = useState(0);
  /** Whether the wind starts even, instead of with the stored flow. */
  const [even, setEven] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [rub, setRub] = useState(false);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<Frame | null>(null);
  const dots = useRef<{ x: Float32Array; y: Float32Array; random: () => number } | null>(null);
  if (!dots.current) {
    const random = mulberry(4);
    dots.current = { x: Float32Array.from({ length: DOTS }, () => random() * W), y: Float32Array.from({ length: DOTS }, () => random() * H), random };
  }
  const { send, where } = useTunnel(running, box, (f) => {
    const steps = f.step - (frame.current?.step ?? f.step);
    frame.current = f;
    const p = dots.current!;
    for (let i = 0; i < DOTS; i++) {
      const at = Math.min(f.down - 1, Math.floor(p.y[i] / B)) * f.across + Math.min(f.across - 1, Math.floor(p.x[i] / B));
      p.x[i] += f.vx[at] * steps;
      p.y[i] += (f.vy[at] / 0.866) * steps;
      const solid = f.walls[Math.min(H / 4 - 1, Math.max(0, Math.floor(p.y[i] / 4))) * (W / 4) + Math.min(W / 4 - 1, Math.floor(p.x[i] / 4))];
      if (p.x[i] >= W || p.y[i] < 0 || p.y[i] >= H || solid || p.random() < 0.002) {
        p.x[i] = p.random() < 0.6 ? 0 : p.random() * W;
        p.y[i] = p.random() * H;
      }
    }
    redraw();
  });
  const first = useRef(speed);
  first.current = speed;
  useEffect(() => {
    frame.current = null;
    setDrawn(false);
    send({ kind: 'start', speed: first.current, shape, seed: again + 1, grown: !even });
    // One picture is shown even while paused, for readers who prefer less motion.
    send({ kind: 'run', steps: 14 });
  }, [shape, again, even, send]);
  const ref = useCanvas(
    (ctx, w, h) => {
      const f = frame.current;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      if (!f) return;
      drawCells(ctx, f.across, f.down, (i, data, at) => {
        const s = Math.max(-1, Math.min(1, f.spin[i] * 90));
        const c = s > 0 ? LEFT : RIGHT;
        const a = Math.min(1, Math.abs(s) ** 0.8);
        for (let k = 0; k < 3; k++) data[at + k] = 14 + (c[k] - 14) * a;
      }, { x: 0, y: 0, w, h }, true);
      const p = dots.current!;
      for (let i = 0; i < DOTS; i++) disc(ctx, (p.x[i] / W) * w, (p.y[i] / H) * h, w > 500 ? 1.4 : 1, 'rgba(255, 255, 255, 0.8)');
      const [gw, gh] = [W / 4, H / 4];
      ctx.fillStyle = `rgb(${WALL.join()})`;
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (f.walls[j * gw + i]) ctx.fillRect((i / gw) * w, (j / gh) * h, w / gw + 0.6, h / gh + 0.6);
    },
    [tick],
  );
  const put = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const q = e.currentTarget.getBoundingClientRect();
    const [x, y] = [Math.round(((e.clientX - q.left) / q.width) * W), Math.round(((e.clientY - q.top) / q.height) * H)];
    send({ kind: 'wall', x, y, radius: 9, solid: !rub });
    setDrawn(true);
    return { x, y };
  };
  const drag = useSinglePointerDrag<{ x: number; y: number }>({ onStart: put, onMove: (e, last) => { Object.assign(last, put(e)); } });
  const f = frame.current;
  const re = shape === 'none' ? 0 : reynolds(TUNNEL.density, speed, 90, VISCOSITY);
  // Sideways motion behind the obstacle: near zero for a steady wake.
  let sway = 0;
  if (f) for (let j = 12; j < 28; j++) sway += f.vy[j * f.across + 48] / 16;
  const steps = f?.step ?? 0;
  return (
    <DemoFrame>
      <div ref={box} style={{ background: INK.background }}>
        <canvas ref={ref} role="img" aria-label="Gas streaming past an obstacle from the first edge to the opposite one. Draw to add walls." className="block w-full" style={{ aspectRatio: `${W} / ${Math.round(H * 0.866)}`, touchAction: 'pinch-zoom', cursor: 'crosshair' }} {...drag} />
      </div>
      <DemoControls>
        <Legend>
          <Swatch colour={INK.live}>turning clockwise</Swatch>
          <Swatch colour={INK.other}>turning anticlockwise</Swatch>
          <Swatch colour="#94a3b8">solid</Swatch>
          <Swatch colour="#ffffff">dust carried along</Swatch>
        </Legend>
        <OptionGroup aria-label="Obstacle" value={shape} onValueChange={setShape} options={SHAPES} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setAgain(again + 1)} resetLabel="Start again" />
        {shape !== 'none' && <OptionGroup aria-label="How the wind starts" value={even ? 'even' : 'grown'} onValueChange={(v) => setEven(v === 'even')} options={[{ value: 'grown', label: 'Wake already formed' }, { value: 'even', label: 'From an even wind' }]} />}
        <OptionGroup aria-label="Drawing in the tunnel" value={rub ? 'rub' : 'wall'} onValueChange={(v) => setRub(v === 'rub')} options={[{ value: 'wall', label: 'Draw walls' }, { value: 'rub', label: 'Rub out walls' }]} />
        <LabeledSlider label="Wind, in cells per step" min={0} max={0.4} step={0.01} value={speed} displayValue={speed.toFixed(2)} onValueChange={(v) => { setSpeed(v); send({ kind: 'speed', speed: v }); }} />
        <Stats>
          <DemoStat value={count(steps)} label="steps" />
          <DemoStat value={count(W * H)} label="cells" />
          <DemoStat value={shape === 'none' || drawn ? '–' : count(Math.round(re))} label="Reynolds number, about" />
          <DemoStat value={sway > 0.005 ? 'down' : sway < -0.005 ? 'up' : 'straight on'} label="wind behind the obstacle blows" />
        </Stats>
        <DemoCallout>
          {steps === 0
            ? 'The gas is about to start.'
            : speed < 0.03
              ? 'There is hardly any wind. What you see is the random jostle of the particles.'
              : drawn
                ? 'The particles bounce back from whatever you draw. Look for the edges where the flow breaks away and rolls up.'
                : shape === 'none'
                  ? 'Nothing is in the way. Draw something.'
                  : even && steps < 6000
                    ? 'The wake is still building up. Behind the disc and the plate it takes some six thousand steps until it swings.'
                    : shape === 'wing' ? (speed >= 0.2 ? 'The wing turns the wind downwards. The gas pushes back on the wing, and that push is lift.' : 'In so weak a wind the wing hardly bends the flow.')
                    : re >= 55 ? 'The wake swings from side to side, and whirls of opposite sense leave the obstacle by turns. Nothing in the rule mentions a whirl.' : 'At this speed the wake stays quiet. With more wind it begins to swing.'}
        </DemoCallout>
        <DemoNote>Each cell holds up to seven particles, one for each of six directions and one at rest. A step moves them and lets them collide. The colours show averages over blocks of {B} × {B} cells. {!even && shape !== 'none' && `So that you need not wait, the wind starts from a flow this same program worked out before, in ${count(STORED_FLOWS[shape].step)} steps. Only its averages were kept: the page fills the cells at random to match them and runs on from there. `}{where === 'page' ? 'Your browser did not start a background worker, so this runs more slowly on the page itself.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
