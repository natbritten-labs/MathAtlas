'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { Membrane, drawWall } from '@/lib/waves/membrane';
import { CanvasBox, INK, PlayButtons, clamp, cssPoint, disc, fmt, label, paintField, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A ripple tank seen from above: the two-dimensional wave equation on a grid. Tap to drop a
 * pebble, or draw walls for the ripples to bounce off and bend round. A dipper makes steady waves.
 */

const NX = 148;
const NY = 111;
const COURANT = 0.6;
const STEPS = 3;
const GAP = 11; // open cells between the two pieces of wall, once their thickness is counted

type Tool = 'pebble' | 'wall' | 'erase';
type Scene = 'empty' | 'mirror' | 'gap' | 'corner';

const SCENES: { value: Scene; label: string }[] = [
  { value: 'empty', label: 'Open water' },
  { value: 'mirror', label: 'A sloping wall' },
  { value: 'gap', label: 'A wall with a gap' },
  { value: 'corner', label: 'Half a wall' },
];

function addScene(m: Membrane, scene: Scene) {
  if (scene === 'mirror') drawWall(m, 78, 100, 128, 22, 1.6);
  if (scene === 'gap') {
    drawWall(m, 74, 0, 74, 48, 1.6);
    drawWall(m, 74, 62, 74, NY - 1, 1.6);
  }
  if (scene === 'corner') drawWall(m, 74, 0, 74, 55, 1.6);
}

const CALLOUT: Record<Scene, string> = {
  empty: 'Rings spread evenly and get lower as they grow, because the same energy is shared round a longer circle. Two rings pass straight through each other.',
  mirror: 'The reflected ripples look as if they came from a second source behind the wall, the mirror image of the real one. They leave the wall at the same angle as they arrived.',
  gap: 'The gap acts as a new source. When it is small next to the wavelength, the waves beyond it spread in nearly full half-circles. Change the wavelength to compare.',
  corner: 'The waves bend round the end of the wall into the still water behind it. Longer waves bend further, which is why you can hear round a corner but not see round it.',
};

export function RippleTankDemo() {
  const [scene, setScene] = useState<Scene>('gap');
  const [tool, setTool] = useState<Tool>('pebble');
  const [dipper, setDipper] = useState(true);
  const [lambda, setLambda] = useState(13);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const sim = useRef<Membrane | null>(null);

  const setSource = (m: Membrane, on: boolean, wavelength: number) => {
    const omega = (2 * Math.PI) / wavelength;
    // Carry the phase over, so a change of wavelength does not jerk the dipper.
    const old = m.sources[0];
    const phase = old ? (old.omega * m.t + (old.phase ?? 0) - omega * m.t) % (2 * Math.PI) : -omega * m.t;
    m.sources = on ? [{ x: 34, y: 55, omega, amplitude: 1, phase }] : [];
  };
  const build = (next: Scene) => {
    const m = new Membrane({ nx: NX, ny: NY, edge: 'absorbing', courant: COURANT, sponge: 14, damping: 0.001 });
    addScene(m, next);
    setSource(m, dipper, lambda);
    sim.current = m;
  };
  if (!sim.current) build(scene);

  useSimLoop(
    () => {
      for (let i = 0; i < STEPS; i++) sim.current!.step();
      redraw();
    },
    running,
    box,
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      const m = sim.current!;
      paintField(ctx, m.u, NX, NY, { x: 0, y: 0, w: width, h: height }, 0.45, m.wall);
      if (dipper) {
        disc(ctx, (34.5 / NX) * width, (55.5 / NY) * height, 4, INK.drive);
        label(ctx, 'dipper', (34.5 / NX) * width, (55.5 / NY) * height - 14, INK.drive, 'center');
      }
    },
    [tick, scene, dipper],
  );

  const cell = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [px, py] = cssPoint(e);
    return [clamp((px / e.currentTarget.clientWidth) * NX, 0, NX - 1), clamp((py / e.currentTarget.clientHeight) * NY, 0, NY - 1)];
  };
  const eraseAt = (m: Membrane, x: number, y: number) => {
    for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) if (di * di + dj * dj <= 16) m.setWall(Math.round(x) + di, Math.round(y) + dj, false);
  };
  const drag = useSinglePointerDrag<{ last: [number, number] }>({
    onStart: (e) => {
      const p = cell(e);
      const m = sim.current!;
      if (tool === 'pebble') m.splash(p[0], p[1], 3, 1.4);
      else if (tool === 'wall') drawWall(m, p[0], p[1], p[0], p[1], 1.6);
      else eraseAt(m, p[0], p[1]);
      redraw();
      return { last: p };
    },
    onMove: (e, state) => {
      const p = cell(e);
      const m = sim.current!;
      if (tool === 'wall') drawWall(m, state.last[0], state.last[1], p[0], p[1], 1.6);
      else if (tool === 'erase') eraseAt(m, p[0], p[1]);
      state.last = p;
      redraw();
    },
  });

  let lit = 0;
  const m = sim.current!;
  for (let k = 0; k < m.u.length; k++) if (Math.abs(m.u[k]) > 0.03) lit++;

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas
            ref={ref}
            {...drag}
            className="aspect-[4/3] w-full cursor-crosshair touch-pinch-zoom"
            role="img"
            aria-label="A ripple tank seen from above. Crests are pink, troughs are blue, walls are grey."
          />
        </CanvasBox>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            options={[
              { value: 'pebble', label: 'Drop pebbles' },
              { value: 'wall', label: 'Draw walls' },
              { value: 'erase', label: 'Erase walls' },
            ]}
            value={tool}
            onValueChange={setTool}
            aria-label="What touching the water does"
          />
        </div>
        <OptionGroup
          options={SCENES}
          value={scene}
          onValueChange={(s) => {
            setScene(s);
            build(s);
            redraw();
          }}
          aria-label="Starting arrangement of walls"
        />
        <PlayButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onReset={() => {
            build(scene);
            redraw();
          }}
          resetLabel="Start again"
        >
          <ToggleButton
            pressed={dipper}
            onPressedChange={(on) => {
              setDipper(on);
              setSource(sim.current!, on, lambda);
            }}
          >
            Dipper
          </ToggleButton>
          <ActionButton
            onClick={() => {
              sim.current!.splash(100, 40, 3, 1.4);
              redraw();
            }}
          >
            Drop one for me
          </ActionButton>
        </PlayButtons>
        <LabeledSlider
          label="Wavelength of the dipper’s waves"
          value={lambda}
          displayValue={`${fmt(lambda, 0)} cells`}
          min={8}
          max={30}
          step={1}
          onValueChange={(v) => {
            setLambda(v);
            setSource(sim.current!, dipper, v);
          }}
        />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt((100 * lit) / m.u.length, 0)}%`} label="of the water is moving" tone="amber" />
          <DemoStat value={fmt(GAP / lambda, 2)} label="gap width ÷ wavelength (in “A wall with a gap”)" />
        </div>
        <DemoCallout>{CALLOUT[scene]}</DemoCallout>
        <DemoNote>
          Pink is above the still surface, blue below. The wave equation u<sub>tt</sub> = c²(u<sub>xx</sub> + u<sub>yy</sub>) is solved on a {NX} × {NY} grid with c = 1 cell per time unit and Courant number {COURANT} (the limit in
          two dimensions is 1/√2 ≈ 0.707). A sponge round the rim absorbs waves so the tank seems endless. Real water ripples also change speed with wavelength, which this leaves out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
