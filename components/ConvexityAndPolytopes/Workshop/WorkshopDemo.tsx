'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { cornerTypes, counts, dual, edgesOf, expand, faceNormal, fromWord, isConvex, kis, nameOf, settle, snub, truncate, type Mesh } from '@/lib/polytopes/solids';
import { starHanging } from '@/lib/polytopes/unfold';
import { add, dist, mean, mix, norm, scale } from '@/lib/polytopes/vec';
import { Callout, clamp, fmt, INK, Key, LabeledSlider, Legend, plural, sideColour, sideName, useGlide } from '../shared/kit';
import { Scene3, type Eye, type Hit } from '../shared/Scene3';
import { facing, flatOverlaps, opened, solid } from '../shared/solid';

type Tool = 'cut' | 'raise';
interface Piece { mesh: Mesh; raw: Mesh; word: string }
const SEEDS = [['T', 'tetrahedron'], ['C', 'cube'], ['O', 'octahedron'], ['D', 'dodecahedron'], ['I', 'icosahedron']] as const;
const RECIPES = [['tI', 'football'], ['eC', 'little rhombi'], ['daC', 'garnet'], ['sC', 'twisted'], ['kD', 'pimpled'], ['taD', 'the largest'], ['dsD', 'sixty leaves']] as const;
const MOST_EDGES = 460;
const spread = (m: Mesh) => m.points.reduce((s, p) => s + norm(p), 0) / m.points.length;
const start = (word: string): Piece => ({ mesh: fromWord(word), raw: fromWord(word), word });
/** A bench for solids: cut, raise, swap, pull apart, twist, and lay flat. */
export function WorkshopDemo() {
  const [pieces, setPieces] = useState<Piece[]>(() => [start('C')]);
  const [tool, setTool] = useState<Tool>('cut');
  const [cut, setCut] = useState(0.2);
  const [rise, setRise] = useState(0);
  const soft = useGlide(1, 0.8);
  const open = useGlide(0, 1.8);
  const [root, setRoot] = useState(0);
  const eye = useRef<Eye | null>(null);
  const { mesh, raw, word } = pieces[pieces.length - 1];
  const base = useMemo<Mesh>(() => {
    if (soft.now >= 1) return mesh;
    const k = spread(mesh) / spread(raw);
    return { faces: mesh.faces, points: mesh.points.map((p, i) => mix(scale(raw.points[i], k), p, soft.now)) };
  }, [mesh, raw, soft.now]);
  const amount = tool === 'cut' ? cut : rise;
  const now = useMemo(() => (amount === 0 ? base : tool === 'cut' ? truncate(base, cut) : kis(base, rise)), [base, tool, cut, rise, amount]);
  const edges = useMemo(() => edgesOf(mesh.faces), [mesh]);
  const [E, { V, F }] = [edges.length, counts(mesh)];
  const after = amount === 0 ? { V, E, F } : counts(now);
  const kept = useMemo(() => {
    if (amount === 0) return nameOf(mesh);
    return nameOf(tool === 'cut' ? truncate(mesh, cut) : kis(mesh, rise));
  }, [mesh, tool, cut, rise, amount]);
  const kinds = useMemo(() => new Set(cornerTypes(now)).size, [now]);
  const hanging = useMemo(() => starHanging(now, Math.min(root, now.faces.length - 1)), [now, root]);
  const flat = open.now > 0;
  const clash = useMemo(() => (flat ? flatOverlaps(now, hanging) : new Set<number>()), [flat, now, hanging]);
  const view = useMemo(() => {
    if (flat) return opened(now, hanging, open.now, (k) => (open.now > 0.98 && clash.has(k) ? INK.wrong : sideColour(now.faces[k].length)));
    const s = solid(now, {});
    // Handles to pull: where the cuts meet the edges, or the tips of the pyramids.
    if (tool === 'cut') s.balls = edges.flatMap(([a, b], i) => [[a, b, 2 * i], [b, a, 2 * i + 1]].map(([p, q, id]) => ({ at: mix(base.points[p], base.points[q], cut), colour: INK.law, r: E > 100 ? 0.022 : 0.04, id })));
    else s.balls = base.faces.map((f, id) => ({ at: add(mean(f.map((i) => base.points[i])), scale(faceNormal(base.points, f), rise)), colour: INK.law, r: F > 60 ? 0.025 : 0.045, id }));
    return { shape: s, reach: Math.max(1.28, 1.04 * Math.max(...now.points.map(norm))) };
  }, [flat, now, hanging, open.now, clash, tool, edges, base, cut, rise, E, F]);
  const shut = () => open.set(0);
  const keep = (next: Mesh, made: string, from?: Mesh) => {
    const done = settle(next);
    setPieces([...pieces, { mesh: done, raw: from ?? next, word: made }]);
    setCut(0);
    setRise(0);
    shut();
    soft.set(0);
    soft.go(1);
  };
  const grab = (hit: Hit, e: Eye) => {
    if (hit.kind !== 'ball') return null;
    if (tool === 'cut') {
      const pair = edges[hit.id >> 1];
      const [p, q] = hit.id & 1 ? [pair[1], pair[0]] : pair;
      return { move: (x: number, y: number) => {
        const [a, b] = [e.project(base.points[p]), e.project(base.points[q])];
        const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
        setCut(clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1), 0, 0.5));
      } };
    }
    const f = base.faces[hit.id];
    const m = mean(f.map((i) => base.points[i]));
    const n = faceNormal(base.points, f);
    return { move: (x: number, y: number) => {
      const [a, b] = [e.project(m), e.project(add(m, n))];
      const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
      setRise(clamp(((x - a[0]) * ux + (y - a[1]) * uy) / Math.max(400, ux * ux + uy * uy), 0, 0.8));
    } };
  };
  const reset = (w: string) => {
    shut();
    setCut(0);
    setRise(0);
    soft.set(1);
    setPieces([start(w)]);
  };
  const room = (times: number) => E * times <= MOST_EDGES;
  const letter = tool === 'cut' ? (cut > 0.4999 ? 'a' : 't') : 'k';
  const name = kept?.name ?? null;
  const even = useMemo(() => {
    const l = edges.map(([a, b]) => dist(mesh.points[a], mesh.points[b]));
    return Math.max(...l) - Math.min(...l) < 1e-4;
  }, [edges, mesh]);
  return (
    <DemoFrame>
      <Scene3 label={name ?? `A solid with ${after.F} faces`} height={(w) => Math.min(520, Math.max(340, w * 0.66))} reach={view.reach} shape={view.shape} grab={flat ? undefined : grab} eyeRef={eye} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {SEEDS.map(([w, n]) => <ActionButton key={w} onClick={() => reset(w)}>{n}</ActionButton>)}
        </div>
        <OptionGroup aria-label="Tool" value={tool} onValueChange={(t) => { setTool(t); setCut(0); setRise(0); shut(); }} options={[{ value: 'cut', label: 'Cut corners' }, { value: 'raise', label: 'Raise pyramids' }]} />
        {tool === 'cut' ? (
          <LabeledSlider label="Cut away from each end of an edge" value={cut} min={0} max={0.5} step={0.01} displayValue={cut > 0.4999 ? 'half: the edges are gone' : `${Math.round(cut * 100)}%`} onValueChange={(v) => { shut(); setCut(v); }} />
        ) : (
          <LabeledSlider label="Height of the pyramids" value={rise} min={0} max={0.8} step={0.01} displayValue={fmt(rise)} onValueChange={(v) => { shut(); setRise(v); }} />
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={amount === 0 || !room(3)} onClick={() => keep(now, letter + word)}>Keep this and even it out</ActionButton>
          <ActionButton onClick={() => keep(dual(mesh), `d${word}`, { faces: aroundOf(mesh), points: mesh.faces.map((f) => mean(f.map((i) => mesh.points[i]))) })}>Swap faces and corners</ActionButton>
          <ActionButton disabled={!room(4)} onClick={() => keep(expand(mesh), `e${word}`)}>Pull faces apart</ActionButton>
          <ActionButton disabled={!room(5)} onClick={() => keep(snub(mesh), `s${word}`)}>Pull apart and twist</ActionButton>
          <ActionButton disabled={pieces.length < 2 && amount === 0} onClick={() => { shut(); if (amount) { setCut(0); setRise(0); } else setPieces(pieces.slice(0, -1)); }}>Undo</ActionButton>
        </div>
        <LabeledSlider label="Unfold it" value={open.now} min={0} max={1} step={0.01} displayValue={`${Math.round(open.now * 100)}%`} onValueChange={(v) => { if (!flat && eye.current) setRoot(facing(now, eye.current.front)); open.set(v); }} />
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span className="mr-1">Ready made</span>
          {RECIPES.map(([w, n]) => <ActionButton key={w} onClick={() => reset(w)}>{n}</ActionButton>)}
        </div>
        <Legend>{[...new Set(now.faces.map((f) => f.length))].sort((a, b) => a - b).map((n) => <Key key={n} colour={sideColour(n)}>{sideName(n)}</Key>)}</Legend>
        <div className="grid grid-cols-4 gap-2">
          <DemoStat value={after.V} label="corners, V" />
          <DemoStat value={after.E} label="edges, E" />
          <DemoStat value={after.F} label="faces, F" />
          <DemoStat value={after.V - after.E + after.F} label="V − E + F" />
        </div>
        <Callout>
          {flat && open.now > 0.98
            ? clash.size ? `Laid flat, but ${plural(clash.size, 'face')} lie over one another, in orange. This way of cutting it cannot be made from one sheet of paper.` : `A net of ${plural(after.F, 'face')}. No two of them overlap, so you could cut it from one sheet and fold it up.`
            : amount > 0
              ? name ? `Keep it, and you have the ${name}. ${tool === 'cut' && cut < 0.4999 ? 'The machine will even out the cuts for you.' : ''}` : `Keep it, and see what it becomes. It has ${plural(kinds, 'kind')} of corner.`
              : name
                ? `This is the ${name}. ${{ platonic: 'All its faces are alike and so are all its corners.', archimedean: 'Its faces are regular, and every corner looks like every other: one of the thirteen Archimedean solids.', catalan: 'All its faces are alike, but its corners are not: one of the thirteen Catalan solids, the partners of the Archimedean ones.', prism: 'All its corners are alike.', other: '' }[kept!.family]}`
                : `No famous name, but a perfectly good solid, with ${plural(kinds, 'kind')} of corner.${isConvex(mesh, 1e-3) ? even ? ' Its edges are even all equal.' : '' : ' It has not come to rest without dents.'}`}
        </Callout>
        <DemoNote>In Conway’s notation this is {amount > 0 ? `${letter}${word}` : word}, read from the right. Drag a white handle to cut or to raise. Evening out moves the corners until every edge touches one round ball. {!room(3) ? 'It has so many edges by now that the tools that add more are switched off.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
const aroundOf = (m: Mesh) => dual(m).faces;
