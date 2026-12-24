'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { fillScene, paint, type Brush, type Launch, type Scene } from '@/lib/quantum-mechanics/plane';
import { cumulative, draw, makeRandom } from '@/lib/quantum-mechanics/random';
import { waveNumber } from '@/lib/quantum-mechanics/units';
import { DemoCallout, INK, Key, Legend, PhaseKey, PlayButtons, clamp, fmt, percent } from '../shared/kit';
import { BOX, PlaneView, type PlaneHandle } from '../shared/PlaneView';
import type { Coarse, Look } from '../shared/planeEngine';

/** Paint walls, hills and wells, and send a wave through them. */

type Place = 'gaps' | 'lens' | 'hill' | 'bowl' | 'forest' | 'empty';
const PLACES: { value: Place; label: string }[] = [
  { value: 'gaps', label: 'Two gaps' },
  { value: 'lens', label: 'Lens' },
  { value: 'hill', label: 'Thin hill' },
  { value: 'bowl', label: 'Bowl' },
  { value: 'forest', label: 'Posts' },
  { value: 'empty', label: 'Empty' },
];
const POSTS = (() => {
  const r = makeRandom(5);
  const out: [number, number][] = [];
  for (let i = 0; i < 400 && out.length < 26; i++) {
    const p: [number, number] = [14 + r() * 20, 1.5 + r() * 22];
    if (out.every(([x, y]) => Math.hypot(x - p[0], y - p[1]) > 3)) out.push(p);
  }
  return out;
})();
const MID = BOX.h / 2;

function build(place: Place, scene: Scene) {
  if (place === 'gaps') fillScene(scene, null, (x, y) => Math.abs(x - 17) < 0.5 && !(Math.abs(Math.abs(y - MID) - 2.6) < 0.9));
  else if (place === 'lens') fillScene(scene, (x, y) => (Math.hypot(x - 28.5, y - MID) < 13.5 && Math.hypot(x - 7.5, y - MID) < 13.5 ? -0.16 : 0), null);
  else if (place === 'hill') fillScene(scene, (x) => (Math.abs(x - 19) < 0.35 ? 0.25 : 0), null);
  else if (place === 'bowl') fillScene(scene, (x, y) => Math.min(0.6, 0.0022 * ((x - 20) ** 2 + (y - MID) ** 2)), null);
  else if (place === 'forest') fillScene(scene, null, (x, y) => POSTS.some(([a, b]) => Math.hypot(x - a, y - b) < 0.75));
  else fillScene(scene, null, null);
}

type Tool = 'wall' | 'hill' | 'well' | 'erase';
const BRUSHES: Record<Tool, Brush> = { wall: { kind: 'wall' }, hill: { kind: 'potential', V: 0.3 }, well: { kind: 'potential', V: -0.3 }, erase: { kind: 'erase' } };

export function PaintLabDemo() {
  const [place, setPlace] = useState<Place>('gaps');
  const [version, setVersion] = useState(0);
  const [run, setRun] = useState(0);
  const [running, setRunning] = useState(true);
  const [energy, setEnergy] = useState(0.15);
  const [aim, setAim] = useState(0);
  const [height, setHeight] = useState(0);
  const [look, setLook] = useState<Look>('phase');
  const [painting, setPainting] = useState(false);
  const [tool, setTool] = useState<Tool>('wall');
  const [size, setSize] = useState(0.8);
  const [touched, setTouched] = useState(false);
  const [cursor, setCursor] = useState<[number, number]>([26, MID]);
  const [stats, setStats] = useState({ total: 1, beyond: 0, time: 0 });
  const [blocked, setBlocked] = useState(false);
  const [dots, setDots] = useState<[number, number][]>([]);
  const [kind, setKind] = useState<'gpu' | 'cpu' | null>(null);
  const handle = useRef<PlaneHandle | null>(null);
  const rand = useRef(makeRandom(23));
  const launched = useRef(true);

  const launch: Launch = useMemo(() => {
    const k = waveNumber(energy);
    const a = (aim * Math.PI) / 180;
    return { x: 7.5, y: MID - height, sx: 1.7, sy: 2.1, kx: k * Math.cos(a), ky: -k * Math.sin(a) };
  }, [energy, aim, height]);

  const onStats = useCallback((c: Coarse, time: number) => {
    let beyond = 0;
    for (let k = 0; k < c.p.length; k++) if (((k % c.nx) + 0.5) / c.nx > 0.5) beyond += c.p[k];
    setStats({ total: Math.min(1, c.total), beyond, time });
    // Start over once nearly everything has left the box, unless walls fill the place it starts from.
    if (time === 0) {
      launched.current = c.total >= 0.03;
      setBlocked(!launched.current);
    } else if (c.total < 0.03 && launched.current) setRun((r) => r + 1);
  }, []);

  const restart = () => {
    setRun((r) => r + 1);
    setDots([]);
    setRunning(true);
  };
  const dab = (x: number, y: number) => {
    const h = handle.current;
    if (!h) return;
    paint(h.scene, x, y, size, BRUSHES[tool]);
    h.engine.updateScene();
    setTouched(true);
  };
  const at = (e: React.PointerEvent<HTMLDivElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * BOX.w, ((e.clientY - r.top) / r.height) * BOX.h];
  };
  const drag = useSinglePointerDrag<{ last: [number, number] }, HTMLDivElement>({
    onStart: (e) => {
      const p = at(e);
      dab(...p);
      setCursor(p);
      return { last: p };
    },
    onMove: (e, s) => {
      const p = at(e);
      const n = Math.max(1, Math.ceil(Math.hypot(p[0] - s.last[0], p[1] - s.last[1]) / (size * 0.6)));
      for (let i = 1; i <= n; i++) dab(s.last[0] + ((p[0] - s.last[0]) * i) / n, s.last[1] + ((p[1] - s.last[1]) * i) / n);
      s.last = p;
      setCursor(p);
    },
  });
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 2 : 0.5;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (move) {
      e.preventDefault();
      setCursor(([x, y]) => [clamp(x + move[0], 0, BOX.w), clamp(y + move[1], 0, BOX.h)]);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      dab(...cursor);
    }
  };

  const look1 = (many: number) => {
    const h = handle.current;
    if (!h) return;
    const d = h.engine.density();
    const c = cumulative(d);
    const left = c[c.length - 1] * h.scene.h ** 2;
    const found: [number, number][] = [];
    for (let i = 0; i < many; i++) {
      // What the edges have absorbed is found nowhere in the box.
      if (rand.current() > left) continue;
      const k = draw(c, rand.current);
      found.push([((k % h.scene.nx) + rand.current()) * h.scene.h, (Math.floor(k / h.scene.nx) + rand.current()) * h.scene.h]);
    }
    setDots((old) => [...old, ...found].slice(-600));
    setRunning(false);
  };

  const gone = 1 - stats.total;
  return (
    <DemoFrame>
      <PlaneView
        build={(s) => build(place, s)}
        sceneKey={`${place} ${version}`}
        launch={launch}
        launchKey={`${JSON.stringify(launch)} ${run}`}
        running={running}
        look={look}
        handle={handle}
        onReady={setKind}
        onStats={onStats}
        label={`A wave packet moving through ${touched ? 'a painted scene' : PLACES.find((p) => p.value === place)!.label.toLowerCase()} in a box 40 by 25 nanometres`}
      >
        <svg viewBox={`0 0 ${BOX.w} ${BOX.h}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <line x1={launch.x} y1={launch.y} x2={launch.x + 4 * Math.cos((aim * Math.PI) / 180)} y2={launch.y - 4 * Math.sin((aim * Math.PI) / 180)} stroke={INK.exact} strokeWidth={0.12} strokeDasharray="0.4 0.3" />
          {dots.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={0.16} fill="#fff" stroke="#0a0a1a" strokeWidth={0.06} />
          ))}
          {painting && <circle cx={cursor[0]} cy={cursor[1]} r={size} fill="none" stroke="#fff" strokeWidth={0.12} />}
        </svg>
        {painting && (
          <div
            className="absolute inset-0 cursor-crosshair outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
            style={{ touchAction: 'pinch-zoom' }}
            tabIndex={0}
            role="application"
            aria-label="Painting area. Arrow keys move the brush, Space paints."
            data-keyboard-scope
            onKeyDown={onKeyDown}
            {...drag}
          />
        )}
      </PlaneView>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => { if (!running) setDots([]); setRunning(!running); }} onReset={restart} resetLabel="Launch again">
          <ActionButton onClick={() => look1(1)}>Look for it</ActionButton>
          <ActionButton onClick={() => look1(100)}>Look in 100 runs</ActionButton>
        </PlayButtons>
        <OptionGroup
          aria-label="Scene"
          options={PLACES}
          value={place}
          onValueChange={(p) => {
            setPlace(p);
            setVersion((v) => v + 1);
            setTouched(false);
            setDots([]);
            setRunning(true);
          }}
        />
        <div className="space-y-3 rounded-lg border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <ToggleButton pressed={painting} onPressedChange={setPainting} aria-label="Paint with a finger or the mouse">
              {painting ? 'Painting is on' : 'Paint'}
            </ToggleButton>
            {painting && (
              <OptionGroup
                aria-label="Brush"
                options={[
                  { value: 'wall', label: 'Wall' },
                  { value: 'hill', label: 'Hill' },
                  { value: 'well', label: 'Well' },
                  { value: 'erase', label: 'Erase' },
                ]}
                value={tool}
                onValueChange={setTool}
              />
            )}
          </div>
          {painting ? (
            <>
              <LabeledSlider label="Brush radius" value={size} displayValue={`${fmt(size, 1)} nm`} min={0.3} max={2.5} step={0.1} onValueChange={setSize} />
              <p className="text-xs text-muted-foreground">Drag on the picture. While painting is on, one finger paints instead of scrolling. With a keyboard, focus the picture, move the brush with the arrow keys and press Space.</p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">Turn painting on to add walls, hills and wells of your own, even while the wave is moving.</p>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Energy" value={energy} displayValue={`${fmt(energy, 2)} eV`} min={0.03} max={0.3} step={0.01} onValueChange={setEnergy} />
          <LabeledSlider label="Direction" value={aim} displayValue={`${fmt(aim, 0)}°`} min={-60} max={60} step={1} onValueChange={setAim} />
          <LabeledSlider label="Starting height" value={height} displayValue={`${fmt(height, 1)} nm`} min={-6} max={6} step={0.5} onValueChange={setHeight} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(stats.time, 0)} fs`} label="since launch" />
          <DemoStat value={percent(stats.total)} label="chance it is still in the box" />
          <DemoStat value={percent(Math.min(stats.beyond, stats.total))} label="chance it is in the far half" />
          <DemoStat value={dots.length} label="places found, one per run" />
        </div>
        <DemoCallout>
          {dots.length > 0 ? (
            <>
              Each white dot is one electron from one separate run, looked for at this moment. {dots.length < 20 ? 'One dot says almost nothing. Look in a hundred runs.' : 'Together they trace out the bright parts of the wave. No single electron is spread over them: each is found at one dot.'}
            </>
          ) : blocked ? (
            <>There is wall all over the place where the wave starts, so there is nothing to launch. Erase some of it, or move the starting height, and launch again.</>
          ) : gone > 0.5 ? (
            <>More than half of the wave has gone through the edges of the picture, which soak it up. The total was 100% at launch and nothing else removes it, except painting a wall over it.</>
          ) : touched ? (
            <>Your own scene. Nothing here was worked out beforehand: the equation is being stepped forward in every cell as you paint.</>
          ) : place === 'gaps' ? (
            <>The wave goes through both gaps, and beyond the wall the two parts overlap in bright and dark beams. Paint over one gap and launch again: the beams vanish.</>
          ) : place === 'lens' ? (
            <>In the blue well the electron moves faster and its wave is shorter, so the patch bends the wave to a focus just as glass bends light.</>
          ) : place === 'hill' ? (
            <>The strip is higher than the electron’s energy unless you raise it above 0.25 eV. Some of the wave gets through all the same.</>
          ) : place === 'bowl' ? (
            <>In a round bowl the packet rolls from side to side as a ball would, and gathers itself again after each swing. Give it a direction and it circles.</>
          ) : place === 'forest' ? (
            <>Every post sends out ripples, and the ripples add. After a while the wave is speckled all over, like laser light on a wall.</>
          ) : (
            <>With nothing in the way the packet moves in a line and spreads. Paint something in front of it.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <ToggleButton pressed={look === 'density'} onPressedChange={(v) => setLook(v ? 'density' : 'phase')} aria-label="Hide the phase and show only the chance">
            Hide the phase
          </ToggleButton>
          <Legend>
            {look === 'phase' && <PhaseKey />}
            <Key colour={INK.wall}>wall</Key>
            <Key colour="#61402f">hill</Key>
            <Key colour="#163c6d">well</Key>
          </Legend>
        </div>
        <DemoNote>
          The Schrödinger equation for one electron in a box 40 by 25 nm, stepped forward by a leapfrog scheme on {kind === 'gpu' ? 'the graphics card' : kind === 'cpu' ? 'the processor (this browser offers no floating-point graphics)' : 'your device'}. Brightness is |ψ|,
          so faint parts show. The outer 4 nm absorb what reaches them, and the run starts again when less than 3% is left.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
