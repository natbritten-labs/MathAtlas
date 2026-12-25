'use client';

import React, { useMemo, useRef, useState } from 'react';
import { classes, conj, times } from '@/lib/group-theory/finite';
import { UPRIGHT, add, apply, axisAngle, combine, cross, describeTurn, scale, solid, turn, turnGroup, undo, unit, type Mat3, type SolidName, type Vec } from '@/lib/group-theory/solids';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, INK, OptionGroup, ease, shade, several, useStill } from '../shared/kit';
import { Space, TILTED } from '../shared/Space';
import { drawAxis, drawBall, drawGround, drawSolid, project, type View } from '../shared/perspective';

const SOLIDS: { value: SolidName; label: string }[] = [
  { value: 'cube', label: 'Cube' }, { value: 'tetrahedron', label: 'Tetrahedron' }, { value: 'dodecahedron', label: 'Dodecahedron' }, { value: 'prism', label: 'Prism' }, { value: 'brick', label: 'Brick' },
];
const DEG = 180 / Math.PI;
/** A curved arrow round the tip of an axis, showing how far and which way the turn goes. */
function drawSweep(ctx: CanvasRenderingContext2D, view: View, axis: Vec, angle: number, colour: string, reach = 1.32) {
  const u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const v = cross(axis, u);
  const at = (t: number) => project(view, add(scale(axis, reach), add(scale(u, 0.19 * Math.cos(t)), scale(v, 0.19 * Math.sin(t)))));
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 30; i++) {
    const p = at((angle * i) / 30);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.stroke();
  const [p, q] = [at(angle * 0.94), at(angle)];
  const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  const [ux, uy] = [(q.x - p.x) / d, (q.y - p.y) / d];
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(q.x + 7 * ux, q.y + 7 * uy);
  ctx.lineTo(q.x - 3 * ux - 6 * uy, q.y - 3 * uy + 6 * ux);
  ctx.lineTo(q.x - 3 * ux + 6 * uy, q.y - 3 * uy - 6 * ux);
  ctx.fill();
}
const part = (m: Mat3, t: number): Mat3 => {
  const { axis, angle } = axisAngle(m);
  return turn(axis, angle * t);
};

/** Undo g, turn, and do g again: the same turn, about an axis that g has carried somewhere else. */
export function CarriedTurn() {
  const [name, setName] = useState<SolidName>('cube');
  const { turns, group: G } = turnGroup(name);
  const s = solid(name);
  const sorted = useMemo(() => [...classes(G)].filter((c) => c[0] !== 0).sort((a, b) => a.length - b.length || a[0] - b[0]), [G]);
  const [kind, setKind] = useState(2);
  const family = sorted[Math.min(kind, sorted.length - 1)];
  const [g, setG] = useState(5);
  const x = family[0];
  const by = Math.min(g, G.n - 1);
  // g⁻¹xg, read from left to right.
  const y = conj(G, x, G.inv[by]);
  const still = useStill();
  const clock = useRef(3);
  const turnRef = useRef<Mat3>(TILTED);
  const [stage, setStage] = useState(3);
  const [X, Y] = [axisAngle(turns[x]), axisAngle(turns[y])];
  const carried = apply(turns[by], X.axis);
  const play = () => {
    clock.current = still ? 3 : 0;
    setStage(still ? 3 : 0);
  };
  const say = (i: number) => {
    const d = describeTurn(s, turns[i]);
    return `${d.angle}° ${d.through}`;
  };
  const twins = new Map<string, number>();
  sorted.forEach((c) => twins.set(say(c[0]), (twins.get(say(c[0])) ?? 0) + 1));

  return (
    <DemoFrame>
      <Space
        height={440}
        scale={0.31}
        spin={0.12}
        turnRef={turnRef}
        label={`A ${name} with the axis of a chosen turn in blue, and the axis it is carried to in violet.`}
        frame={(dt) => {
          if (clock.current >= 3) return false;
          const before = Math.floor(clock.current);
          clock.current = Math.min(3, clock.current + dt / 1.1);
          const now = Math.floor(clock.current);
          if (now !== before) setStage(now);
          return true;
        }}
        draw={(ctx, view) => {
          drawGround(ctx, view, INK.result, 0.12);
          const t = clock.current;
          const back = undo(turns[by]);
          let pose: Mat3 = UPRIGHT;
          if (t < 1) pose = part(back, ease(t));
          else if (t < 2) pose = combine(back, part(turns[x], ease(t - 1)));
          else pose = combine(combine(back, turns[x]), part(turns[by], ease(Math.min(1, t - 2))));
          // Everywhere the axis can be carried.
          for (const i of family) {
            const a = axisAngle(turns[i]).axis;
            for (const sgn of Math.abs(axisAngle(turns[i]).angle - Math.PI) < 1e-6 ? [1, -1] : [1]) {
              const p = project(view, scale(a, 1.32 * sgn));
              drawBall(ctx, p.x, p.y, 5 * p.s, '#94a3b8', p.z > 0 ? 0.9 : 0.4);
            }
          }
          drawAxis(ctx, view, X.axis, INK.a, 1.32);
          drawAxis(ctx, view, carried, INK.result, 1.32);
          drawSolid(ctx, { ...view, turn: combine(pose, view.turn) }, s, (f) => ({ colour: shade(f, s.faces.length), opacity: 0.86, text: String(f + 1) }), { panel: 0.1, size: 0.92 });
          drawSweep(ctx, view, X.axis, X.angle, INK.a);
          drawSweep(ctx, view, carried, X.angle, INK.result);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Solid" options={SOLIDS} value={name} onValueChange={(v) => {
          setName(v);
          setKind(0);
          setG(1);
          clock.current = 3;
          setStage(3);
        }} />
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Kind of turn, <em>x</em></p>
          <OptionGroup aria-label="Kind of turn" options={sorted.map((c, i) => ({ value: i, label: `${say(c[0])}${twins.get(say(c[0]))! > 1 ? ` (${'ABCD'[sorted.filter((d) => say(d[0]) === say(c[0])).indexOf(c)]})` : ''}: ${c.length}` }))} value={Math.min(kind, sorted.length - 1)} onValueChange={(v) => {
            setKind(v);
            clock.current = 3;
            setStage(3);
          }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={play}>Undo g, do x, do g</ActionButton>
          <ActionButton onClick={() => {
            // Go on to a g that takes the axis somewhere it has not just been.
            let next = by;
            for (let i = 1; i < G.n; i++) {
              next = (by + i) % G.n;
              if (next && conj(G, x, G.inv[next]) !== y) break;
            }
            setG(next || 1);
            play();
          }}>Another g</ActionButton>
        </div>
        <DemoCallout>
          <span className="block">
            {stage === 0 ? <>First undo <em>g</em>, which is {describe(s, turns[by])}.</> : stage === 1 ? <>Now do <em>x</em>, about the blue axis.</> : stage === 2 ? <>Then do <em>g</em>.</> : <>Altogether, <em>g</em><sup>−1</sup><em>xg</em> is {Math.round(Y.angle * DEG)}° about the violet axis, which is where <em>g</em> sends the blue one{y === x ? '. Here that is the same turn, because x and g commute' : ''}.</>}
          </span>
          {family.length === 1 ? (
            <>No <em>g</em> can move this one. It commutes with all {G.n} turns.</>
          ) : (
            <>The {several(family.length, 'turn')} of this kind form one <strong>conjugacy class</strong>, and the grey tips are their axes.{twins.get(say(x))! > 1 ? ' There is another class of the same angle. No turn of this solid carries an axis of one to an axis of the other.' : ''}</>
          )}
          {times(G, x, by) === times(G, by, x) && stage === 3 && family.length > 1 ? ' Try another g.' : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
const describe = (s: ReturnType<typeof solid>, m: Mat3) => {
  const d = describeTurn(s, m);
  return d.angle ? `${d.angle}° about ${d.through === 'corner' ? 'a corner' : d.through === 'edge' ? 'an edge' : 'a face'}` : 'nothing at all';
};
