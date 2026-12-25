'use client';

import React, { useMemo, useRef, useState } from 'react';
import { describe } from '@/lib/group-theory/catalogue';
import { times } from '@/lib/group-theory/finite';
import { between, combine, describeTurn, nearestTurn, solid, turnGroup, undo, type Mat3, type SolidName } from '@/lib/group-theory/solids';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, alpha, ease, shade, useStill } from '../shared/kit';
import { Space, TILTED } from '../shared/Space';
import { drawAxis, drawGround, drawSolid, drawWire } from '../shared/perspective';

const CHOICES: { value: SolidName; label: string }[] = [
  { value: 'cube', label: 'Cube' }, { value: 'tetrahedron', label: 'Tetrahedron' }, { value: 'octahedron', label: 'Octahedron' }, { value: 'dodecahedron', label: 'Dodecahedron' },
  { value: 'icosahedron', label: 'Icosahedron' }, { value: 'brick', label: 'Brick' }, { value: 'prism', label: 'Prism' }, { value: 'pyramid', label: 'Pyramid' },
];
const DEG = 180 / Math.PI;

const say = (name: SolidName, m: Mat3) => {
  const t = describeTurn(solid(name), m);
  if (!t.angle) return 'no turn at all';
  return `a turn of ${t.angle}° about a line through ${t.through === 'corner' ? 'a corner' : t.through === 'edge' ? 'the middle of an edge' : 'the middle of a face'}`;
};
const short = (name: SolidName, m: Mat3) => {
  const t = describeTurn(solid(name), m);
  return t.angle ? `${t.angle}° ${t.through}` : 'nothing';
};

/** Take hold of a solid, turn it until it fills its own outline again, and see which symmetry that was. */
export function SymmetryExplorer() {
  const [name, setName] = useState<SolidName>('cube');
  const { turns, group } = turnGroup(name);
  const s = solid(name);
  const [now, setNow] = useState(0);
  const [log, setLog] = useState<{ step: number; total: number }[]>([]);
  const [found, setFound] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [off, setOff] = useState<number | null>(null);
  const turnRef = useRef<Mat3>(TILTED);
  const glide = useRef<{ from: Mat3; to: Mat3; t: number } | null>(null);
  const still = useStill();
  const what = useMemo(() => describe(group), [group]);
  // Two turns can be told apart only if they are farther apart than twice this.
  const catchAngle = useMemo(() => Math.min(0.5, 0.45 * Math.min(...turns.slice(1).map((t) => nearestTurn([turns[0]], t).angle))), [turns]);

  const kinds = useMemo(() => {
    const out = new Map<string, number[]>();
    turns.forEach((t, i) => out.set(short(name, t), [...(out.get(short(name, t)) ?? []), i]));
    return [...out];
  }, [turns, name]);

  const go = (to: number) => {
    const target = combine(turns[to], TILTED);
    if (still) turnRef.current = target;
    else glide.current = { from: turnRef.current, to: target, t: 0 };
    setOff(null);
    if (to === now) return;
    setLog((l) => [...l, { step: times(group, group.inv[now], to), total: to }]);
    setFound((f) => new Set(f).add(to));
    setNow(to);
  };
  const reset = (next: SolidName = name) => {
    setName(next);
    setNow(0);
    setLog([]);
    setFound(new Set([0]));
    setOff(null);
    glide.current = null;
    turnRef.current = TILTED;
  };
  const release = () => {
    const near = nearestTurn(turns, combine(turnRef.current, undo(TILTED)));
    if (near.angle <= catchAngle) go(near.index);
    else setOff(near.angle);
  };
  const last = log.at(-1);
  const unseen = turns.findIndex((_, i) => !found.has(i));

  return (
    <DemoFrame>
      <Space
        label={`A ${name}. Drag it, or use the arrow keys, and let go when it fills its outline.`}
        height={430}
        turnRef={turnRef}
        hold
        touch="pinch-zoom"
        scale={0.36}
        frame={(dt) => {
          const g = glide.current;
          if (!g) return false;
          g.t = Math.min(1, g.t + dt / 0.45);
          turnRef.current = g.t >= 1 ? g.to : between(g.from, g.to, ease(g.t));
          if (g.t >= 1) glide.current = null;
          return true;
        }}
        onGrab={() => {
          glide.current = null;
          return null;
        }}
        onRelease={release}
        onKey={(k) => {
          if (k !== 'Enter' && k !== ' ') return false;
          release();
          return true;
        }}
        draw={(ctx, view) => {
          const near = nearestTurn(turns, combine(view.turn, undo(TILTED)));
          const close = near.angle <= catchAngle;
          drawGround(ctx, view, close ? INK.chosen : INK.idle, close ? 0.22 : 0.1);
          drawSolid(ctx, view, s, (f) => ({ colour: shade(f, s.faces.length), opacity: 0.94, text: String(f + 1) }), { panel: 0.1 });
          drawWire(ctx, { ...view, turn: TILTED }, s, close ? INK.chosen : alpha(INK.home, 0.55), { size: 1.06, width: close ? 2.4 : 1.4, dash: close ? [] : [5, 5] });
          if (last && !glide.current && near.angle < 0.02) {
            const { axis, angle } = describeTurn(s, turns[last.step]);
            if (angle) drawAxis(ctx, { ...view, turn: TILTED }, axis, alpha(INK.b, 0.9), 1.3);
          }
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Solid" options={CHOICES} value={name} onValueChange={(v) => reset(v)} />
        <DemoCallout>
          {off !== null ? (
            <>That is {Math.round(off * DEG)}° away from the nearest position that fills the outline. Keep turning.</>
          ) : last ? (
            <>
              You just did {say(name, turns[last.step])}. {log.length > 1 ? now === 0 ? <>All {log.length} moves together undo one another: the {name} is back where it began.</> : <>All {log.length} moves together come to {say(name, turns[now])}, a single turn.</> : <>The yellow line is its axis. Do another, and the two together will be a single turn as well.</>}
              {found.size === turns.length && <> You have now stood the {name} in all {turns.length} of its positions.</>}
            </>
          ) : (
            <>Drag the {name} until it fills the teal outline again, with different numbers showing, and let go. It will snap into place.</>
          )}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
          <div className="flex gap-6 sm:flex-col sm:gap-2">
            <DemoStat value={`${found.size} of ${turns.length}`} label="positions you have visited" />
            <DemoStat value={what} label="what this group is called" />
          </div>
          <div className="space-y-1.5" role="list" aria-label="Kinds of turn">
            {kinds.map(([kind, members]) => (
              <div key={kind} role="listitem" className="flex flex-wrap items-center gap-1">
                <span className="w-24 shrink-0 text-xs text-muted-foreground">{kind}</span>
                {members.map((i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Position ${i + 1}: ${kind}${found.has(i) ? ', visited' : ''}`}
                    aria-pressed={i === now}
                    onClick={() => go(i)}
                    className={`h-5 w-5 rounded-full border transition-colors ${i === now ? 'border-amber-500 bg-amber-400' : found.has(i) ? 'border-teal-500 bg-teal-500' : 'border-border bg-muted hover:border-teal-500'}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => unseen >= 0 && go(unseen)} disabled={unseen < 0} primary>Show me a new one</ActionButton>
          <ActionButton onClick={() => go(0)} disabled={now === 0 && off === null}>Back to the start</ActionButton>
          <ActionButton onClick={() => reset()}>Clear</ActionButton>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
