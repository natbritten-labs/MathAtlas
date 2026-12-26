'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fromWord, meshFromPoints, type Mesh } from '@/lib/polytopes/solids';
import { hit, shortestWalks, type Spot } from '@/lib/polytopes/unfold';
import { faceNormal } from '@/lib/polytopes/solids';
import { norm, scale } from '@/lib/polytopes/vec';
import { Callout, disc, fmt, INK, Key, Legend, line, Pair, Panel, plural, polygon, Stage, tag, type Frame2 } from '../shared/kit';
import { Scene3, type Eye, type Hit, type Shape3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

const ROOM = meshFromPoints([-15, 15].flatMap((x) => [-6, 6].flatMap((y) => [-6, 6].map((z) => [x, y, z]))));
type Id = 'room' | 'cube' | 'octahedron' | 'dodecahedron' | 'icosahedron';
const WORD: Record<Exclude<Id, 'room'>, string> = { cube: 'C', octahedron: 'O', dodecahedron: 'D', icosahedron: 'I' };
const START: Record<Id, [number[], number[]]> = {
  room: [[-15, 5, 0], [15, -5, 0]],
  cube: [[-1, 0.55, 0.3], [1, -0.5, -0.25]],
  octahedron: [[-1, 0.7, 0.4], [1, -0.6, -0.5]],
  dodecahedron: [[-1, 0.7, 0.4], [1, -0.6, -0.5]],
  icosahedron: [[-1, 0.7, 0.4], [1, -0.6, -0.5]],
};
const spot = (m: Mesh, p: readonly number[]): Spot => hit(m, scale(p, 40), scale(p, -1)) ?? { face: 0, point: m.points[0] };
const lay = (id: Id, m: Mesh): [Spot, Spot] => (id === 'room'
  ? (START.room.map((p) => ({ face: m.faces.findIndex((f) => Math.abs(faceNormal(m.points, f)[0] - Math.sign(p[0])) < 0.1), point: p })) as [Spot, Spot])
  : [spot(m, START[id][0]), spot(m, START[id][1])]);
/** The spider, the fly, and the shortest way over a solid: a straight line on the right piece of paper. */
export function ShortestWalkDemo() {
  const [id, setId] = useState<Id>('room');
  const mesh = useMemo(() => (id === 'room' ? ROOM : fromWord(WORD[id])), [id]);
  const [ends, setEnds] = useState<[Spot, Spot]>(() => lay('room', ROOM));
  const [pick, setPick] = useState(0);
  const walks = useMemo(() => shortestWalks(mesh, ends[0], ends[1], 5), [mesh, ends]);
  const shown = Math.min(pick, walks.length - 1);
  const w0 = walks[shown];
  const size = norm(mesh.points[0]);
  const shape = useMemo<Shape3>(() => {
    const s = solid(mesh, { colour: (k) => (w0?.faces.includes(k) ? INK.shape : '#475569'), alpha: 0.55, edge: '#94a3b8', r: size * 0.006 });
    const lift = (p: readonly number[]) => scale(p, 1.004);
    if (w0) s.rods!.push(...w0.points.slice(1).map((p, i) => ({ from: lift(w0.points[i]), to: lift(p), colour: INK.answer, r: size * 0.013 })));
    s.balls = [{ at: ends[0].point, colour: INK.partner, r: size * 0.05, id: 0 }, { at: ends[1].point, colour: INK.cut, r: size * 0.05, id: 1 }];
    return s;
  }, [mesh, w0, ends, size]);
  const grab = (h: Hit, eye: Eye) => (h.kind !== 'ball' ? null : {
    move: (x: number, y: number) => {
      const { from, along } = eye.ray(x, y);
      const s = hit(mesh, from, along);
      if (s) {
        setPick(0);
        setEnds((e) => (h.id ? [e[0], s] : [s, e[1]]));
      }
    },
  });
  const choose = (v: Id) => {
    setId(v);
    setPick(0);
    setEnds(lay(v, v === 'room' ? ROOM : fromWord(WORD[v])));
  };
  const nudge = (which: 0 | 1) => {
    const a = Math.random() * 2 * Math.PI;
    const s = spot(mesh, ends[which].point.map((v, i) => v + 0.35 * size * [Math.cos(a), Math.sin(a * 1.7), Math.sin(a)][i]));
    setPick(0);
    setEnds((e) => (which ? [e[0], s] : [s, e[1]]));
  };
  const home = id === 'room' && Math.hypot(...ends[0].point.map((v, i) => v - START.room[0][i])) + Math.hypot(...ends[1].point.map((v, i) => v - START.room[1][i])) < 1e-6;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Over the solid: drag the spider or the fly" tone={INK.partner}>
          <Scene3 label="A solid with a spider, a fly, and the shortest walk between them" height={(w) => Math.min(400, Math.max(270, w * 0.9))} reach={size * 1.02} shape={shape} grab={grab} />
        </Panel>
        <Panel title="The same faces, laid flat one after another" tone={INK.answer}>
          <Stage
            label="A row of faces laid flat with one straight line through them"
            height={(w) => Math.min(400, Math.max(270, w * 0.9))}
            draw={(ctx, w, h) => {
              if (!w0) return;
              const [s, e] = w0.line;
              // Turned so that the walk runs across the picture.
              const a = -Math.atan2(e[1] - s[1], e[0] - s[0]);
              const r = (p: readonly number[]): [number, number] => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
              const flat = w0.flat.map((f) => f.map(r));
              const all = flat.flat();
              const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
              const k = Math.min((w - 30) / (x1 - x0), (h - 30) / (y1 - y0));
              const f: Frame2 = { k, X: (x) => w / 2 + k * (x - (x0 + x1) / 2), Y: (y) => h / 2 - k * (y - (y0 + y1) / 2), at: () => [0, 0] };
              flat.forEach((p) => polygon(ctx, f, p, INK.shapeSoft, INK.shape, 1.4));
              const [p, q] = [r(s), r(e)];
              line(ctx, f.X(p[0]), f.Y(p[1]), f.X(q[0]), f.Y(q[1]), INK.answer, 2.6);
              disc(ctx, f.X(p[0]), f.Y(p[1]), 6, INK.partner);
              disc(ctx, f.X(q[0]), f.Y(q[1]), 6, INK.cut);
              tag(ctx, w, fmt(w0.length, id === 'room' ? 1 : 2), (f.X(p[0]) + f.X(q[0])) / 2, f.Y((p[1] + q[1]) / 2) - 15, INK.answer);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Solid" value={id} onValueChange={choose} options={[{ value: 'room', label: 'Dudeney’s room' }, { value: 'cube', label: 'cube' }, { value: 'octahedron', label: 'octahedron' }, { value: 'dodecahedron', label: 'dodecahedron' }, { value: 'icosahedron', label: 'icosahedron' }]} />
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span className="mr-1">Straight walks found</span>
          {walks.map((k, i) => <ActionButton key={i} primary={i === shown} onClick={() => setPick(i)}>{fmt(k.length, id === 'room' ? 1 : 2)}</ActionButton>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => nudge(0)}>Move the spider</ActionButton>
          <ActionButton onClick={() => nudge(1)}>Move the fly</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.partner} dot>spider</Key>
          <Key colour={INK.cut} dot>fly</Key>
          <Key colour={INK.answer}>walk</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={w0 ? fmt(w0.length, id === 'room' ? 1 : 2) : '—'} label={id === 'room' ? 'feet for this walk' : 'length of this walk'} />
          <DemoStat value={w0?.faces.length ?? '—'} label="faces it crosses" />
        </div>
        <Callout>
          {home
            ? shown === 0
              ? 'Henry Dudeney’s puzzle of 1903. The room is 30 feet long, 12 wide and 12 high. Going straight down, along the floor and up again takes 42 feet. The shortest walk takes exactly 40, and it touches five of the six sides of the room.'
              : `This walk of ${fmt(w0!.length, 1)} feet is straight on its own piece of paper too. But another row of walls does better.`
            : shown === 0
              ? `The shortest walk crosses ${plural(w0?.faces.length ?? 0, 'face')}. Lay those faces flat in a row and it is one straight line.${walks.length > 1 ? ` The next best row of faces costs ${fmt(walks[1].length - walks[0].length, 2)} more.` : ''}`
              : 'Straight on paper, and so shorter than any walk near it. But it is not the shortest of all.'}
        </Callout>
        <DemoNote>Every row of faces that a straight line can cross is tried. A shortest walk over a solid without dents never passes through a corner, unless it starts or ends there.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
