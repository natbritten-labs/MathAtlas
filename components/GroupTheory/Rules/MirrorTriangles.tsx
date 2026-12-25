'use client';

import React, { useMemo, useRef, useState } from 'react';
import { corners, fold, geometryOf, insideTriangle, mirrors, paintMirrors, settle, side, slide, triangles, under, type Geometry } from '@/lib/group-theory/mirrors';
import { gcd } from '@/lib/group-theory/perm';
import { UPRIGHT, turn, combine, undo, type Mat3, type Vec } from '@/lib/group-theory/solids';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, SERIES, ActionButton, count, rgb, several } from '../shared/kit';
import { Space } from '../shared/Space';

const PRESETS = ['2 3 3', '2 3 4', '2 3 5', '2 3 6', '2 4 4', '3 3 3', '2 3 7', '2 4 5', '4 4 4'];
const PARTS = [SERIES[0], SERIES[2], SERIES[1]].map(rgb);
const LINES = [INK.a, INK.bad, '#a3e635'].map(rgb);
const ZOOM: Record<Geometry, number> = { sphere: 1.06, plane: 3.6, hyperbolic: 1.02 };
const times3 = (a: readonly number[], b: readonly number[]) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[3 * r] * b[c] + a[3 * r + 1] * b[c + 3] + a[3 * r + 2] * b[c + 6]));
const KNOWN: Record<string, string> = { '2 3 3': 'every symmetry of a tetrahedron', '2 3 4': 'every symmetry of a cube', '2 3 5': 'every symmetry of an icosahedron' };
const FRONT = combine(turn([0, 1, 0], 0.5), turn([1, 0, 0], -0.4));

/** Three mirrors and nothing else. The angles between them decide what space the reflections fill. */
export function MirrorTriangles() {
  const [[p, q, r], setPQR] = useState<[number, number, number]>([2, 3, 7]);
  const M = useMemo(() => mirrors(p, q, r), [p, q, r]);
  const [seed, setSeed] = useState<Vec>(() => insideTriangle(M));
  const [tapped, setTapped] = useState<number | null>(null);
  const kind = geometryOf(p, q, r);
  const zoom = ZOOM[kind];
  const flat = useRef<number[]>([...UPRIGHT]);
  const ball = useRef<Mat3>(FRONT);
  const buffer = useRef<{ canvas: HTMLCanvasElement; image: ImageData | null; key: string; row: number; fine: boolean } | null>(null);
  const size = useRef<[number, number]>([0, 0]);
  const idle = useRef(0);
  const pattern = useMemo(() => ({ mirrors: M, seed, colours: PARTS, lines: LINES, outside: rgb(INK.background) }), [M, seed]);
  const move = () => (kind === 'sphere' ? undo(ball.current) : flat.current);
  const keyNow = () => [p, q, r, ...seed, ...move(), ...size.current].join();

  const change = (n: [number, number, number]) => {
    const next = mirrors(...n);
    setPQR(n);
    setSeed(insideTriangle(next));
    setTapped(null);
    flat.current = [...UPRIGHT];
    ball.current = FRONT;
  };
  /** Paint some rows, coarsely while things move and finely once they stop. */
  const work = (w: number, h: number, rows: number, scale: number) => {
    const b = buffer.current!;
    const [W, H] = [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
    const ctx = b.canvas.getContext('2d');
    if (!ctx) return true;
    if (!b.image || b.image.width !== W || b.image.height !== H) {
      if (typeof ctx.createImageData !== 'function') return true;
      b.image = ctx.createImageData(W, H);
      b.row = 0;
      if (!b.image?.data) return true;
    }
    const to = Math.min(H, b.row + rows);
    paintMirrors(b.image.data, W, H, b.row, to, pattern, move(), zoom);
    b.row = to;
    if (to < H) return false;
    b.canvas.width = W;
    b.canvas.height = H;
    ctx.putImageData(b.image, 0, 0);
    return true;
  };
  const place = (x: number, y: number, w: number, h: number): Vec | null => {
    const half = Math.min(w, h) / 2;
    return under(M, ((x - w / 2) / half) * zoom, ((h / 2 - y) / half) * zoom, move());
  };
  const nudge = (d: Vec) => {
    const at = settle(M, [seed[0] + d[0], seed[1] + d[1], seed[2] + (M.k ? d[2] : 0)]);
    const f = fold(M, at);
    if (f.done) setSeed(f.point);
  };
  const total = triangles(p, q, r);
  const [top, bottom] = [q * r + p * r + p * q, p * q * r];
  const g = gcd(top, bottom);
  const angle = (180 * top) / bottom;
  const held = Math.min(...[0, 1, 2].map((i) => side(M, i, seed))) < 0.02;

  return (
    <DemoFrame>
      <Space
        height={470}
        still={kind !== 'sphere'}
        turnRef={ball}
        touch="grab"
        label={`Triangles with angles of 180° over ${p}, ${q} and ${r}, reflected over the ${kind === 'sphere' ? 'whole sphere' : kind === 'plane' ? 'flat plane' : 'hyperbolic plane'}. Drag the white dot to change the pattern, or drag elsewhere to move it. Keys W, A, S and D move the dot.`}
        frame={(dt) => {
          const b = buffer.current;
          if (!b) return true;
          if (b.key !== keyNow()) {
            idle.current = 0;
            return true;
          }
          idle.current += dt;
          if (b.fine || idle.current < 0.18) return false;
          const [w, h] = size.current;
          const scale = Math.min(2, window.devicePixelRatio || 1);
          // Enough rows to finish in about half a second without holding up a frame.
          if (!work(w, h, Math.max(4, Math.ceil(9000 / (w * scale))), scale)) return false;
          b.fine = true;
          b.row = 0;
          return true;
        }}
        draw={(ctx, { width: w, height: h }) => {
          size.current = [w, h];
          buffer.current ??= { canvas: document.createElement('canvas'), image: null, key: '', row: 0, fine: false };
          const b = buffer.current;
          const key = keyNow();
          if (b.key !== key) {
            b.key = key;
            b.fine = false;
            b.row = 0;
            b.image = null;
            work(w, h, 1e6, Math.min(0.55, 330 / Math.max(w, h)));
            b.row = 0;
            b.image = null;
          }
          ctx.imageSmoothingEnabled = true;
          if (b.canvas.width > 1) ctx.drawImage(b.canvas, 0, 0, w, h);
        }}
        onGrab={(x, y, { width: w, height: h }) => {
          const here = place(x, y, w, h);
          const f = here && fold(M, here);
          if (f?.done) {
            const d = [0, 1, 2].map((i) => f.point[i] - seed[i]);
            const away = Math.sqrt(Math.max(0, d[0] ** 2 + d[1] ** 2 + M.k * d[2] ** 2));
            if (away < 0.17) return {
              move: (px, py) => {
                const to = place(px, py, w, h);
                const k = to && fold(M, to);
                if (k && k.done) setSeed(k.point);
              },
            };
          }
          if (kind === 'sphere') return null;
          const start = flat.current;
          const half = Math.min(w, h) / 2;
          return {
            move: (px, py) => {
              const [dx, dy] = [((px - x) / half) * zoom, ((y - py) / half) * zoom];
              flat.current = times3(start, kind === 'plane' ? [1, 0, -dx, 0, 1, -dy, 0, 0, 1] : slide(-dx * 0.6, -dy * 0.6));
            },
          };
        }}
        onTap={(x, y, { width: w, height: h }) => {
          const here = place(x, y, w, h);
          const f = here && fold(M, here);
          setTapped(f?.done ? f.flips : null);
        }}
        onKey={(k) => {
          const d = ({ a: [-0.03, 0, 0], d: [0.03, 0, 0], w: [0, 0.03, 0], s: [0, -0.03, 0] } as Record<string, Vec>)[k.toLowerCase()];
          if (d) {
            nudge(d);
            return true;
          }
          const m = ({ ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] } as Record<string, [number, number]>)[k];
          if (!m || kind === 'sphere') return false;
          flat.current = times3(flat.current, kind === 'plane' ? [1, 0, 3 * m[0], 0, 1, 3 * m[1], 0, 0, 1] : slide(m[0], m[1]));
          return true;
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Angles" options={PRESETS.map((v) => ({ value: v, label: v.replace(/ /g, ', ') }))} value={`${p} ${q} ${r}`} onValueChange={(v) => change(v.split(' ').map(Number) as [number, number, number])} />
        <div className="grid gap-3 sm:grid-cols-3">
          {([['blue and red', p, 0], ['red and green', q, 1], ['green and blue', r, 2]] as const).map(([names, v, i]) => (
            <LabeledSlider key={names} label={`Angle of ${names}`} value={v} min={2} max={8} displayValue={`180° ÷ ${v}`} onValueChange={(n) => change([p, q, r].map((o, j) => (j === i ? n : o)) as [number, number, number])} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed(insideTriangle(M))}>Dot to the middle</ActionButton>
          {[0, 1, 2].map((i) => <ActionButton key={i} onClick={() => setSeed(corners(M)[i])}>To corner {i + 1}</ActionButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${angle.toFixed(angle % 1 ? 1 : 0)}°`} label="sum of the three angles" />
          <DemoStat value={total === null ? 'infinite' : count(total)} label="triangles, and so the order" />
          <DemoStat value={kind === 'sphere' ? 'sphere' : kind === 'plane' ? 'flat' : 'hyperbolic'} label="the space they fill" />
        </div>
        <DemoCallout>
          <span className="block">
            1/{p} + 1/{q} + 1/{r} = {top / g}{bottom / g > 1 ? `/${bottom / g}` : ''}, which is {kind === 'sphere' ? <>more than 1. The triangles close up round a sphere after {count(total!)}, so the group is finite{KNOWN[[p, q, r].sort((x, y) => x - y).join(' ')] ? `: ${KNOWN[[p, q, r].sort((x, y) => x - y).join(' ')]}` : ''}.</> : kind === 'plane' ? 'exactly 1. The triangles are flat, and go on for ever.' : 'less than 1. There is room for infinitely many triangles only in the hyperbolic plane.'}
          </span>
          The rules are <em>a</em><sup>2</sup> = <em>b</em><sup>2</sup> = <em>c</em><sup>2</sup> = (<em>ab</em>)<sup>{p}</sup> = (<em>bc</em>)<sup>{q}</sup> = (<em>ca</em>)<sup>{r}</sup> = <em>e</em>, and nothing more.{' '}
          {tapped !== null ? (tapped ? `The triangle you tapped is ${several(tapped, 'reflection')} from the bright one.` : 'You tapped the bright triangle, which stands for the identity.') : held ? 'With the dot on a mirror, some of the coloured shapes vanish and others lose half their sides.' : 'Tap a triangle to see how many reflections lead to it.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
