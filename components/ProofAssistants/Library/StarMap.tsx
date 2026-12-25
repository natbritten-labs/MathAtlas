'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type Library, longestChain, reach, total } from '@/lib/proof-assistants/mathlib';
import { Board, Box, Key, TextField, percent, plural, useLoop, useWidth } from '../shared/Kit';
import { MathlibSource, WithLibrary, spoken } from '../shared/MathlibData';
import { INK } from '../shared/palette';

const FAMOUS = [
  { value: 'NumberTheory.Real.Irrational', label: '√2 is irrational' },
  { value: 'Data.Nat.Prime.Infinite', label: 'Infinitely many primes' },
  { value: 'Order.Basic', label: 'Order' },
  { value: 'Topology.Basic', label: 'Topology' },
  { value: 'Probability.CentralLimitTheorem', label: 'Central limit theorem' },
  { value: 'NumberTheory.FLT.Three', label: 'Fermat for cubes' },
];
/** Areas in an order that puts related ones side by side. Any others follow. */
const ROUND = ['Logic', 'Order', 'Data', 'Combinatorics', 'SetTheory', 'GroupTheory', 'Algebra', 'RingTheory', 'FieldTheory', 'NumberTheory', 'LinearAlgebra', 'RepresentationTheory', 'AlgebraicGeometry', 'CategoryTheory', 'AlgebraicTopology', 'Topology', 'Geometry', 'Analysis', 'MeasureTheory', 'Probability', 'Dynamics', 'ModelTheory', 'Computability', 'Tactic'];
const GAP = 0.012;
/** Where each file goes: its depth is its distance from the middle, and its area is a slice of the circle. */
function place(lib: Library) {
  const rank = (a: string) => (ROUND.includes(a) ? ROUND.indexOf(a) : ROUND.length);
  const areas = lib.areas.map((a, i) => ({ ...a, i })).sort((a, b) => rank(a.name) - rank(b.name) || b.files - a.files);
  // Half of the circle is shared evenly by weight, so that small areas are still visible.
  const weight = areas.map((a) => a.files ** 0.7);
  const sum = weight.reduce((a, b) => a + b, 0);
  const slices = new Map<number, { from: number; to: number; name: string }>();
  let at = -0.25;
  areas.forEach((a, j) => {
    const to = at + weight[j] / sum;
    slices.set(a.i, { from: at, to, name: a.name });
    at = to;
  });
  const most = Math.max(...lib.depth);
  // Spread the files of one area and depth evenly over the slice, in the order of their names.
  const count = new Map<number, number>();
  const seen = new Map<number, number>();
  const key = (i: number) => lib.area[i] * 1000 + lib.depth[i];
  lib.names.forEach((_, i) => count.set(key(i), (count.get(key(i)) ?? 0) + 1));
  const x = new Float32Array(lib.names.length);
  const y = new Float32Array(lib.names.length);
  lib.names.forEach((_, i) => {
    const s = slices.get(lib.area[i])!;
    const k = seen.get(key(i)) ?? 0;
    seen.set(key(i), k + 1);
    const wide = Math.max(0, s.to - s.from - GAP * 0.4);
    const shift = ((lib.depth[i] * 0.618) % 1) / count.get(key(i))!;
    const turn = 2 * Math.PI * (s.from + GAP * 0.2 + wide * Math.min(0.999, k / count.get(key(i))! + shift));
    const r = 0.05 + 0.95 * (lib.depth[i] / most);
    x[i] = r * Math.cos(turn);
    y[i] = r * Math.sin(turn);
  });
  return { x, y, most, slices: [...slices.values()] };
}

function Stars({ lib }: { lib: Library }) {
  const [frame, width] = useWidth<HTMLDivElement>(340);
  const canvas = useRef<HTMLCanvasElement>(null);
  const map = useMemo(() => place(lib), [lib]);
  const index = useMemo(() => new Map(lib.names.map((n, i) => [n, i])), [lib]);
  const [picked, setPicked] = useState(() => index.get(FAMOUS[0].value) ?? 0);
  const [view, setView] = useState<'below' | 'above'>('below');
  const [grown, setGrown] = useState(map.most);
  const [growing, setGrowing] = useState(false);
  const [query, setQuery] = useState('');
  const below = useMemo(() => reach(lib.imports, picked), [lib, picked]);
  const above = useMemo(() => reach(lib.usedBy, picked), [lib, picked]);
  const chain = useMemo(() => longestChain(lib, picked), [lib, picked]);
  const [nBelow, nAbove] = useMemo(() => [total(below), total(above)], [below, above]);
  const side = Math.min(width, 640);
  const lit = view === 'below' ? below : above;

  useLoop(frame, growing, (dt) => {
    const next = Math.min(map.most, grown + dt * 45);
    setGrown(next);
    if (next >= map.most) setGrowing(false);
  });
  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    c.width = side * ratio;
    c.height = side * ratio;
    g.scale(ratio, ratio);
    g.fillStyle = INK.background;
    g.fillRect(0, 0, side, side);
    const R = side / 2 - 22;
    const at = (i: number): [number, number] => [side / 2 + R * map.x[i], side / 2 + R * map.y[i]];
    g.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    for (const d of [60, 120, map.most]) {
      g.beginPath();
      g.arc(side / 2, side / 2, R * (0.05 + (0.95 * d) / map.most), 0, 2 * Math.PI);
      g.stroke();
    }
    const dots = (test: (i: number) => boolean, colour: string, r: number) => {
      g.fillStyle = colour;
      for (let i = 0; i < lib.names.length; i++) {
        if (lib.depth[i] > grown || !test(i)) continue;
        const [x, y] = at(i);
        g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    };
    const size = side > 480 ? 1 : 0.75;
    dots((i) => !lit[i], 'rgba(148, 163, 184, 0.42)', size);
    dots((i) => lit[i] === 1, view === 'below' ? INK.known : INK.goal, size * 1.25);
    if (view === 'below' && lib.depth[picked] <= grown) {
      g.strokeStyle = INK.picked;
      g.lineWidth = 1.2;
      g.beginPath();
      chain.forEach((i, k) => (k ? g.lineTo(...at(i)) : g.moveTo(...at(i))));
      g.stroke();
    }
    if (lib.depth[picked] <= grown) {
      const [x, y] = at(picked);
      g.fillStyle = INK.picked;
      g.beginPath();
      g.arc(x, y, 5, 0, 2 * Math.PI);
      g.fill();
    }
    g.font = '10px system-ui, sans-serif';
    g.fillStyle = INK.text;
    for (const s of map.slices) {
      if (s.to - s.from < (side > 480 ? 0.022 : 0.034)) continue;
      const turn = 2 * Math.PI * ((s.from + s.to) / 2);
      g.save();
      g.translate(side / 2 + (R + 11) * Math.cos(turn), side / 2 + (R + 11) * Math.sin(turn));
      // Lettering follows the rim, and is turned over in the lower half so that it is never upside down.
      g.rotate(turn + (Math.sin(turn) > 0 ? -Math.PI / 2 : Math.PI / 2));
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const room = 2 * Math.PI * R * (s.to - s.from);
      if (g.measureText(s.name).width < room) g.fillText(s.name, 0, 0);
      g.restore();
    }
  }, [lib, map, side, lit, picked, chain, grown, view]);

  const press = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const R = side / 2 - 22;
    const px = (((e.clientX - box.left) / box.width) * side - side / 2) / R;
    const py = (((e.clientY - box.top) / box.height) * side - side / 2) / R;
    let best = -1;
    let near = (18 / R) ** 2;
    for (let i = 0; i < lib.names.length; i++) {
      const d = (map.x[i] - px) ** 2 + (map.y[i] - py) ** 2;
      if (d < near && lib.depth[i] <= grown) {
        near = d;
        best = i;
      }
    }
    if (best >= 0) setPicked(best);
  };
  const q = query.trim().toLowerCase();
  const matches = q.length > 1 ? lib.names.flatMap((n, i) => (n.toLowerCase().includes(q) ? [i] : [])) : [];
  const files = lib.names.length;
  const name = lib.names[picked];
  return (
    <DemoFrame>
      <Board>
        <div ref={frame}>
          <canvas ref={canvas} onPointerDown={press} role="img" aria-label={`Mathlib as a disk of ${files} points. ${name} rests on ${nBelow} files, and ${nAbove} rest on it.`} className="mx-auto block cursor-crosshair" style={{ width: side, height: side }} />
        </div>
        <Key items={view === 'below' ? [[INK.picked, 'the chosen file, and one longest chain below it'], [INK.known, 'what it rests on'], ['rgba(148, 163, 184, 0.6)', 'the rest']] : [[INK.picked, 'the chosen file'], [INK.goal, 'what rests on it'], ['rgba(148, 163, 184, 0.6)', 'the rest']]} />
        <Box tone={INK.picked} title={spoken(name)}>
          <p className="text-xs" style={{ color: INK.dim }}>
            Depth {lib.depth[picked]} of {map.most}. It rests on <strong style={{ color: INK.known }}>{plural(nBelow, 'file')}</strong> ({percent(nBelow / files)} of the library), and <strong style={{ color: INK.goal }}>{plural(nAbove, 'file')}</strong> rest on it ({percent(nAbove / files)}).
          </p>
        </Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="File" options={FAMOUS} value={name} onValueChange={(v) => setPicked(index.get(v) ?? picked)} />
        <OptionGroup aria-label="What to light up" options={[{ value: 'below', label: 'What it rests on' }, { value: 'above', label: 'What rests on it' }]} value={view} onValueChange={setView} />
        <TextField label="Find a file by name" value={query} onChange={setQuery} maxLength={60} />
        {q.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {matches.slice(0, 8).map((i) => <ActionButton key={i} onClick={() => setPicked(i)}>{spoken(lib.names[i])}</ActionButton>)}
            <span className="self-center text-xs text-muted-foreground">{matches.length ? `${plural(matches.length, 'match', 'matches')}${matches.length > 8 ? ', 8 shown' : ''}` : 'No file has that in its name.'}</span>
          </div>
        )}
        <LabeledSlider label="Show files down to depth" value={Math.round(grown)} min={0} max={map.most} onValueChange={(v) => { setGrowing(false); setGrown(v); }} />
        <ActionButton onClick={() => { if (growing) setGrowing(false); else { setGrown((g) => (g >= map.most ? 0 : g)); setGrowing(true); } }}>{growing ? 'Pause' : 'Let it grow from the center'}</ActionButton>
        <DemoCallout>
          {nAbove > files / 2 ? 'More than half of the library would have to be checked again after a change to this file.'
            : nBelow === 0 ? 'This file imports nothing from Mathlib. It is one of the starting points.'
              : nAbove === 0 ? 'Nothing in Mathlib is built on this file yet. It is a leaf, and proofs outside the library may use it.'
                : 'Each step outward is a file that needs one more layer beneath it. Press any point to choose it.'}
        </DemoCallout>
        <MathlibSource lib={lib}>Distance from the center is the length of the longest chain of imports. A file may import another and use little of it, so these counts are an upper limit on what a proof really needs.</MathlibSource>
      </DemoControls>
    </DemoFrame>
  );
}
export const StarMap = () => <WithLibrary>{(lib) => <Stars lib={lib} />}</WithLibrary>;
