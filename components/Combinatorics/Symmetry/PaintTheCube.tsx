'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';
import { CUBE_CORNERS, CUBE_EDGES, CUBE_FACES, apply, cubeGroup, cubeTurns, cycleIndex, cycleType, inventory, orbit, patternTotal, patternsWith, typeText } from '@/lib/combinatorics/polya';
import { DemoCallout, INK, Stage, Words, count, pressable, several, tint, useStill } from '../shared/kit';

type Part = 'faces' | 'corners' | 'edges';
const PLACES = { faces: CUBE_FACES, corners: CUBE_CORNERS, edges: CUBE_EDGES };
const ONE = { faces: 'face', corners: 'corner', edges: 'edge' };
const NAMES = ['orange', 'blue', 'yellow'];
const LETTERS = ['o', 'b', 'y'];
const MOST = 24;
const SIDES = ['right', 'left', 'back', 'front', 'top', 'bottom'];

/** The cube flattened as if seen from just above: the top is the small square, the bottom is the rim. */
function Flat({ part, colours, x, y, r, onPaint, brush }: { part: Part; colours: readonly number[]; x: number; y: number; r: number; onPaint?: (i: number) => void; brush?: number }) {
  const spot = (p: readonly number[]): [number, number] => {
    const k = p[2] > 0 ? 0.36 : p[2] < 0 ? 0.86 : 0.61;
    return [x + p[0] * k * r, y - p[1] * k * r];
  };
  const [inner, outer] = [0.36 * r, 0.86 * r];
  const quad = (i: number): [number, number][] => {
    const [px, py] = CUBE_FACES[i];
    if (i === 4) return [[x - inner, y - inner], [x + inner, y - inner], [x + inner, y + inner], [x - inner, y + inner]];
    const across = [-py, px];
    return ([[inner, 1], [outer, 1], [outer, -1], [inner, -1]] as const).map(([k, s]) => [x + (px + across[0] * s) * k, y - (py + across[1] * s) * k]);
  };
  const props = (i: number, name: string) => (onPaint ? pressable(`${name} is ${NAMES[colours[i]]}. Paint it ${NAMES[brush ?? 0]}.`, () => onPaint(i)) : {});
  const big = r > 60;
  const letter = (i: number, px: number, py: number) => big && <text x={px} y={py} fontSize={12} fontWeight={700} fill="#0a0a1a" textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: 'none' }}>{LETTERS[colours[i]]}</text>;
  if (part === 'faces')
    return (
      <g>
        <g {...props(5, 'The bottom, shown as the rim,')}>
          <rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={r * 0.06} fill={tint(colours[5])} />
          {letter(5, x, y - r * 0.93)}
        </g>
        {[0, 1, 2, 3, 4].map((i) => {
          const q = quad(i);
          const c = [q.reduce((s, p) => s + p[0], 0) / 4, q.reduce((s, p) => s + p[1], 0) / 4];
          return (
            <g key={i} {...props(i, `The ${SIDES[i]} side`)}>
              <polygon points={q.map((p) => p.join()).join(' ')} fill={tint(colours[i])} stroke={INK.background} strokeWidth={big ? 3 : 1.2} />
              {letter(i, c[0], c[1])}
            </g>
          );
        })}
      </g>
    );
  const places = PLACES[part];
  return (
    <g>
      <rect x={x - outer} y={y - outer} width={2 * outer} height={2 * outer} fill="none" stroke={INK.muted} strokeWidth={big ? 2 : 1} />
      <rect x={x - inner} y={y - inner} width={2 * inner} height={2 * inner} fill="none" stroke={INK.muted} strokeWidth={big ? 2 : 1} />
      {CUBE_CORNERS.filter((c) => c[2] > 0).map((c, i) => {
        const [a, b] = [spot(c), spot([c[0], c[1], -1])];
        return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK.muted} strokeWidth={big ? 2 : 1} />;
      })}
      {places.map((p, i) => {
        const [px, py] = spot(p);
        if (part === 'corners')
          return (
            <g key={i} {...props(i, `Corner ${i + 1}`)}>
              {big && <circle cx={px} cy={py} r={20} fill="transparent" />}
              <circle cx={px} cy={py} r={big ? 13 : r * 0.15} fill={tint(colours[i])} />
              {letter(i, px, py)}
            </g>
          );
        // An edge runs along the axis in which its middle point is 0.
        const axis = p.indexOf(0);
        const [a, b] = [-1, 1].map((s) => spot(p.map((v, k) => (k === axis ? s : v))));
        const [ma, mb] = [[a, b], [b, a]].map(([u, v]) => [u[0] + (v[0] - u[0]) * 0.12, u[1] + (v[1] - u[1]) * 0.12]);
        return (
          <g key={i} {...props(i, `Edge ${i + 1}`)}>
            {big && <line x1={ma[0]} y1={ma[1]} x2={mb[0]} y2={mb[1]} stroke="transparent" strokeWidth={24} />}
            <line x1={ma[0]} y1={ma[1]} x2={mb[0]} y2={mb[1]} stroke={tint(colours[i])} strokeWidth={big ? 10 : 3.5} strokeLinecap="round" />
            {big && <circle cx={(a[0] + b[0]) / 2} cy={(a[1] + b[1]) / 2} r={9} fill={tint(colours[i])} />}
            {letter(i, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)}
          </g>
        );
      })}
    </g>
  );
}

/** "o^{4}b^{2}" */
const term = (shares: readonly number[]) => shares.map((e, i) => (e ? `${LETTERS[i]}${e > 1 ? `^{${e}}` : ''}` : '')).join('');

/** A cube to paint in 3D, the turns that permute its parts, and Pólya's polynomial that lists every pattern. */
export function PaintTheCube() {
  const reduced = useStill();
  const [part, setPart] = useState<Part>('faces');
  const [k, setK] = useState(2);
  const [paint, setPaint] = useState<readonly number[]>([0, 0, 1, 0, 1, 0]);
  const [brush, setBrush] = useState(1);
  const [turnType, setTurnType] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const camera = useRef<THREE.Camera | null>(null);
  const solid = useRef<THREE.Object3D | null>(null);
  const turning = useRef<{ axis: THREE.Vector3; angle: number; begin: number; perm: readonly number[] } | null>(null);
  const press = useRef<[number, number] | null>(null);
  const group = useMemo(() => cubeGroup(part), [part]);
  const matrices = useMemo(cubeTurns, []);
  const index = useMemo(() => cycleIndex(group), [group]);
  const stock = useMemo(() => inventory(group, k), [group, k]);
  const terms = useMemo(() => [...stock].map(([key, v]) => ({ shares: key.split(',').map(Number), v })).filter(({ shares }) => k === 2 || shares.every((e, i) => i === 0 || e <= shares[i - 1])).sort((a, b) => b.shares[0] - a.shares[0] || b.shares[1] - a.shares[1]), [stock, k]);
  const shares = Array.from({ length: k }, (_, c) => paint.filter((v) => v === c).length);
  const listed = k === 2 ? shares : [...shares].sort((a, b) => b - a);
  const first = useMemo(() => patternsWith(group, listed, MOST), [group, listed.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const amount = stock.get(shares.join()) ?? BigInt(0);
  const mine = useMemo(() => new Set(orbit(group, paint).map(String)), [group, paint]);
  // The pattern on the cube is always among those shown, unless it uses the colours in another order.
  const shown = shares.join() === listed.join() && !first.some((c) => mine.has(c.join())) ? [paint, ...first.slice(0, MOST - 1)] : first;
  const total = patternTotal(group, k);
  const chosen = index.find((t) => t.type.join() === turnType);

  const colour = (i: number) => setPaint((p) => p.map((c, j) => (j === i ? brush : c)));
  const load = (next: Part, colours = k) => {
    setPart(next);
    setK(colours);
    setTurnType(null);
    turning.current = null;
    setBrush(Math.min(brush, colours - 1));
    setPaint((p) => PLACES[next].map((_, i) => (next === part ? Math.min(p[i], colours - 1) : [0, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1][i])));
  };
  const turn = (type: readonly number[]) => {
    setTurnType(type.join());
    const i = group.findIndex((p) => cycleType(p).join() === type.join());
    const m = matrices[i];
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(m[0][0], m[0][1], m[0][2], 0, m[1][0], m[1][1], m[1][2], 0, m[2][0], m[2][1], m[2][2], 0, 0, 0, 0, 1));
    const angle = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
    const s = Math.sqrt(1 - q.w * q.w);
    if (angle < 0.01 || reduced || !solid.current) {
      setPaint((p) => apply(group[i], p));
      return;
    }
    const axis = new THREE.Vector3(q.x / s, q.y / s, q.z / s).multiplyScalar(q.w < 0 ? -1 : 1);
    turning.current = { axis, angle, begin: performance.now(), perm: group[i] };
    setVersion((v) => v + 1);
  };

  const build = () => {
    const root = new THREE.Group();
    const cube = new THREE.Group();
    cube.name = 'cube';
    const mark = (mesh: THREE.Mesh, i: number) => {
      mesh.userData.place = i;
      cube.add(mesh);
    };
    const paintOf = (i: number) => new THREE.MeshStandardMaterial({ color: tint(paint[i]), roughness: 0.55 });
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.96, 1.96), new THREE.MeshStandardMaterial({ color: part === 'faces' ? '#14142a' : '#26264a', roughness: 0.8 }));
    core.onBeforeRender = (_r, _s, c) => (camera.current = c);
    cube.add(core);
    PLACES[part].forEach((p, i) => {
      if (part === 'faces') {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.78, 0.06), paintOf(i));
        plate.position.set(p[0], p[1], p[2]);
        plate.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(p[0], p[1], p[2]));
        mark(plate, i);
      } else if (part === 'corners') {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 18), paintOf(i));
        ball.position.set(p[0], p[1], p[2]);
        mark(ball, i);
      } else {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.7, 16), paintOf(i));
        rod.position.set(p[0], p[1], p[2]);
        rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...([0, 1, 2].map((a) => (p[a] === 0 ? 1 : 0)) as [number, number, number])));
        mark(rod, i);
      }
    });
    cube.scale.setScalar(1.18);
    root.add(cube);
    const t = turning.current;
    if (t) {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 5, 10), new THREE.MeshStandardMaterial({ color: INK.point, emissive: INK.point, emissiveIntensity: 0.4 }));
      axle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t.axis);
      root.add(axle);
    }
    return root;
  };
  const onFrame = (root: THREE.Object3D) => {
    const cube = root.getObjectByName('cube') ?? null;
    solid.current = cube;
    const t = turning.current;
    if (!cube || !t) return;
    const u = Math.min(1, (performance.now() - t.begin) / 1100);
    cube.quaternion.setFromAxisAngle(t.axis, t.angle * u * u * (3 - 2 * u));
    if (u === 1) {
      turning.current = null;
      setPaint((p) => apply(t.perm, p));
      setVersion((v) => v + 1);
    }
  };
  const pick = (e: React.PointerEvent) => {
    const from = press.current;
    press.current = null;
    const canvas = e.target as HTMLElement;
    if (!from || canvas.tagName !== 'CANVAS' || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 7 || !camera.current || !solid.current || turning.current) return;
    const r = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera.current);
    const hit = ray.intersectObjects(solid.current.children, false).find((h) => h.object.userData.place !== undefined || h.object.type === 'Mesh');
    const i = hit?.object.userData.place;
    if (typeof i === 'number') colour(i);
  };
  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <div onPointerDown={(e) => (press.current = [e.clientX, e.clientY])} onPointerUp={pick} onPointerCancel={() => (press.current = null)}>
          <SpaceScene build={build} onFrame={onFrame} contentKey={`${part}|${paint.join('')}|${version}`} height={370} distance={7.4} label={`A cube with painted ${part}. Tap a ${ONE[part]} to paint it.`} />
        </div>
        <Stage height={(w) => Math.min(w + 20, 370)} label={`The same cube flattened: its ${part} are ${paint.map((c) => NAMES[c]).join(', ')}.`}>
          {(w, h) => (
            <>
              <Words x={w / 2} y={14} size={11} colour={INK.dim}>{part === 'faces' ? 'flattened: top in the middle, bottom as the rim' : 'flattened: top in the middle, bottom outside'}</Words>
              <Flat part={part} colours={paint} x={w / 2} y={h / 2 + 10} r={Math.min(w - 24, h - 44) / 2} onPaint={colour} brush={brush} />
            </>
          )}
        </Stage>
      </div>
      <Stage height={(w) => 34 + Math.ceil(shown.length / Math.floor((w - 16) / 60)) * 60} label={`${amount} patterns with these amounts of paint`}>
        {(w) => {
          const columns = Math.floor((w - 16) / 60);
          return (
            <>
              <Words x={14} y={16} anchor="start" size={12} colour={INK.dim}>{`patterns with ${listed.map((e, i) => `${e} ${NAMES[i]}`).filter((_, i) => listed[i]).join(', ')}${amount > BigInt(MOST) ? `: ${MOST} of ${amount}` : `: ${amount}`}`}</Words>
              {shown.map((c, i) => {
                const [x, y] = [8 + ((i % columns) + 0.5) * 60, 32 + (Math.floor(i / columns) + 0.5) * 60];
                return (
                  <g key={i} {...pressable(`Take pattern ${i + 1}`, () => { setTurnType(null); setPaint(c); }, { pressed: mine.has(c.join()) })}>
                    <rect x={x - 27} y={y - 27} width={54} height={54} rx={6} fill="transparent" stroke={mine.has(c.join()) ? INK.point : 'none'} strokeWidth={2} />
                    <Flat part={part} colours={c} x={x} y={y} r={21} />
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Paint the" value={part} onValueChange={(v) => load(v)} options={[{ value: 'faces', label: 'Faces' }, { value: 'corners', label: 'Corners' }, { value: 'edges', label: 'Edges' }]} />
          <OptionGroup aria-label="Colours" value={k} onValueChange={(v) => load(part, v)} options={[{ value: 2, label: '2 colours' }, { value: 3, label: '3 colours' }]} />
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Brush">
          <span className="text-xs text-muted-foreground">Brush</span>
          {NAMES.slice(0, k).map((name, c) => <ActionButton key={name} aria-pressed={brush === c} primary={brush === c} onClick={() => setBrush(c)}><span aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 rounded-sm align-[-1px] ring-1 ring-black/40" style={{ background: tint(c) }} />{name}</ActionButton>)}
        </div>
        <div className="space-y-1.5" role="group" aria-label="Kinds of turn">
          <p className="text-xs text-muted-foreground">The 24 turns, by how they shuffle the {part}: tap one to do it</p>
          <div className="flex flex-wrap gap-1.5">
            {index.map((t) => <ActionButton key={t.type.join()} onClick={() => turn(t.type)} aria-label={`Turn with cycles ${t.type.join(', ')}; ${t.count} of this kind`}><MathText>{`${t.count > 1 ? `${t.count} ` : ''}${typeText(t.type)}`}</MathText></ActionButton>)}
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">Every pattern, in one polynomial{k === 3 ? ' (terms with the exponents in another order are the same)' : ''}: tap a term</p>
          <div className="flex flex-wrap gap-1.5">
            {terms.map(({ shares: s, v }) => {
              const on = s.join() === listed.join();
              return <button key={s.join()} type="button" aria-pressed={on} onClick={() => { setTurnType(null); setPaint(patternsWith(group, s, 1)[0]); }} className={`rounded border px-2 py-1 font-mono text-sm ${on ? 'border-yellow-400 bg-yellow-400/20' : 'bg-background hover:bg-accent'}`}><MathText>{`${v > BigInt(1) ? v : ''}${term(s)}`}</MathText></button>;
            })}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={total.toLocaleString('en-US')} label={`patterns of ${part} in up to ${k} colours`} />
          <DemoStat value={mine.size} label="positions of this one that look different" tone="amber" />
        </div>
        <DemoCallout>
          {chosen
            ? `This turn sends the ${part} round in ${several(chosen.type.length, 'cycle')}, of length ${chosen.type.join(', ')}. A pattern survives it only if each cycle has one colour, so ${k}^{${chosen.type.length}} = ${count(k ** chosen.type.length)} colourings do. ${chosen.count > 1 ? `There are ${chosen.count} turns of this kind.` : 'It is the turn that does nothing.'}`
            : `The term ${amount > BigInt(1) ? amount : ''}${term(shares)} says that ${amount === BigInt(1) ? 'one pattern has' : `${amount} patterns have`} the amounts of paint now on the cube. To get the polynomial, put ${LETTERS.slice(0, k).map((l) => `${l}^{i}`).join(' + ')} for each a_{i} in the list of turns, add up, and divide by 24.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
