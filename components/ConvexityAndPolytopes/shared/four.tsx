'use client';

import { useCallback, useRef, useState, type RefObject } from 'react';
import { ActionButton, OptionGroup } from '@/components/shared/DemoControls';
import { arc, PLANES, toSpace, turn4, type Look, type Shape4, type Slice } from '@/lib/polytopes/four';
import { identity, mean, mix, norm, straighten, type Matrix, type Vec } from '@/lib/polytopes/vec';
import { INK, sideColour, useSimLoop } from './kit';
import type { Shape3 } from './Scene3';

const parse = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixed = new Map<string, string>();
/** A colour between two others, in 24 steps. */
export function blend(a: string, b: string, t: number): string {
  const k = Math.round(Math.max(0, Math.min(1, t)) * 24);
  const key = `${a}${b}${k}`;
  let c = mixed.get(key);
  if (!c) {
    const [p, q] = [parse(a), parse(b)];
    c = `#${p.map((v, i) => Math.round(v + ((q[i] - v) * k) / 24).toString(16).padStart(2, '0')).join('')}`;
    mixed.set(key, c);
  }
  return c;
}
/** Near in the fourth direction is rose, far is sky. */
const depthColour = (w: number) => blend(INK.partner, INK.shape, (w + 1) / 2);

/** The turn of a shape in four dimensions, with a slow double turn when it runs. */
export function useTurn4(start: Matrix, running: boolean, box: RefObject<Element | null>, speed: readonly (readonly [number, number])[] = [[0, 0.22], [5, 0.31]]) {
  const [m, setM] = useState<Matrix>(start);
  const held = useRef(false);
  const by = useCallback((plane: number, angle: number) => setM((old) => straighten(turn4(old, plane, angle))), []);
  useSimLoop((dt) => {
    if (!held.current) setM((old) => straighten(speed.reduce<number[][]>((t, [plane, rate]) => turn4(t, plane, rate * dt), old.map((r) => r.slice()))));
  }, running, box);
  return { m, setM, by };
}
export const START4: Matrix = [[2, 0.35], [1, 0.5], [5, 0.27]].reduce<number[][]>((m, [plane, angle]) => turn4(m, plane, angle), identity(4));

export type DragMode = 'space' | 'fourth';
/** Six planes to turn in, by button and by the keys 1 to 6. */
export function TurnControls({ mode, onMode, by }: { mode: DragMode; onMode: (m: DragMode) => void; by: (plane: number, angle: number) => void }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>Dragging turns it</span>
        <OptionGroup aria-label="Dragging turns it" value={mode} onValueChange={onMode} options={[{ value: 'fourth', label: 'into the fourth dimension' }, { value: 'space', label: 'in our space' }]} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <span className="mr-1">Turn 10° in the plane</span>
        {PLANES.map((p, i) => (
          <ActionButton key={p.name} onClick={() => by(i, Math.PI / 18)} aria-label={`Turn ten degrees in the ${p.name} plane`} className="px-2.5 font-mono">
            {p.name}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}
/** What a drag and the number keys do to a shape in four dimensions. */
export const turners = (mode: DragMode, by: (plane: number, angle: number) => void) => ({
  onTurn: mode === 'fourth' ? (dx: number, dy: number) => { by(3, dx); by(4, -dy); } : undefined,
  onKey: (e: React.KeyboardEvent) => {
    const k = Number(e.code.replace('Digit', ''));
    if (!(k >= 1 && k <= 6)) return false;
    by(k - 1, e.shiftKey ? -0.12 : 0.12);
    return true;
  },
});

export type Dress = 'wire' | 'glass' | 'solid';
const ARC: Record<number, number> = { 10: 28, 32: 18, 24: 20, 96: 14, 1200: 3, 720: 4 };
const TOO_FAR = 0.07;
/** Panes of glass this close to the lamp would fill the picture and hide the rest. */
const PANE_TOO_FAR = 0.3;
/** A shape in four dimensions as things in our space: its projection. */
export function project4(s: Shape4, turned: readonly Vec[], look: Look, dress: Dress, far = 2.2): Shape3 {
  const round = look === 'stereographic';
  const rods: NonNullable<Shape3['rods']> = [];
  const balls: NonNullable<Shape3['balls']> = [];
  const faces: NonNullable<Shape3['faces']> = [];
  const thin = Math.min(1, 5 / Math.sqrt(s.edges.length)) * 0.021 + 0.0035;
  const p3 = turned.map((p) => toSpace(p, look, far));
  const gone = (p: Vec) => round && 1 - p[3] / norm(p) < TOO_FAR;
  const grow = (w: number) => (round ? Math.min(2.6, 1 / Math.max(TOO_FAR, 1 - w)) : look === 'flat' ? 1 : (far * 0.72) / (far - w));
  const lean = dress === 'solid' ? 0.45 : 1;
  for (const [a, b] of s.edges) {
    if (!round) {
      const w = (turned[a][3] + turned[b][3]) / 2;
      rods.push({ from: p3[a], to: p3[b], colour: depthColour(w), r: thin * grow(w) * lean });
      continue;
    }
    const steps = ARC[s.edges.length] ?? 6;
    const line = arc(turned[a], turned[b], steps);
    for (let i = 0; i < steps; i++) {
      const p = mix(turned[a], turned[b], (i + 0.5) / steps);
      if (gone(p)) continue;
      const w = p[3] / norm(p);
      rods.push({ from: line[i], to: line[i + 1], colour: depthColour(w), r: thin * grow(w) * lean });
    }
  }
  if (s.points.length <= 24 || (round && dress !== 'solid' && s.points.length <= 120)) turned.forEach((p, i) => {
    if (!gone(p)) balls.push({ at: p3[i], colour: depthColour(p[3]), r: thin * 2.1 * grow(p[3]) });
  });
  if (dress === 'glass') for (const f of s.faces) {
    if (round && f.some((v) => 1 - turned[v][3] / norm(turned[v]) < PANE_TOO_FAR)) continue;
    const w = f.reduce((t, v) => t + turned[v][3], 0) / f.length;
    const alpha = s.faces.length > 200 ? 0.07 : 0.13;
    if (!round) faces.push({ loop: f.map((v) => p3[v]), colour: depthColour(w), alpha });
    else {
      const steps = s.faces.length > 200 ? 2 : Math.min(8, ARC[s.edges.length] ?? 6);
      const rim = f.flatMap((v, i) => arc(turned[v], turned[f[(i + 1) % f.length]], steps).slice(0, -1));
      const middle = toSpace(mean(f.map((v) => turned[v])), look);
      rim.forEach((p, i) => faces.push({ loop: [middle, p, rim[(i + 1) % rim.length]], colour: depthColour(w), alpha }));
    }
  }
  if (dress === 'solid') for (const c of s.cells) {
    // Only the cells a being in four dimensions would see from its side: the others face away.
    const m = mean(c.corners.map((v) => turned[v]));
    const inner = norm(m);
    if (round ? 1 - m[3] / inner < 0.3 : m[3] * far <= inner * inner + 1e-9) continue;
    const shrunk = new Map(c.corners.map((v) => [v, toSpace(mix(m, turned[v], 0.66), look, far)]));
    const colour = depthColour(m[3] / inner);
    for (const f of c.faces) faces.push({ loop: s.faces[f].map((v) => shrunk.get(v)!), colour });
  }
  return { faces, rods, balls };
}
/** A slice as a solid, each flat side coloured by how many sides it has itself. */
export function solidOfSlice(slice: Slice, alpha = 1): Shape3 {
  const seen = new Set<string>();
  const rods: NonNullable<Shape3['rods']> = [];
  for (const { points } of slice.polygons) points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    const key = [p, q].map((v) => v.map((x) => Math.round(x * 1e4)).join()).sort().join('|');
    if (seen.has(key)) return;
    seen.add(key);
    rods.push({ from: p, to: q, colour: '#e2e8f0', r: 0.0065 });
  });
  return { faces: slice.polygons.map((p) => ({ loop: p.points, colour: sideColour(p.points.length), alpha })), rods };
}
