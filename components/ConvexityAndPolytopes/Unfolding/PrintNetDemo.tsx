'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { countHangings, edgesOf, fromWord, prism, pyramid, type Mesh } from '@/lib/polytopes/solids';
import { net, randomHanging, rehang, starHanging, stringHanging, type Hanging } from '@/lib/polytopes/unfold';
import { dist } from '@/lib/polytopes/vec';
import { Callout, INK, LabeledSlider, plural, sideColour, useGlide } from '../shared/kit';
import { Scene3, type Eye } from '../shared/Scene3';
import { facing, flatOverlaps, opened, sized } from '../shared/solid';

const SOLIDS: { value: string; label: string; make: () => Mesh }[] = [
  { value: 'cube', label: 'cube', make: () => fromWord('C') },
  { value: 'pyramid', label: 'pyramid', make: () => pyramid(4, 1.4) },
  { value: 'prism', label: 'six-sided prism', make: () => prism(6) },
  { value: 'octahedron', label: 'octahedron', make: () => fromWord('O') },
  { value: 'icosahedron', label: 'icosahedron', make: () => fromWord('I') },
  { value: 'dodecahedron', label: 'dodecahedron', make: () => fromWord('D') },
  { value: 'football', label: 'football', make: () => fromWord('tI') },
  { value: 'snub', label: 'snub cube', make: () => fromWord('sC') },
  { value: 'rhombic', label: '30 rhombi', make: () => fromWord('daD') },
];
type Way = 'star' | 'string' | 'random';
/** Any solid, cut along edges and laid flat, with the pattern to print. */
export function PrintNetDemo() {
  const [id, setId] = useState('dodecahedron');
  const mesh = useMemo(() => sized(SOLIDS.find((s) => s.value === id)!.make(), 1), [id]);
  const [hanging, setHanging] = useState<{ id: string; parent: Hanging; way: Way | 'own' }>(() => ({ id: 'dodecahedron', parent: starHanging(sized(fromWord('D')), 0), way: 'star' }));
  const parent = hanging.id === id ? hanging.parent : starHanging(mesh, 0);
  const open = useGlide(0.45, 2);
  const eye = useRef<Eye | null>(null);
  const clash = useMemo(() => flatOverlaps(mesh, parent), [mesh, parent]);
  const ways = useMemo(() => countHangings(mesh), [mesh]);
  const cuts = edgesOf(mesh.faces).length - mesh.faces.length + 1;
  const view = useMemo(() => opened(mesh, parent, open.now, (k) => (open.now > 0.98 && clash.has(k) ? INK.wrong : sideColour(mesh.faces[k].length))), [mesh, parent, open.now, clash]);
  const lay = (way: Way) => {
    const root = eye.current && open.now < 0.5 ? facing(mesh, eye.current.front) : parent.indexOf(-1);
    setHanging({ id, way, parent: way === 'star' ? starHanging(mesh, root) : way === 'string' ? stringHanging(mesh, root) : randomHanging(mesh, root, Math.random) });
  };
  const print = () => {
    const flat = net(mesh, parent);
    const all = flat.flat();
    const [x0, y0] = [0, 1].map((i) => Math.min(...all.map((p) => p[i])));
    const [x1, y1] = [0, 1].map((i) => Math.max(...all.map((p) => p[i])));
    const long = Math.max(x1 - x0, y1 - y0);
    const k = 180 / long;
    // Folds are dashed and cuts are full lines: a side is a fold if two faces of the net share it.
    const lines = new Map<string, { a: readonly number[]; b: readonly number[]; n: number }>();
    for (const f of flat) f.forEach((a, i) => {
      const b = f[(i + 1) % f.length];
      const key = `${Math.round((a[0] + b[0]) * 1e4)},${Math.round((a[1] + b[1]) * 1e4)}`;
      const old = lines.get(key);
      if (old) old.n++;
      else lines.set(key, { a, b, n: 1 });
    });
    const at = (p: readonly number[]) => [((p[0] - x0) * k + 5).toFixed(2), ((y1 - p[1]) * k + 5).toFixed(2)];
    const body = [...lines.values()].map(({ a, b, n }) => `<line x1="${at(a)[0]}" y1="${at(a)[1]}" x2="${at(b)[0]}" y2="${at(b)[1]}"${n > 1 ? ' stroke-dasharray="2 1.4"' : ''}/>`).join('');
    const [w, h] = [((x1 - x0) * k + 10).toFixed(1), ((y1 - y0) * k + 10).toFixed(1)];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><g stroke="black" stroke-width="0.35" fill="none" stroke-linecap="round">${body}</g></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `net-${id}.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const l = edgesOf(mesh.faces).map(([a, b]) => dist(mesh.points[a], mesh.points[b]));
  return (
    <DemoFrame>
      <Scene3 label={`The ${SOLIDS.find((s) => s.value === id)!.label}, ${Math.round(open.now * 100)}% unfolded`} height={(w) => Math.min(520, Math.max(340, w * 0.66))} reach={view.reach} shape={view.shape} eyeRef={eye} onTap={(hit) => { if (hit.kind === 'face') setHanging({ id, parent: rehang(mesh, parent, hit.id), way: 'own' }); }} />
      <DemoControls>
        <OptionGroup aria-label="Solid" value={id} onValueChange={(v) => { setId(v); setHanging({ id: v, way: 'star', parent: starHanging(sized(SOLIDS.find((s) => s.value === v)!.make(), 1), 0) }); }} options={SOLIDS} />
        <LabeledSlider label="Unfolded" value={open.now} min={0} max={1} step={0.01} displayValue={`${Math.round(open.now * 100)}%`} onValueChange={open.set} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => open.go(open.now > 0.5 ? 0 : 1)}>{open.now > 0.5 ? 'Fold it up' : 'Lay it flat'}</ActionButton>
          <ActionButton onClick={() => lay('star')}>Like a flower</ActionButton>
          <ActionButton onClick={() => lay('string')}>Like a peel</ActionButton>
          <ActionButton onClick={() => lay('random')}>By chance</ActionButton>
          <ActionButton onClick={print} disabled={clash.size > 0}>Save the pattern to print</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={mesh.faces.length} label="faces" />
          <DemoStat value={cuts} label="edges cut" />
          <DemoStat value={ways < 1e7 ? Math.round(ways).toLocaleString('en-US') : `about 10^{${Math.floor(Math.log10(ways))}}`} label="ways to cut it open" />
        </div>
        <Callout>
          {clash.size
            ? `This cut fails: laid flat, ${plural(clash.size, 'face')} lie over one another. Tap a face to hang it from another neighbour.`
            : open.now > 0.98
              ? `Flat, in one piece, with nothing overlapping. It took ${plural(cuts, 'cut')}: one fewer than the ${mesh.points.length} corners, because the cuts have to reach every corner and never make a ring.`
              : `Each hinge opens at the same rate. Tap any face to hang it, with all that follows it, from another of its neighbours.`}
        </Callout>
        <DemoNote>In the saved pattern, cut along full lines and fold along dashed ones.{Math.max(...l) - Math.min(...l) < 1e-6 ? ' All edges are equally long.' : ''} Ways to cut are counted as different even if a turn of the solid would carry one to the other.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
