'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { comb, fromFlow, indicesOf, settle, stroke, totalBend, vectorAt } from '@/lib/algebraic-topology/fields';
import { makeSurface, type Kind } from '@/lib/algebraic-topology/surface';
import { mean, sub, type Vec } from '@/lib/polytopes/vec';
import { Callout, INK, Key, LabeledSlider, Legend, Scene3, signed, type Shape3 } from '../shared/kit';
import { meet, skin, type Ball3, type Rod3 } from '../shared/draw';

const SHAPES: { id: Kind; name: string; size: number; reach: number }[] = [
  { id: 'sphere', name: 'Sphere', size: 0.2, reach: 1.42 },
  { id: 'torus', name: 'Torus', size: 0.19, reach: 1.68 },
  { id: 'double', name: 'Two handles', size: 0.17, reach: 1.95 },
  { id: 'triple', name: 'Three handles', size: 0.165, reach: 2.05 },
];
type Style = { id: string; name: string; flow: (p: Vec) => number[] };
const STYLES: Style[] = [
  { id: 'swirl', name: 'Swirled', flow: ([x, y, z]) => [-y, x, 0.25 * Math.sin(3 * x + 2 * z)] },
  { id: 'down', name: 'Downhill', flow: () => [0.02, -1, 0.03] },
  { id: 'wild', name: 'Wild', flow: ([x, y, z]) => [Math.sin(4 * y + 1), Math.cos(3 * z - x), Math.sin(3 * x + 2 * y)] },
];
const HAIR = '#fecdd3';
/** Comb the hair on a surface. The bald spots and their indices are counted while you do it. */
export function CombDemo() {
  const [kind, setKind] = useState<Kind>('sphere');
  const [style, setStyle] = useState('wild');
  const [mode, setMode] = useState<'comb' | 'turn'>('comb');
  const [width, setWidth] = useState(0.45);
  const [spin, setSpin] = useState(false);
  const { reach, size } = SHAPES.find((s) => s.id === kind)!;
  const combed = useMemo(() => comb(makeSurface(kind, size)), [kind, size]);
  const start = (c: typeof combed, id: string) => settle(c, fromFlow(c, STYLES.find((s) => s.id === id)!.flow), 3);
  const [hair, setHair] = useState<{ of: typeof combed; angle: number[] }>(() => ({ of: combed, angle: start(combed, 'wild') }));
  const angle = useMemo(() => (hair.of === combed ? hair.angle : settle(combed, fromFlow(combed, STYLES.find((s) => s.id === style)!.flow), 3)), [hair, combed, style]);
  const latest = useRef(angle);
  latest.current = angle;
  const set = (a: number[]) => {
    latest.current = a;
    setHair({ of: combed, angle: a });
  };
  const index = useMemo(() => indicesOf(combed, angle), [combed, angle]);
  const s = combed.s;
  const body = useMemo(() => skin(s, '#9f1239'), [s]);
  const spots = useMemo(() => index.flatMap((k, f) => (k ? [{ k, at: mean(s.faces[f].map((v) => s.points[v].map((x, i) => x + 0.03 * s.normals[v][i]))) }] : [])), [index, s]);
  const shape = useMemo((): Shape3 => {
    const rods: Rod3[] = [];
    const long = size * 0.62;
    s.points.forEach((p, v) => {
      const d = vectorAt(combed, v, angle[v]);
      const root = p.map((x, i) => x + 0.006 * s.normals[v][i]);
      const mid = root.map((x, i) => x + long * 0.6 * d[i] + 0.035 * s.normals[v][i]);
      const tip = root.map((x, i) => x + long * 1.15 * d[i] + 0.03 * s.normals[v][i]);
      rods.push({ from: root, to: mid, colour: HAIR, r: 0.0095 }, { from: mid, to: tip, colour: '#fda4af', r: 0.006 });
    });
    const balls: Ball3[] = spots.map(({ k, at }) => ({ at, colour: k > 0 ? INK.loop : INK.wrong, r: 0.05 }));
    return { faces: body, rods, balls, labels: spots.length <= 14 ? spots.map(({ k, at }) => ({ at: at.map((v) => v * 1.12), text: signed(k, true), colour: k > 0 ? INK.loop : INK.wrong })) : [] };
  }, [s, combed, angle, spots, body, size]);
  const plus = spots.reduce((t, x) => t + Math.max(0, x.k), 0);
  const minus = spots.reduce((t, x) => t + Math.min(0, x.k), 0);
  const total = plus + minus;
  const chi = totalBend(combed);
  const load = (k: Kind, st: string) => {
    setKind(k);
    setStyle(st);
    if (k === kind) set(start(combed, st));
  };
  return (
    <DemoFrame>
      <Scene3
        key={kind}
        shape={shape}
        reach={reach}
        spin={spin}
        label={`Hair on a surface with ${spots.length} bald spots`}
        height={(w) => Math.min(520, Math.max(330, w * 0.66))}
        grab={mode === 'turn' ? undefined : (_, eye) => {
          let last: number[] | null = null;
          return {
            move: (x, y) => {
              const hit = meet(eye, s, x, y);
              if (!hit) return void (last = null);
              if (last) {
                const along = sub(hit.at, last);
                if (Math.hypot(...along) < 0.03) return;
                set(stroke(combed, latest.current, hit.at, along, width));
              }
              last = hit.at;
            },
          };
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Surface" value={kind} onValueChange={(k) => load(k, style)} options={SHAPES.map((x) => ({ value: x.id, label: x.name }))} />
          <OptionGroup aria-label="Hair to start from" value={style} onValueChange={(v) => load(kind, v)} options={STYLES.map((x) => ({ value: x.id, label: x.name }))} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Dragging on the surface" value={mode} onValueChange={setMode} options={[{ value: 'comb', label: 'Drag to comb' }, { value: 'turn', label: 'Drag to turn' }]} />
          <ActionButton primary onClick={() => set(settle(combed, latest.current, 6))}>Smooth all of it</ActionButton>
          <ToggleButton pressed={spin} onPressedChange={setSpin}>Keep turning</ToggleButton>
        </div>
        <LabeledSlider label="Width of the comb" value={width} min={0.2} max={0.9} step={0.05} onValueChange={setWidth} />
        <Legend>
          <Key colour={INK.loop} dot>a whorl or a parting: the hair turns once the same way as you go round it</Key>
          <Key colour={INK.wrong} dot>a saddle: it turns once the other way</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={signed(plus, true)} label="from the yellow spots" tone="amber" />
          <DemoStat value={signed(minus)} label="from the orange spots" tone="orange" />
          <DemoStat value={signed(total)} label={`together. V − E + F of this surface is ${signed(chi)}`} />
        </div>
        <Callout>
          {spots.length === 0
            ? 'No bald spot at all. That can be done on a torus, whose number is 0, and on no other surface here.'
            : `${spots.length} bald ${spots.length === 1 ? 'spot' : 'spots'} at the moment. Comb as you like: a yellow spot and an orange one can meet and vanish, or appear together, but the total stays ${signed(chi)}.${chi ? ' So there is always at least one.' : ' Here nothing forces them to be there. Keep smoothing and see whether they all go.'}`}
        </Callout>
        <DemoNote>Outside the picture’s surface the background always turns it. From the keyboard, the arrow keys turn the surface and “Smooth all of it” combs. One hair stands at each of {s.points.length} points, and the spots are found by adding up how far the hair turns round each of {s.faces.length.toLocaleString('en-US')} triangles.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
