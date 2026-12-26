'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { climb, RULES, type Rule } from '@/lib/polytopes/climb';
import { stepsBetween } from '@/lib/polytopes/puzzles';
import { faceNormal, fromWord, meshFromWalls, wallAcross } from '@/lib/polytopes/solids';
import { cross, direction, dist, dot, norm, random, scale, unit, add, type Vec } from '@/lib/polytopes/vec';
import { Callout, INK, Key, LabeledSlider, Legend, PlayButtons, plural, useSimLoop } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

interface Wall { normal: number[]; offset: number }
type Start = 'cube' | 'twelve' | 'stone' | 'ball';
const STARTS: { value: Start; label: string }[] = [{ value: 'stone', label: 'Cut stone' }, { value: 'cube', label: 'Cube' }, { value: 'twelve', label: 'Dodecahedron' }, { value: 'ball', label: 'Many faces' }];
const flats = (word: string): Wall[] => {
  const m = fromWord(word);
  return m.faces.map((f) => {
    const normal = faceNormal(m.points, f);
    return { normal, offset: dot(normal, m.points[f[0]]) };
  });
};
const thrown = (n: number, seed: number): Wall[] => {
  const rnd = random(seed);
  return Array.from({ length: n }, (_, i) => ({ normal: direction(3, rnd), offset: i < 8 ? 0.9 + 0.2 * rnd() : 0.92 + 0.12 * rnd() }));
};
/** The starting solids all have three faces at every corner, and cutting a corner keeps it so. */
const make = (s: Start): Wall[] => {
  if (s === 'cube') return flats('C');
  if (s === 'twelve') return flats('D');
  let seed = s === 'stone' ? 12 : 5;
  for (;;) {
    const w = thrown(s === 'stone' ? 18 : 60, seed++);
    const m = meshFromWalls(w);
    if (m && Math.max(...m.points.map(norm)) < 1.6) return w;
  }
};
const MOST = 90;
/** A corner lower than this is too blunt for another cut to show. */
const LEAST = 1e-3;
const GOAL = unit([0.25, 1, 0.3]);
const lowest = (pts: readonly Vec[], g: Vec) => pts.reduce<number>((b, p, i) => (dot(p, g) < dot(pts[b], g) ? i : b), 0);
/** Carve a solid, choose which way is up, and let the simplex method walk its edges to the highest corner. */
export function SculptAndClimbDemo() {
  const [kind, setKind] = useState<Start>('stone');
  const [walls, setWalls] = useState<Wall[]>(() => make('stone'));
  const [goal, setGoal] = useState<number[]>(GOAL);
  const [from, setFrom] = useState<number[] | null>(null);
  const [rule, setRule] = useState<Rule>('dantzig');
  const [tool, setTool] = useState<'cut' | 'start'>('cut');
  const [steps, setSteps] = useState(99);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const m = useMemo(() => meshFromWalls(walls)!, [walls]);
  const graph = useMemo(() => stepsBetween(m), [m]);
  const begin = useMemo(() => (from ? m.points.reduce<number>((b, p, i) => (dist(p, from) < dist(m.points[b], from) ? i : b), 0) : lowest(m.points, goal)), [m, from, goal]);
  const basisOf = useMemo(() => m.points.map((_, v) => m.faces.flatMap((f, k) => (f.includes(v) ? [m.wall[k]] : []))), [m]);
  const runs = useMemo(() => {
    const p = { rows: walls.map((w) => w.normal), limits: walls.map((w) => w.offset), goal };
    return Object.fromEntries(RULES.map((r) => [r.id, climb(p, basisOf[begin].slice(0, 3), r.id, random(11), 400)]));
  }, [walls, goal, basisOf, begin]);
  const path = runs[rule].path;
  const last = path.length - 1;
  const k = Math.min(steps, last);
  const top = m.points.reduce<number>((b, p, i) => (dot(p, goal) > dot(m.points[b], goal) ? i : b), 0);
  // Two corners can be equally high, and then the nearer one counts.
  const short = Math.min(...m.points.flatMap((p, i) => (dot(p, goal) > dot(m.points[top], goal) - 1e-9 ? [graph.steps[begin][i]] : [])));
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.7) return;
    clock.current = 0;
    if (k >= last) setRunning(false);
    else setSteps(k + 1);
  }, running, box);
  const across = (c: number) => (walls.length < MOST ? wallAcross(m, c, 0.4, LEAST) : null);
  const blunt = !across(top);
  const cut = (c: number) => {
    const w = across(c);
    if (!w) return;
    setWalls([...walls, w]);
    setSteps(999);
  };
  const shape = useMemo<Shape3>(() => {
    const s = solid(m, { colour: INK.shape, alpha: 0.5, edge: '#fecdd3', r: 0.008, corners: INK.law, cornerIds: true, ball: 0.026 });
    const tip = scale(goal, 1.95);
    s.balls![begin] = { at: m.points[begin], colour: INK.partner, r: 0.065, id: begin };
    for (let i = 1; i <= k; i++) {
      s.rods!.push({ from: path[i - 1], to: path[i], colour: INK.answer, r: 0.026 });
      s.balls!.push({ at: path[i], colour: INK.answer, r: i === k ? 0.07 : 0.042 });
    }
    s.rods!.push({ from: scale(goal, 1.35), to: tip, colour: INK.cut, r: 0.02 });
    s.balls!.push({ at: tip, colour: INK.cut, r: 0.09, id: 9999 });
    // The level reached so far.
    const at = dot(path[k], goal);
    const u = unit(cross(goal, Math.abs(goal[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]));
    const v = cross(goal, u);
    s.faces!.push({ loop: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => add(scale(goal, at), add(scale(u, 1.35 * a), scale(v, 1.35 * b)))), colour: INK.cut, alpha: 0.13 });
    return s;
  }, [m, goal, begin, path, k]);
  const lean = Math.round((Math.acos(Math.max(-1, Math.min(1, goal[1]))) * 180) / Math.PI);
  const round = Math.round((Math.atan2(goal[2], goal[0]) * 180) / Math.PI);
  const aim = (a: number, b: number) => {
    const [p, q] = [(a * Math.PI) / 180, (b * Math.PI) / 180];
    setGoal([Math.sin(q) * Math.cos(p), Math.cos(q), Math.sin(q) * Math.sin(p)]);
  };
  const start = (s: Start) => {
    setKind(s);
    setWalls(make(s));
    setFrom(null);
    setSteps(999);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3
          label={`A solid with ${m.points.length} corners, and a walk along its edges`}
          height={(w) => Math.min(540, Math.max(350, w * 0.66))}
          reach={2}
          shape={shape}
          onTap={(h) => {
            if (h.kind !== 'ball' || h.id >= 9999) return;
            if (tool === 'cut') cut(h.id);
            else {
              setFrom(m.points[h.id]);
              setSteps(999);
            }
          }}
          grab={(h, eye) => (h.kind === 'ball' && h.id === 9999 ? { move: (x, y) => setGoal(unit(eye.beside(x, y, scale(goal, 1.95)))) } : null)}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Solid" value={kind} onValueChange={start} options={STARTS} />
        <OptionGroup aria-label="Tapping a corner" value={tool} onValueChange={setTool} options={[{ value: 'cut', label: 'Tap a corner to cut it off' }, { value: 'start', label: 'Tap a corner to start there' }]} />
        <OptionGroup aria-label="Rule" value={rule} onValueChange={(v) => { setRule(v); setSteps(999); }} options={RULES.map((r) => ({ value: r.id, label: r.name }))} />
        <PlayButtons running={running} onToggle={() => { clock.current = 0; if (!running && k >= last) setSteps(0); setRunning(!running); }}>
          <ActionButton disabled={blunt} onClick={() => cut(top)}>Cut off the highest corner</ActionButton>
          <ActionButton onClick={() => { setFrom(null); setSteps(999); }}>Start at the lowest</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Steps taken" value={k} min={0} max={Math.max(1, last)} displayValue={`${k} of ${last}`} onValueChange={(v) => { setRunning(false); setSteps(v); }} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Tip the arrow" value={lean} min={0} max={180} displayValue={`${lean}°`} onValueChange={(v) => aim(round, v)} />
          <LabeledSlider label="Swing it round" value={round} min={-180} max={180} displayValue={`${round}°`} onValueChange={(v) => aim(v, Math.max(1, lean))} />
        </div>
        <Legend>
          <Key colour={INK.partner} dot>start</Key>
          <Key colour={INK.answer}>the walk</Key>
          <Key colour={INK.cut}>which way is up (drag its tip), and the level reached</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={last} label={`steps by this rule; the solid has ${m.points.length} corners`} />
          <DemoStat value={short} label="steps on the shortest way" />
          <DemoStat value={RULES.map((r) => runs[r.id].path.length - 1).join(' ')} label="steps by the five rules, in the order of the buttons" />
        </div>
        <Callout>
          {k < last
            ? `The rule here: ${RULES.find((r) => r.id === rule)!.says}. From this corner at least one edge still climbs.`
            : last === 0
              ? 'The walk starts at the top, so there is nothing to do.'
              : `At the top after ${plural(last, 'step')}. No edge climbs from here. For a solid without dents that is enough: no other corner is higher, and nobody had to look at the ${m.points.length - path.length} corners that were not visited.`}
        </Callout>
        <DemoNote>Every corner here has three edges, and cutting one off keeps it so.{walls.length >= MOST ? ' That is as many walls as this demo takes.' : blunt ? ' The top is as good as flat by now. Tip the arrow, or cut somewhere else.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
