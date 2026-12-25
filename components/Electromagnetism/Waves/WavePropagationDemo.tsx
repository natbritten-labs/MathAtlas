'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { DT, PML, dab, makeMatter, put, type Matter, type Stuff } from '@/lib/electromagnetism/fdtd';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, backing, clamp, cssPoint, fmt, sci, useLatest, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';
import { cpuTank, gpuTank, type Running } from './tank';

/** Maxwell's equations running in a tank that can be painted with metal, glass and foam. */

/** A cell stands for 1 mm. */
const MM = 1;
type Scene = 'open' | 'dish' | 'lens' | 'glass' | 'guide' | 'cage' | 'slits' | 'own';
interface Setup {
  aerials: [number, number][];
  /** Angle of a wide beam from the edge, radians, or nothing. */
  beam: number | null;
  wave: number;
  probe: [number, number];
  lay: (m: Matter, nx: number, ny: number, wave: number) => void;
}
const fill = (m: Matter, nx: number, ny: number, stuff: Stuff, f: (x: number, y: number) => boolean) => {
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (f(i, j)) put(m, j * nx + i, stuff);
};
/** Cells between the walls of the pipe, on which the field is zero. */
const PIPE = 32;
/** Spacing of the wires of the cage. */
const WIRES = 6;
/** Places are given as fractions of the open part of the tank. */
const SETUPS: Record<Exclude<Scene, 'own'>, Setup> = {
  open: { aerials: [[0.3, 0.5]], beam: null, wave: 22, probe: [0.8, 0.3], lay: () => {} },
  dish: {
    aerials: [[0.24, 0.5]],
    beam: null,
    wave: 16,
    probe: [0.85, 0.5],
    // A parabola with the aerial at its focus.
    lay: (m, nx, ny) => {
      const [fx, fy] = [PML + 0.24 * (nx - 2 * PML), ny / 2];
      const f = 0.17 * (ny - 2 * PML);
      fill(m, nx, ny, 'metal', (x, y) => Math.abs(y - fy) < 0.4 * (ny - 2 * PML) && Math.abs(x - (fx - f + (y - fy) ** 2 / (4 * f))) < 2.2);
    },
  },
  lens: {
    aerials: [],
    beam: 0,
    wave: 14,
    probe: [0.72, 0.5],
    lay: (m, nx, ny) => {
      const [cx, cy, half] = [PML + 0.36 * (nx - 2 * PML), ny / 2, 0.36 * (ny - 2 * PML)];
      const R = half * 1.25;
      const d = Math.sqrt(R * R - half * half);
      fill(m, nx, ny, 'glass', (x, y) => Math.hypot(x - cx - d, y - cy) < R && Math.hypot(x - cx + d, y - cy) < R);
      fill(m, nx, ny, 'metal', (x, y) => Math.abs(x - cx) < 2 && Math.abs(y - cy) > half + 1);
    },
  },
  glass: { aerials: [], beam: 0.62, wave: 14, probe: [0.75, 0.85], lay: (m, nx, ny) => fill(m, nx, ny, 'glass', (_, y) => y > ny * 0.55) },
  guide: {
    aerials: [[0.1, 0.5]],
    beam: null,
    wave: 24,
    probe: [0.92, 0.5],
    lay: (m, nx, ny) => fill(m, nx, ny, 'metal', (x, y) => x > PML + 0.03 * (nx - 2 * PML) && x < nx - PML - 0.12 * (nx - 2 * PML) && Math.abs(Math.abs(y - Math.round(ny / 2)) - PIPE / 2 - 1) < 2),
  },
  cage: {
    aerials: [[0.18, 0.5]],
    beam: null,
    wave: 30,
    probe: [0.66, 0.5],
    lay: (m, nx, ny) => {
      const [cx, cy, r] = [PML + 0.66 * (nx - 2 * PML), ny / 2, 0.3 * (ny - 2 * PML)];
      const n = Math.max(8, Math.round((2 * Math.PI * r) / WIRES));
      for (let k = 0; k < n; k++) dab(m, nx, ny, Math.round(cx + r * Math.cos((2 * Math.PI * k) / n)), Math.round(cy + r * Math.sin((2 * Math.PI * k) / n)), 1.5, 'metal');
    },
  },
  slits: {
    aerials: [],
    beam: 0,
    wave: 13,
    probe: [0.9, 0.5],
    lay: (m, nx, ny) => fill(m, nx, ny, 'metal', (x, y) => Math.abs(x - PML - 0.24 * (nx - 2 * PML)) < 2.5 && Math.abs(Math.abs(y - ny / 2) - 22) > 5),
  },
};
const LABELS: Record<Scene, string> = { open: 'Empty tank', dish: 'Dish', lens: 'Lens', glass: 'Sea of glass', guide: 'Pipe for waves', cage: 'Wire cage', slits: 'Two slits', own: 'Your own' };
const BRUSHES: { value: Stuff; label: string }[] = [{ value: 'metal', label: 'Metal' }, { value: 'glass', label: 'Glass' }, { value: 'soak', label: 'Black foam' }, { value: 'air', label: 'Rub out' }];

export function WavePropagationDemo() {
  const [scene, setScene] = useState<Scene>('lens');
  const [setup, setSetup] = useState(SETUPS.lens);
  const [aerials, setAerials] = useState(SETUPS.lens.aerials);
  const [beam, setBeam] = useState(SETUPS.lens.beam);
  const [probe, setProbe] = useState(SETUPS.lens.probe);
  const [wave, setWave] = useState(SETUPS.lens.wave);
  const [brush, setBrush] = useState<Stuff>('metal');
  const [size, setSize] = useState(3);
  const [view, setView] = useState<'wave' | 'glow'>('wave');
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const canvas = useRef<HTMLCanvasElement>(null);
  const tank = useRef<Running | null>(null);
  const matter = useRef<Matter | null>(null);
  const [, redraw] = useRedraw();
  const [kind, setKind] = useState<'gpu' | 'cpu' | null>(null);
  const phase = useRef(0);
  const strength = useRef(0);
  const last = useRef(0);
  const cell = w ? (kind === 'cpu' ? 4 : w < 500 ? 2 : 2.6) : 1;
  const nx = Math.max(60, Math.round(w / cell)) + 2 * PML;
  const ny = Math.max(60, Math.round(h / cell)) + 2 * PML;
  const place = ([a, b]: [number, number]): [number, number] => [PML + a * (nx - 2 * PML), PML + b * (ny - 2 * PML)];
  const live = useLatest({ aerials, beam, wave, view, probe });

  const paint = () => {
    const t = tank.current;
    const c = canvas.current;
    if (!t || !c) return;
    t.draw(view, view === 'wave' ? 1.1 : 1.6);
    redraw();
  };
  const run = (steps: number) => {
    const t = tank.current;
    if (!t) return;
    const o = live.current;
    const k = (2 * Math.PI) / o.wave;
    for (let i = 0; i < steps; i++) {
      phase.current += k * DT;
      // The source fades in, so that it does not begin with a crack.
      const rise = Math.min(1, t.t / 60);
      const s = rise * Math.sin(phase.current);
      t.step(
        o.aerials.map((a) => ({ x: Math.round(place(a)[0]), y: Math.round(place(a)[1]), value: 0.62 * s })),
        o.beam === null ? null : { feed: { x: PML + 2, y: o.beam === 0 ? ny / 2 : PML + 0.2 * (ny - 2 * PML), wide: o.beam === 0 ? 0.42 * (ny - 2 * PML) : 0.15 * (ny - 2 * PML), angle: o.beam, value: 1.1 * rise }, phase: phase.current, k },
      );
    }
    const now = performance.now();
    if (now - last.current > 160 || steps > 20) {
      last.current = now;
      const [x, y] = place(o.probe);
      strength.current = t.glow(x, y);
    }
  };

  useEffect(() => {
    const c = canvas.current;
    if (!c || !w) return;
    const m = makeMatter(nx, ny);
    setup.lay(m, nx, ny, wave);
    matter.current = m;
    let t = kind === 'cpu' ? null : gpuTank(c, nx, ny, m);
    if (!t) {
      if (kind !== 'cpu') return setKind('cpu');
      t = cpuTank(c, nx, ny, m);
    } else if (kind === null) setKind('gpu');
    tank.current = t;
    const held = tank.current;
    // If the graphics card is taken away, carry on with the processor.
    const lost = (e: Event) => {
      e.preventDefault();
      setKind('cpu');
    };
    c.addEventListener('webglcontextlost', lost);
    // Let the wave cross the tank before anyone looks.
    run(kind === 'cpu' ? 120 : 260);
    paint();
    return () => {
      c.removeEventListener('webglcontextlost', lost);
      held.dispose();
      tank.current = null;
    };
    // The wavelength changes in place, and so do the aerials.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nx, ny, setup, kind === 'cpu', w > 0]);

  useSimLoop(
    (dt) => {
      if (dt <= 0) return;
      run(kind === 'cpu' ? 2 : 4);
      paint();
    },
    running,
    box,
  );
  useEffect(() => {
    if (!running) paint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const choose = (v: Scene) => {
    setScene(v);
    if (v === 'own') return;
    const s = { ...SETUPS[v] };
    setSetup(s);
    setAerials(s.aerials);
    setBeam(s.beam);
    setProbe(s.probe);
    setWave(s.wave);
    phase.current = 0;
  };
  const stroke = (x: number, y: number) => {
    const m = matter.current;
    if (!m) return;
    dab(m, nx, ny, PML + x / cell, PML + y / cell, size, brush);
  };
  const [backW, backH] = backing(w, h, 1400);
  const drag = useSinglePointerDrag<{ at: [number, number] }>({
    onStart: (e) => {
      const at = cssPoint(e);
      stroke(...at);
      if (matter.current) tank.current?.lay(matter.current);
      if (scene !== 'own') setScene('own');
      if (!running) paint();
      return { at };
    },
    onMove: (e, st) => {
      const at = cssPoint(e);
      const n = Math.max(1, Math.ceil(Math.hypot(at[0] - st.at[0], at[1] - st.at[1]) / Math.max(2, size * cell * 0.5)));
      for (let i = 1; i <= n; i++) stroke(st.at[0] + (i / n) * (at[0] - st.at[0]), st.at[1] + (i / n) * (at[1] - st.at[1]));
      if (matter.current) tank.current?.lay(matter.current);
      st.at = at;
      if (!running) paint();
    },
  });
  const level = Math.sqrt(strength.current);
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[320px] w-full overflow-hidden sm:h-[460px]" style={{ background: INK.background }}>
        <canvas key={kind === 'cpu' ? 'cpu' : 'gpu'} ref={canvas} width={backW} height={backH} className="absolute inset-0 h-full w-full cursor-crosshair" style={{ touchAction: 'pinch-zoom' }} role="img" aria-label={`Electromagnetic waves ${fmt(wave * MM, 0)} millimetres long in a tank. Scene: ${LABELS[scene]}.`} {...drag} />
        {w > 0 && (
          <Grips
            grips={[...aerials.map(([a, b], i) => ({ x: a * w, y: b * h, name: `Aerial ${i + 1}`, colour: INK.current })), { x: probe[0] * w, y: probe[1] * h, name: 'Probe; press Enter to paint here', value: `field ${fmt(level, 2)}`, colour: INK.measured }]}
            step={8}
            onMove={(i, x, y) => {
              const p: [number, number] = [clamp(x / w, 0.02, 0.98), clamp(y / h, 0.03, 0.97)];
              if (i < aerials.length) setAerials(aerials.map((a, k) => (k === i ? p : a)));
              else setProbe(p);
            }}
            onKey={(i, k) => {
              if (i !== aerials.length || (k !== 'Enter' && k !== ' ')) return false;
              stroke(probe[0] * w, probe[1] * h);
              if (matter.current) tank.current?.lay(matter.current);
              setScene('own');
              if (!running) paint();
              return true;
            }}
          />
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Scene" options={(Object.keys(LABELS) as Scene[]).map((k) => ({ value: k, label: LABELS[k], disabled: k === 'own' && scene !== 'own' }))} value={scene} onValueChange={choose} />
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup aria-label="Paint with" options={BRUSHES} value={brush} onValueChange={setBrush} />
          <LabeledSlider className="min-w-[160px] flex-1" label="Width of the brush" value={size} displayValue={`${fmt(2 * size * MM, 0)} mm`} min={1} max={14} step={1} onValueChange={setSize} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label="Wavelength" value={wave} displayValue={`${fmt(wave * MM, 0)} mm (${fmt(299.792 / (wave * MM), 1)} GHz)`} min={9} max={80} step={1} onValueChange={setWave} />
          <OptionGroup aria-label="Show" options={[{ value: 'wave', label: 'The wave' }, { value: 'glow', label: 'Its brightness' }]} value={view} onValueChange={setView} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton disabled={aerials.length >= 6} onClick={() => setAerials([...aerials, [0.12 + 0.1 * aerials.length, 0.75]])}>Add an aerial</ActionButton>
          <ActionButton disabled={!aerials.length} onClick={() => setAerials(aerials.slice(0, -1))}>Remove one</ActionButton>
          <ActionButton onClick={() => { setSetup({ ...SETUPS.open, lay: () => {} }); setScene('own'); }}>Empty the tank</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(level, 3)} label="strength of the wave at the probe, scaled" />
          <DemoStat value={`${sci(((nx - 2 * PML) * MM) / 299.792, 2)} ns`} label={`light takes to cross the tank, ${fmt(((nx - 2 * PML) * MM) / 10, 0)} cm wide`} />
        </div>
        <DemoCallout>
          {scene === 'lens' ? (
            <>Light goes slower in glass, so the middle of each crest falls behind the edges, and the crests curl round to a point. Shorter waves make a smaller spot.</>
          ) : scene === 'dish' && (0.8 * (ny - 2 * PML)) / wave < 3 ? (
            <>The dish is now only {fmt((0.8 * (ny - 2 * PML)) / wave, 1)} wavelengths across, too small to make a beam, and the wave spreads as it leaves. A radio telescope has to be huge for this reason.</>
          ) : scene === 'dish' ? (
            <>From the focus, every path to the dish and out again takes the same time, so the circles leave as straight crests. Drag the aerial off the focus and the beam swings away.</>
          ) : scene === 'glass' ? (
            <>Part of the beam bounces off the surface and part goes in, bent towards the upright, with its crests closer together. The two boundary conditions on the fields decide the shares.</>
          ) : scene === 'guide' ? (
            wave < 2 * PIPE ? (
              <>Half a wavelength is {fmt((wave * MM) / 2, 0)} mm and fits between walls {PIPE * MM} mm apart, so the wave zigzags all the way down the pipe. Make it longer.</>
            ) : (
              <>Half a wavelength is {fmt((wave * MM) / 2, 0)} mm, too much for the {PIPE * MM} mm between the walls. Nothing travels down the pipe. The field dies away within a few centimetres.</>
            )
          ) : scene === 'cage' ? (
            wave >= 20 ? (
              <>The wires stand about {WIRES * MM} mm apart, much closer than the length of the wave, and the inside of the cage is nearly dark. Shorten the wave, or rub out a few wires, and see it come in.</>
            ) : (
              <>At {fmt(wave * MM, 0)} mm the wave is getting short enough to slip between the wires, which stand about {WIRES * MM} mm apart. The mesh in the door of a microwave oven stops 12 cm waves and lets light through.</>
            )
          ) : scene === 'slits' ? (
            <>Each slit sends out circles of its own. Where two crests arrive together the wave is strong, and where a crest meets a trough there is nothing.</>
          ) : scene === 'open' ? (
            <>A charge moving up and down in the aerial, seen end on, sends out rings {fmt(wave * MM, 0)} mm apart. Each ring is a crest of the electric field. Paint something in their way.</>
          ) : (
            <>Drag across the tank to paint. Try to hide the orange probe from the source, or to pour as much of the wave on it as you can.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>electric field towards you</Key>
          <Key colour="#7d5cfa">electric field away from you</Key>
          <Key colour={INK.metal}>metal</Key>
          <Key colour="#1f4d6b">glass, in which light goes at two thirds of its speed</Key>
          <Key colour={INK.current} dot>aerial</Key>
          <Key colour={INK.measured} dot>probe</Key>
        </Legend>
        <DemoNote>
          Maxwell’s equations stepped on a grid by Kane Yee’s method of 1966, {kind === 'cpu' ? 'on the processor, because this browser gives no access to a suitable graphics card' : 'on your graphics card'}. The world is flat: the electric field points straight out of the page and the magnetic field lies in it. Each cell is a millimetre, metal is perfect, and the edges soak up what reaches them. With a keyboard, move the probe and press Enter to paint.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
