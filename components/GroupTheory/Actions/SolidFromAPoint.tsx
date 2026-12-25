'use client';

import React, { useMemo, useRef, useState } from 'react';
import { allowed, faceCounts, grow, landmarkNear, setting, type Family } from '@/lib/group-theory/orbit-solids';
import { add, apply, length, scale, sub, undo, unit, type Mat3, type Vec } from '@/lib/group-theory/solids';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, SERIES, ToggleButton, listed, several, useStill } from '../shared/kit';
import { Space, TILTED } from '../shared/Space';
import { drawBall, drawGround, drawSolid, project, ring } from '../shared/perspective';

const SIDES: Record<number, string> = { 3: 'triangle', 4: 'four-sided face', 5: 'pentagon', 6: 'hexagon', 8: 'octagon', 10: 'ten-sided face' };
const REGULAR: Record<number, string> = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 8: 'octagon', 10: 'decagon' };
const COLOUR: Record<number, string> = { 3: SERIES[1], 4: SERIES[0], 5: SERIES[3], 6: SERIES[2], 8: SERIES[6], 10: SERIES[7] };
const FOLD: Record<number, string> = { 2: '#94a3b8', 3: '#a3e635', 4: '#f472b6', 5: '#f472b6' };
const an = (name: string) => `${/^[aeio]/.test(name) ? 'an' : 'a'} ${name}`;

/** The image of a landmark that faces the reader when the scene has not been turned. */
const facing = (family: Family, index: number): Vec => {
  const s = setting(family);
  const depth = (v: Vec) => apply(TILTED, v)[2];
  return s.turns.map((m) => apply(m, s.landmarks[index].at)).reduce((a, b) => (depth(b) > depth(a) ? b : a));
};

/** Drag one point. A group of turns sends it everywhere it can go, and the places are the corners of a solid. */
export function SolidFromAPoint() {
  const [family, setFamily] = useState<Family>('icosahedral');
  const [mirrors, setMirrors] = useState(false);
  const s = setting(family);
  const [p, setP] = useState<Vec>(() => facing('icosahedral', 4));
  const goal = useRef<Vec | null>(null);
  const turnRef = useRef<Mat3>(TILTED);
  const still = useStill();
  const g = useMemo(() => grow(s, p, mirrors), [s, p, mirrors]);
  const mark = useMemo(() => landmarkNear(s, p, mirrors), [s, p, mirrors]);
  const counts = faceCounts(g);
  const order = s.turns.length * (mirrors ? 2 : 1);
  const tips = useMemo(() => s.axes.flatMap(({ at, fold }) => {
    const out: { at: Vec; fold: number }[] = [];
    for (const m of [...s.turns, ...s.mirrored]) {
      const q = apply(m, at);
      if (!out.some((o) => length(sub(o.at, q)) < 1e-6)) out.push({ at: q, fold });
    }
    return out;
  }), [s]);
  /** Move to a point, catching on a landmark that is close by. */
  const place = (q: Vec, reach = 0.055) => setP(landmarkNear(s, unit(q), mirrors, reach)?.at ?? unit(q));
  const go = (index: number) => {
    // The image nearest to where the point is now.
    let best = s.landmarks[index].at;
    for (const m of [...s.turns, ...s.mirrored]) {
      const q = apply(m, s.landmarks[index].at);
      if (length(sub(q, p)) < length(sub(best, p))) best = q;
    }
    if (still) setP(best);
    else goal.current = best;
  };
  const words = (names: Record<number, string>) => listed(counts.map(([sides, n]) => several(n, names[sides] ?? `${sides}-sided face`)));

  return (
    <DemoFrame>
      <Space
        height={460}
        scale={0.4}
        turnRef={turnRef}
        touch="pinch-zoom"
        label={`A solid with ${g.corners.length} corners, ${mark ? s.landmarks[mark.index].name : 'with sides of different lengths'}. Drag the white point to change it; drag elsewhere to turn it. Keys W, A, S and D move the point.`}
        frame={(dt) => {
          const to = goal.current;
          if (!to) return false;
          const d = length(sub(to, p));
          if (d < 0.012) {
            goal.current = null;
            setP(to);
          } else setP(unit(add(p, scale(sub(to, p), Math.min(1, 5 * dt + (0.25 * dt) / d)))));
          return true;
        }}
        draw={(ctx, view) => {
          drawGround(ctx, view);
          drawSolid(ctx, view, g, (f) => ({ colour: COLOUR[g.faces[f].length] ?? SERIES[6], opacity: 0.88 }), { edge: 'rgba(248, 250, 252, 0.9)' });
          for (const t of tips) {
            const q = project(view, t.at);
            if (q.z > 0.12) drawBall(ctx, q.x, q.y, 3.6 * q.s, FOLD[t.fold], 0.9);
          }
          for (const c of g.corners) {
            const q = project(view, c);
            if (q.z > -0.05) drawBall(ctx, q.x, q.y, (g.corners.length > 40 ? 3 : 4.6) * q.s, '#f8fafc', 0.8);
          }
          const q = project(view, p);
          drawBall(ctx, q.x, q.y, 9 * q.s, INK.home, q.z > -0.1 ? 1 : 0.5);
          ring(ctx, q.x, q.y, 14 * q.s, INK.chosen, 3);
        }}
        onGrab={(x, y, view) => {
          // Any corner will do: they are all the same point to the group. The nearest one is taken.
          let best: Vec | null = null;
          let reach = 26;
          for (const c of [p, ...g.corners]) {
            const q = project(view, c);
            const d = Math.hypot(q.x - x, q.y - y);
            if (q.z > -0.1 && d < reach - 0.5) [best, reach] = [c, d];
          }
          if (!best) return null;
          goal.current = null;
          setP(best);
          return {
            move: (px, py) => {
              const [u, v] = [(px - view.cx) / view.scale, (view.cy - py) / view.scale];
              const r = Math.hypot(u, v);
              // Take off the perspective, near enough for a hand.
              const k = r < 1 ? 1 - 0.18 * Math.sqrt(1 - r * r) : 1;
              const [a, b] = [u * k, v * k];
              const e = Math.hypot(a, b);
              place(apply(undo(turnRef.current), e < 1 ? [a, b, Math.sqrt(1 - e * e)] : [a / e, b / e, 0]));
            },
          };
        }}
        onKey={(key) => {
          const d = ({ a: [-1, 0, 0], d: [1, 0, 0], w: [0, 1, 0], s: [0, -1, 0] } as Record<string, Vec>)[key.toLowerCase()];
          if (!d) return false;
          goal.current = null;
          setP(unit(add(p, scale(apply(undo(turnRef.current), d), 0.06))));
          return true;
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Turns of" options={[{ value: 'tetrahedral' as Family, label: 'Tetrahedron turns' }, { value: 'octahedral' as Family, label: 'Cube turns' }, { value: 'icosahedral' as Family, label: 'Icosahedron turns' }]} value={family} onValueChange={(v) => {
            goal.current = null;
            setFamily(v);
            setP(facing(v, 4));
          }} />
          <ToggleButton pressed={mirrors} onPressedChange={(v) => {
            goal.current = null;
            setMirrors(v);
          }}>Reflections too</ToggleButton>
        </div>
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Glide the point to where every side is equal</p>
          <div className="flex flex-wrap gap-2">
            {s.landmarks.map((l, i) => allowed(l, mirrors) && (l.name !== s.landmarks[i - 1]?.name) && (
              <ActionButton key={i} primary={mark ? s.landmarks[mark.index].name === l.name : false} onClick={() => go(i)}>{l.name[0].toUpperCase() + l.name.slice(1)}</ActionButton>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={g.corners.length} label="places the point goes" />
          <DemoStat value={g.staying} label={g.staying === 1 ? 'move that leaves it alone' : 'moves that leave it alone'} />
          <DemoStat value={order} label="moves in the group" />
        </div>
        <DemoCallout>
          <span className="block">
            {mark ? <>This is {an(s.landmarks[mark.index].name)}: <strong>{words(REGULAR)}</strong>, with every side the same length.</> : <>{words(SIDES)[0].toUpperCase() + words(SIDES).slice(1)}, not all of the sides equal. Every corner is still the same as every other.</>}
          </span>
          {g.staying === 1 ? `Nothing holds the point still, so each of the ${order} moves gives it a new place.` : `The point is on ${g.staying === 2 && mirrors ? 'a mirror' : 'an axis'}, so moves share places in sets of ${g.staying}, and ${order} ÷ ${g.staying} = ${g.corners.length}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
