'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { counts, faceNormal, fromWord, meshFromPoints, meshFromWalls, type Mesh } from '@/lib/polytopes/solids';
import { dot, norm, scale, unit } from '@/lib/polytopes/vec';
import { Callout, clamp, fmt, INK, LabeledSlider, Pair, Panel, plural } from '../shared/kit';
import { Scene3, type Eye, type Hit } from '../shared/Scene3';
import { solid } from '../shared/solid';

interface Wall { normal: number[]; offset: number }
const walls = (word: string): Wall[] => {
  const m = fromWord(word);
  return m.faces.map((f) => {
    const normal = faceNormal(m.points, f);
    return { normal, offset: dot(normal, m.points[f[0]]) };
  });
};
const STARTS: Record<string, string> = { C: 'Cube', O: 'Octahedron', D: 'Dodecahedron', aC: 'Cuboctahedron' };
const MOST = 26;
/** Carve a solid by its walls while the partner is pulled by its corners. */
export function CarveDemo() {
  const [start, setStart] = useState('C');
  const [list, setList] = useState<Wall[]>(() => walls('C').map((w, i) => (i === 0 ? { ...w, offset: w.offset * 0.82 } : w)));
  const [pick, setPick] = useState(0);
  const twin = useRef<{ turn: number[][] | null }>({ turn: null });
  const m = useMemo(() => meshFromWalls(list)!, [list]);
  const p = useMemo<Mesh>(() => meshFromPoints(list.map((w) => scale(w.normal, 1 / w.offset))), [list]);
  const face = m.wall.indexOf(pick);
  const alive = face >= 0;
  const move = (i: number, offset: number) => setList(list.map((w, j) => (j === i ? { ...w, offset: clamp(offset, 0.55, 1.75) } : w)));
  const cut = (c: number) => {
    // A new wall across a corner, a little inside it.
    if (list.length >= MOST) return;
    const v = m.points[c];
    const normal = unit(v);
    const second = Math.max(...m.points.map((q, i) => (i === c ? -Infinity : dot(normal, q))));
    setList([...list, { normal, offset: norm(v) - 0.42 * (norm(v) - second) }]);
    setPick(list.length);
  };
  const sharpest = () => m.points.reduce((best, v, i) => (norm(v) > norm(m.points[best]) ? i : best), 0);
  const first = useMemo(() => {
    const s = solid(m, { colour: (k) => (m.wall[k] === pick ? INK.answer : INK.shape), corners: INK.law, cornerIds: true, ball: 0.045 });
    s.faces!.forEach((f, k) => (f.id = m.wall[k]));
    return s;
  }, [m, pick]);
  const second = useMemo(() => {
    const s = solid(p, { colour: INK.partner });
    s.balls = list.map((w, i) => ({ at: scale(w.normal, 1 / w.offset), colour: i === pick ? INK.answer : INK.law, r: i === pick ? 0.085 : 0.05, id: i }));
    return s;
  }, [p, list, pick]);
  const along = (eye: Eye, from: readonly number[], n: readonly number[], x: number, y: number) => {
    const [a, b] = [eye.project(from), eye.project(from.map((v, i) => v + n[i]))];
    const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
    return ((x - a[0]) * ux + (y - a[1]) * uy) / Math.max(900, ux * ux + uy * uy);
  };
  const grabFace = (h: Hit, eye: Eye) => {
    if (h.kind !== 'face') return null;
    setPick(h.id);
    const w = list[h.id];
    const from = h.at;
    return { move: (x: number, y: number) => move(h.id, w.offset + along(eye, from, w.normal, x, y)) };
  };
  const grabCorner = (h: Hit, eye: Eye) => {
    if (h.kind !== 'ball') return null;
    setPick(h.id);
    const w = list[h.id];
    return { move: (x: number, y: number) => move(h.id, 1 / Math.max(0.3, 1 / w.offset + along(eye, scale(w.normal, 1 / w.offset), w.normal, x, y))) };
  };
  const [a, b] = [counts(m), counts(p)];
  const w = list[pick];
  const sides = alive ? m.faces[face].length : 0;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Made of walls: push or pull a face, tap a corner to cut it" tone={INK.shape}>
          <Scene3 label="A solid given by its walls" height={(v) => Math.min(410, Math.max(280, v * 0.95))} reach={2.05} shape={first} grab={grabFace} twin={twin.current} onTap={(h) => h.kind === 'ball' && cut(h.id)} />
        </Panel>
        <Panel title="Made of corners: each one answers to a wall" tone={INK.partner}>
          <Scene3 label="Its partner, given by its corners" height={(v) => Math.min(410, Math.max(280, v * 0.95))} reach={1.75} shape={second} grab={grabCorner} twin={twin.current} />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Start with" value={start} onValueChange={(v) => { setStart(v); setList(walls(v)); setPick(0); }} options={Object.entries(STARTS).map(([value, label]) => ({ value, label }))} />
        <LabeledSlider label="Wall" value={pick + 1} min={1} max={list.length} displayValue={`${pick + 1} of ${list.length}`} onValueChange={(v) => setPick(v - 1)} />
        <LabeledSlider label="Distance of this wall from the middle" value={w.offset} min={0.55} max={1.75} step={0.01} displayValue={fmt(w.offset)} onValueChange={(v) => move(pick, v)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={list.length >= MOST} onClick={() => cut(sharpest())}>Cut off the farthest corner</ActionButton>
          <ActionButton onClick={() => { setList(walls(start)); setPick(0); }}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${a.V}, ${a.E}, ${a.F}`} label="corners, edges, faces of the first" />
          <DemoStat value={`${b.V}, ${b.E}, ${b.F}`} label="corners, edges, faces of the partner" />
        </div>
        <Callout>
          {alive
            ? `The yellow wall is ${fmt(w.offset)} from the middle, so the yellow corner is 1/${fmt(w.offset)} = ${fmt(1 / w.offset)} from it, in the same direction. The wall has ${plural(sides, 'side')}, and ${plural(sides, 'face')} meet at the corner.`
            : 'The yellow wall is so far out that it no longer touches the solid. Its corner has sunk inside the partner and holds nothing up. Both have forgotten it at the same moment.'}
          {a.V === b.F && a.F === b.V ? ' The counts are each other’s, read backwards.' : ''}
        </Callout>
        <DemoNote>The two pictures turn together.{list.length >= MOST ? ' That is as many walls as this demo takes.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
