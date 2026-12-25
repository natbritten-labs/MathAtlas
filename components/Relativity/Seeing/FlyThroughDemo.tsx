'use client';

import { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { gamma } from '@/lib/relativity/minkowski';
import { exposure, placeInView, shifted, STREET, streetRay, traceStreet, type Effects } from '@/lib/relativity/street';
import type { Vec3 } from '@/lib/relativity/seeing';
import { createPainter, type Painter } from '../shared/gl';
import { BOLD, Callout, clamp, disc, fmt, INK, Keep, Key, label, LabeledSlider, Legend, line, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';
import { STREET_SHADER } from './streetShader';

const SEEN: Effects = { contraction: true, delay: true, colour: true, beaming: false };
const same = (a: Effects, b: Effects) => (Object.keys(a) as (keyof Effects)[]).every((k) => a[k] === b[k]);

/** The same picture on the processor, coarser: for machines without WebGL. */
function paintByHand(canvas: HTMLCanvasElement, W: number, H: number, view: { beta: number; z: number; yaw: number; pitch: number; tan: number }, on: Effects) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const image = ctx.createImageData(W, H);
  const g = gamma(view.beta);
  const [cp, sp, cy, sy] = [Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw), Math.sin(view.yaw)];
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = ((2 * i + 1 - W) / W) * view.tan;
      const y = ((H - 2 * j - 1) / W) * view.tan;
      const n = Math.hypot(x, y, 1);
      const [a, b, c] = [x / n, (cp * y + sp) / n, (cp - sp * y) / n];
      const d: Vec3 = [cy * a + sy * c, b, cy * c - sy * a];
      let col = traceStreet([0, 1.35, view.z], streetRay(d, view.beta, on), 16);
      const D = 1 / (g * (1 - view.beta * d[2]));
      if (on.colour) col = shifted(col, D);
      if (on.beaming) col = col.map((v) => exposure(v, D)) as Vec3;
      const at = 4 * (j * W + i);
      for (let k = 0; k < 3; k++) image.data[at + k] = 255 * Math.min(1, Math.max(0, col[k]));
      image.data[at + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
}

/** Fly down a street close to the speed of light, with each effect on its own switch. */
export function FlyThroughDemo() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const painter = useRef<Painter | null>(null);
  const slow = useRef({ scale: 1, sum: 0, n: 0 });
  const [mode, setMode] = useState<'wait' | 'gl' | 'hand' | 'lost'>('wait');
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [beta, setBeta] = useState(0.65);
  const [on, setOn] = useState(SEEN);
  const [z, setZ] = useState(1);
  const [look, setLook] = useState({ yaw: 0, pitch: 0 });
  const [wide, setWide] = useState(100);
  const [running, setRunning] = useRunning();
  const g = gamma(beta);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    painter.current = createPainter(el, STREET_SHADER);
    setMode(painter.current ? 'gl' : 'hand');
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => {
      ro.disconnect();
      painter.current?.dispose();
      painter.current = null;
    };
  }, []);
  useSimLoop(
    (dt) => {
      const s = slow.current;
      s.sum += dt;
      if (++s.n === 40) {
        // Slower than about 25 pictures a second: paint fewer pixels.
        if (s.sum / s.n > 0.04 && s.scale > 0.35) s.scale *= 0.75;
        s.sum = s.n = 0;
      }
      setZ((v) => (v + 3 * beta * Math.min(dt, 0.1)) % STREET);
    },
    running && mode !== 'lost',
    box,
  );
  useEffect(() => {
    if (!canvas.current || !size.w || mode === 'wait' || mode === 'lost') return;
    const tan = Math.tan((wide * Math.PI) / 360);
    const view = { beta, z, yaw: look.yaw, pitch: look.pitch, tan };
    if (mode === 'hand') {
      const W = Math.min(150, Math.round(size.w / 3));
      paintByHand(canvas.current, W, Math.max(1, Math.round((W * size.h) / size.w)), view, on);
      return;
    }
    if (!painter.current || painter.current.lost()) {
      setMode('lost');
      return;
    }
    const k = Math.min(window.devicePixelRatio || 1, 1.5) * slow.current.scale;
    painter.current.draw(Math.round(size.w * k), Math.round(size.h * k), {
      u_size: [Math.round(size.w * k), Math.round(size.h * k)],
      u_beta: beta,
      u_z: z,
      u_yaw: look.yaw,
      u_pitch: look.pitch,
      u_tan: tan,
      'i:u_contraction': on.contraction ? 1 : 0,
      'i:u_delay': on.delay ? 1 : 0,
      'i:u_colour': on.colour ? 1 : 0,
      'i:u_beaming': on.beaming ? 1 : 0,
    });
  }, [size, mode, beta, z, look, wide, on]);
  const aim = (yaw: number, pitch: number) => setLook({ yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch: clamp(pitch, -0.9, 0.9) });
  const drag = useSinglePointerDrag<{ x: number; y: number; yaw: number; pitch: number }, HTMLCanvasElement>({
    onStart: (e) => ({ x: e.clientX, y: e.clientY, ...look }),
    onMove: (e, s) => aim(s.yaw - (e.clientX - s.x) * 0.006, s.pitch + (e.clientY - s.y) * 0.005),
  });
  const flip = (k: keyof Effects) => (v: boolean) => setOn({ ...on, [k]: v });
  // Looking straight to the side, light came from this angle away from straight ahead.
  const side = (Math.acos(-beta) * 180) / Math.PI;
  const ahead = g * (1 + beta);
  const back = Math.abs(look.yaw) > Math.PI / 2;
  // How squarely the camera looks along the flight, and the farthest from straight ahead that its picture reaches.
  const facing = Math.cos(look.yaw) * Math.cos(look.pitch);
  const passed = Math.cos(Math.min(Math.PI, Math.abs(look.yaw) + (wide * Math.PI) / 360)) < beta;
  const full = same(on, { contraction: true, delay: true, colour: true, beaming: true });
  const measured = same(on, { contraction: true, delay: false, colour: false, beaming: false });

  return (
    <DemoFrame>
      <div ref={box}>
        <div className="relative h-[280px] w-full sm:h-[430px]" style={{ background: INK.background }}>
          <canvas
            ref={canvas}
            role="img"
            aria-label="View from a camera flying along a street close to the speed of light"
            tabIndex={0}
            className="absolute inset-0 block h-full w-full cursor-grab select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 active:cursor-grabbing"
            style={{ touchAction: 'pinch-zoom' }}
            onKeyDown={(e) => {
              const d = { ArrowRight: [0.1, 0], ArrowLeft: [-0.1, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
              if (!d) return;
              e.preventDefault();
              aim(look.yaw + d[0], look.pitch + d[1]);
            }}
            {...drag}
          />
          <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/55 px-2 py-1 text-xs text-white">{measured ? 'measured, not seen' : full ? 'what a camera records' : on.contraction && on.delay ? `seen: true shapes${on.colour ? ' and colours' : ''}${on.beaming ? ' and brightness' : ''}` : 'not a real view: parts switched off'}</span>
          {mode === 'lost' && <p className="absolute inset-x-4 top-1/2 rounded bg-black/70 p-3 text-center text-sm text-white">The graphics card stopped answering. Reload the page to fly again.</p>}
        </div>
        <Stage
          label="The street from above: where it is now for the camera, and where it is seen"
          height={(w) => (w < 560 ? 170 : 200)}
          draw={(ctx, w, h) => {
            const u = Math.min(w / 34, h / 9.5);
            const cy = h / 2;
            const cx = w * 0.36;
            const at = (x: number, zz: number, e: Pick<Effects, 'contraction' | 'delay'>): [number, number] => {
              const p = placeInView(x, zz, beta, e);
              return [cx + p.z * u, cy - p.x * u];
            };
            const grid = (e: Pick<Effects, 'contraction' | 'delay'>, colour: string, width: number) => {
              for (const x of [-3.2, 3.2]) polyline(ctx, Array.from({ length: 161 }, (_, i) => at(x, -90 + 1.1 * i, e)).filter(([X]) => X > -30 && X < w + 30), colour, width);
              for (let k = -24; k <= 24; k++) {
                const zz = k * 4 - (z % 4);
                polyline(ctx, Array.from({ length: 17 }, (_, i) => at(-2.6 + (5.2 * i) / 16, zz, e)).filter(([X]) => X > -30 && X < w + 30), colour, width);
              }
            };
            grid({ contraction: true, delay: false }, 'rgba(56,189,248,0.75)', 1.3);
            grid({ contraction: true, delay: true }, 'rgba(253,224,71,0.8)', 1.5);
            const half = (wide * Math.PI) / 360;
            for (const s of [-1, 1]) line(ctx, cx, cy, cx + 400 * Math.cos(look.yaw + s * half), cy - 400 * Math.sin(look.yaw + s * half), 'rgba(232,121,249,0.5)', 1, [4, 4]);
            disc(ctx, cx, cy, 6, INK.mover);
            label(ctx, 'from above', 8, 12, INK.dim, 'left', SMALL);
            label(ctx, 'flying this way →', w - 8, 12, INK.mover, 'right', BOLD);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>gates where they are now, for the camera</Key>
          <Key colour={INK.light}>gates where they are seen</Key>
          <Key colour={INK.mover} dashed>edges of the view</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed" value={beta} min={0} max={0.99} step={0.01} displayValue={`${fmt(beta, 2)} c`} onValueChange={setBeta} />
          <LabeledSlider label="Width of view" value={wide} min={50} max={130} step={5} displayValue={`${wide}°`} onValueChange={setWide} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton aria-label="Length contraction" pressed={on.contraction} onPressedChange={flip('contraction')}>Contraction</ToggleButton>
          <ToggleButton aria-label="Light takes time to arrive" pressed={on.delay} onPressedChange={flip('delay')}>Light’s travel time</ToggleButton>
          <ToggleButton aria-label="Doppler colours" pressed={on.colour} onPressedChange={flip('colour')}>Colour shift</ToggleButton>
          <ToggleButton aria-label="Brightness of light ahead and behind" pressed={on.beaming} onPressedChange={flip('beaming')}>Brightness</ToggleButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => setOn({ contraction: true, delay: true, colour: true, beaming: true })}>All that a camera records</ActionButton>
          <ActionButton onClick={() => setOn({ contraction: true, delay: false, colour: false, beaming: false })}>What you would measure</ActionButton>
          <ActionButton onClick={() => aim(back ? 0 : Math.PI, 0)}>{back ? 'Look ahead' : 'Look back'}</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`÷ ${fmt(g, 2)}`} label="street’s measured length" />
          <DemoStat value={`× ${fmt(ahead, 2)}`} label="frequency of light from straight ahead" />
          <DemoStat value={`${fmt(side, 0)}°`} label="from ahead: the true direction, in the street, of what you see at 90°" />
        </div>
        <Callout>
          {beta < 0.02 ? (
            <>Standing still, all four switches do nothing. Speed up.</>
          ) : measured ? (
            <>This is the world you would work out from many clocks and rulers: the street squeezed {fmt(g, 2)} times, straight as ever. No camera can take this picture, because light from the far end takes longer to arrive.</>
          ) : on.contraction && on.delay ? (
            <>
              {facing > 0.5
                ? `Nothing looks squashed. The street straight ahead looks stretched ${fmt(ahead, 1)} times${passed ? ', and near the edges of the view you see things you have already passed, from behind' : ', and straight walls and gates bend'}. `
                : facing < -0.5
                  ? `Behind you the street does look shorter, ${fmt(ahead, 1)} times: contraction and the light’s travel time both work that way here. `
                  : passed ? 'Looking sideways, you see walls that you have already passed, from behind. ' : 'To the side, straight walls and gates bend. '}
              {on.beaming ? (facing < -0.5 ? 'It is dim, too. ' : 'Ahead, everything blazes; behind, it fades. ') : ''}
              {on.colour && beta > 0.4 ? (facing > 0.5 ? 'Colours run towards blue ahead, and warmth you could not see before moves into view.' : facing < -0.5 ? 'What you see here left as violet and ultraviolet light.' : '') : 'Switch single effects off to see what each contributes.'}
            </>
          ) : on.delay ? (
            <>Travel time without contraction: the view Newton would have predicted, had he taken the finite speed of light seriously. Switch contraction on and the scene only loses some of its depth.</>
          ) : (
            <>Neither contraction nor delay: the street as a slow camera sees it, at a speed where that is wrong.</>
          )}
        </Callout>
        <DemoNote>
          {mode === 'hand' ? 'Drawn without the graphics card, so the picture is coarse. ' : ''}The flight is shown in slow motion. Beyond the red and the violet every surface is treated as grey paint in sunlight, so colours and brightness are an estimate; the shapes are exact. Round balls always cover a round patch of the sky, whatever the speed. A flat picture stretches them near its edges, and would do so at rest as well.
        </DemoNote>
      </DemoControls>
      <Keep name="look yaw" value={look.yaw} min={-4} max={4} onRestore={(yaw) => setLook((o) => ({ ...o, yaw }))} />
      <Keep name="look pitch" value={look.pitch} min={-0.9} max={0.9} onRestore={(pitch) => setLook((o) => ({ ...o, pitch }))} />
    </DemoFrame>
  );
}
