'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ActionButton } from '@/components/shared/DemoControls';
import { contourPoint, contours, flood, heights, pull } from '@/lib/algebraic-topology/morse';
import { makeSurface, normalsOf, type Kind } from '@/lib/algebraic-topology/surface';
import { Callout, disc, INK, Key, LabeledSlider, label, Legend, line, plural, Scene3, signed, SMALL, Stage, useRunning, type Eye, type Shape3 } from '../shared/kit';
import { meet, tube, twoTone } from '../shared/draw';

const KINDS: { id: Kind; name: string; reach: number; up: number[] }[] = [
  { id: 'sphere', name: 'Ball', reach: 1.55, up: [0.05, 1, 0.03] },
  { id: 'torus', name: 'Ring standing up', reach: 1.7, up: [0.06, 1, 0.09] },
  { id: 'double', name: 'Two rings', reach: 2.05, up: [0.94, 0.3, 0.11] },
];
const DOT = { pit: INK.fill, pass: INK.loop, peak: INK.wrong } as const;
const SAID = { piece: 'A pit: a new pool appears.', join: 'A pass: two pools meet and become one.', loop: 'A pass: the water meets itself and closes a loop round something dry.', fill: 'A peak goes under: the dry patch inside a loop is gone, and the loop with it.', close: 'The last peak goes under. The whole surface is wet, and it closes up round a hollow.' };
/** Sculpt a surface, let the water rise, and see every pit, pass and peak change the holes of the wet part. */
export function FloodDemo() {
  const [kind, setKind] = useState<Kind>('torus');
  const { reach, up } = KINDS.find((k) => k.id === kind)!;
  const base = useMemo(() => makeSurface(kind, kind === 'sphere' ? 0.17 : 0.155), [kind]);
  const [points, setPoints] = useState<{ of: typeof base; at: number[][] } | null>(null);
  const [part, setPart] = useState(0.4);
  const [tool, setTool] = useState<'turn' | 'out' | 'in'>('turn');
  const [running, setRunning] = useRunning();
  const surface = useMemo(() => {
    const at = points?.of === base ? points.at : base.points;
    return at === base.points ? base : { ...base, points: at, normals: normalsOf(at, base.faces) };
  }, [base, points]);
  const slow = useDeferredValue(surface);
  const h = useMemo(() => heights(surface.points, up), [surface, up]);
  const stages = useMemo(() => flood(slow, heights(slow.points, up)), [slow, up]);
  const [lo, hi] = [Math.min(...h), Math.max(...h)];
  const level = lo + (hi - lo) * (0.002 + 0.996 * part) + 1e-7;
  const past = stages.filter((s) => s.critical.height <= level);
  const now = past[past.length - 1];
  const betti = now?.betti ?? [0, 0, 0];
  const shape = useMemo((): Shape3 => {
    const shore = contours(surface, h, level);
    const faces = twoTone(surface, h, level, '#0ea5e9', INK.space);
    return {
      faces,
      rods: shore.flatMap((c) => tube(c.map((e) => contourPoint(surface.points, h, e, level)), INK.law, 0.012, true)),
      balls: stages.map((s) => ({ at: slow.points[s.critical.corner].map((v, i) => v + 0.02 * slow.normals[s.critical.corner][i]), colour: DOT[s.critical.kind], r: s === now ? 0.075 : 0.05 })),
    };
  }, [surface, h, level, stages, slow, now]);
  const sculpt = useRef(surface);
  sculpt.current = surface;
  const push = (eye: Eye) => ({
    move: (x: number, y: number) => {
      const s = sculpt.current;
      const hit = meet(eye, s, x, y);
      if (!hit) return;
      const next = pull(s.points, s.normals, hit.at, tool === 'out' ? 0.028 : -0.028, 0.24);
      if (next.some((p) => Math.hypot(...p) > reach * 1.12)) return;
      setPoints({ of: base, at: next });
    },
  });
  const count = (kindOf: 'pit' | 'pass' | 'peak') => stages.filter((s) => s.critical.kind === kindOf).reduce((t, s) => t + s.critical.weight, 0);
  const [pits, passes, peaks] = [count('pit'), count('pass'), count('peak')];
  const g = kind === 'sphere' ? 0 : kind === 'torus' ? 1 : 2;
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={reach} label="A surface with water rising over it" height={(w) => Math.min(480, Math.max(310, w * 0.6))}
        onFrame={(dt) => { if (running) setPart((p) => (p >= 1 ? 0 : Math.min(1, p + dt * 0.055))); }}
        start={[[0.94, 0, 0.34], [0.1, 0.95, -0.28], [-0.32, 0.3, 0.9]]}
        grab={tool === 'turn' ? undefined : (_, eye) => push(eye)} />
      <Stage
        label="Pieces, loops and hollows of the wet part against the water level"
        height={() => 132}
        draw={(ctx, w, H) => {
          const [x0, x1] = [14, w - 14];
          const X = (v: number) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
          const rows = [{ name: 'pieces', colour: INK.fill }, { name: 'loops', colour: INK.loop }, { name: 'hollows', colour: INK.hollow }];
          const most = Math.max(2, ...stages.map((s) => Math.max(...s.betti)));
          rows.forEach((r, k) => {
            const y = 36 + 36 * k;
            const unit = 22 / most;
            stages.forEach((s, i) => {
              const from = X(s.critical.height);
              const to = i + 1 < stages.length ? X(stages[i + 1].critical.height) : x1;
              ctx.fillStyle = r.colour;
              ctx.globalAlpha = s.critical.height <= level ? 0.9 : 0.28;
              if (s.betti[k]) ctx.fillRect(from, y - s.betti[k] * unit, Math.max(1, to - from), s.betti[k] * unit);
            });
            ctx.globalAlpha = 1;
            line(ctx, x0, y, x1, y, INK.grid);
            label(ctx, r.name, x0, y - 28, INK.dim, 'left', SMALL);
          });
          line(ctx, X(level), 6, X(level), H - 20, INK.law, 1.5);
          stages.forEach((s) => disc(ctx, X(s.critical.height), H - 12, 4.5, DOT[s.critical.kind]));
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Surface" value={kind} onValueChange={(k) => setKind(k)} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
          <OptionGroup aria-label="Dragging on the surface" value={tool} onValueChange={setTool} options={[{ value: 'turn', label: 'Turn' }, { value: 'out', label: 'Pull out' }, { value: 'in', label: 'Push in' }]} />
          <ActionButton disabled={points?.of !== base} onClick={() => setPoints(null)}>Smooth again</ActionButton>
        </div>
        <LabeledSlider label="Water level" value={part} min={0} max={1} step={0.001} onValueChange={(v) => { setRunning(false); setPart(v); }} displayValue={`${Math.round(100 * part)}%`} />
        <ActionButton primary onClick={() => setRunning(!running)}>{running ? 'Hold the water' : 'Let it rise'}</ActionButton>
        <Legend>
          <Key colour={DOT.pit} dot>pit</Key>
          <Key colour={DOT.pass} dot>pass</Key>
          <Key colour={DOT.peak} dot>peak</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${betti[0]}, ${betti[1]}, ${betti[2]}`} label="pieces, loops and hollows of the wet part" />
          <DemoStat value={`${pits} − ${passes} + ${peaks}`} label={`pits − passes + peaks = ${signed(pits - passes + peaks)}`} />
          <DemoStat value={`${pits}, ${passes}, ${peaks}`} label={`at least 1, ${2 * g}, 1, because the surface has 1 piece, ${plural(2 * g, 'loop')} and 1 hollow`} />
        </div>
        <Callout>{now ? SAID[now.did[now.did.length - 1]] : 'All dry. Let the water rise.'} Between the coloured points nothing changes at all: the shore only slides.</Callout>
        <DemoNote>Pull a bump out far enough and you get a new peak, and with it a new pass. New points come in pairs that cancel, so pits − passes + peaks never moves from {2 - 2 * g}. The height here is measured along a slightly tilted direction, so that no two of these points are at one level.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
