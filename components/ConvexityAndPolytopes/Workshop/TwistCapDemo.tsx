'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { cornerOrbits, cornerTypes, rhombicuboctahedron, symmetries } from '@/lib/polytopes/solids';
import { cross, norm, sub } from '@/lib/polytopes/vec';
import { Callout, HUES, INK, LabeledSlider, plural, sideColour, useGlide } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

const [PLAIN, TWISTED] = [rhombicuboctahedron(0), rhombicuboctahedron(Math.PI / 4)];
const SIZE = norm(PLAIN.points[0]);
/** The fourteenth solid that is not: one cap turned by an eighth. */
export function TwistCapDemo() {
  const turn = useGlide(0, 1.2);
  const [kinds, setKinds] = useState(true);
  const angle = (turn.now * Math.PI) / 180;
  const done = turn.now < 0.01 ? PLAIN : turn.now > 44.99 ? TWISTED : null;
  const facts = useMemo(() => [PLAIN, TWISTED].map((m) => {
    const s = symmetries(m);
    const o = cornerOrbits(m);
    return { order: s.turns.length + s.flips.length, kind: o.map((v) => [...new Set(o)].indexOf(v)), many: new Set(o).size, types: new Set(cornerTypes(m)).size };
  }), []);
  const shape = useMemo<Shape3>(() => {
    if (done) {
      const f = facts[done === PLAIN ? 0 : 1];
      const s = solid(done, { corners: (i) => (kinds ? HUES[[2, 5, 6][f.kind[i]]] : INK.law), ball: 0.13, r: 0.03 });
      // z is up in the solid; y is up in the picture.
      return up(s);
    }
    const c = Math.cos(angle);
    const z = Math.sin(angle);
    const lift = 0.45 * Math.sin((turn.now / 45) * Math.PI);
    const above = (p: readonly number[]) => p[2] > 1.5;
    const s: Shape3 = { faces: [], rods: [] };
    for (const f of PLAIN.faces) {
      const loop = f.map((i) => PLAIN.points[i]);
      const n = cross(sub(loop[1], loop[0]), sub(loop[2], loop[0]));
      const cap = loop.some(above);
      if (norm(n) === 0) continue;
      const at = loop.map((p) => (cap ? [p[0] * c - p[1] * z, p[0] * z + p[1] * c, p[2] + lift] : [...p]));
      s.faces!.push({ loop: at, colour: sideColour(f.length) });
      at.forEach((p, i) => s.rods!.push({ from: p, to: at[(i + 1) % at.length], colour: '#0f172a', r: 0.03 }));
    }
    return up(s);
  }, [done, facts, kinds, angle, turn.now]);
  const f = done === TWISTED ? facts[1] : facts[0];
  return (
    <DemoFrame>
      <Scene3 label="A solid of 8 triangles and 18 squares, with a cap that turns" height={(w) => Math.min(470, Math.max(320, w * 0.62))} reach={SIZE * 1.12} shape={shape} />
      <DemoControls>
        <LabeledSlider label="Turn of the top cap" value={turn.now} min={0} max={45} step={0.5} displayValue={`${Math.round(turn.now)}°`} onValueChange={turn.set} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => turn.go(turn.now > 22 ? 0 : 45)}>{turn.now > 22 ? 'Turn it back' : 'Lift, turn, put back'}</ActionButton>
          <ToggleButton pressed={kinds} onPressedChange={setKinds} aria-label="Colour the corners by kind">Colour the corners by kind</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={done ? f.types : '—'} label="kinds of corner, judged close up" />
          <DemoStat value={done ? f.many : '—'} label="kinds, judged by the whole solid" />
          <DemoStat value={done ? f.order : '—'} label="symmetries" />
        </div>
        <Callout>
          {!done
            ? 'The cap is off. It can go back in eight positions, but only two of them give different solids.'
            : done === PLAIN
              ? `The rhombicuboctahedron. A triangle and three squares meet at each of its 24 corners, and any corner can be carried to any other by one of its ${f.order} symmetries.`
              : `The same 26 faces, and still a triangle and three squares at every corner. Yet only ${f.order} symmetries are left, and they cannot carry the ${HUEWORD[0]} corners to the ${HUEWORD[1]} ones: there are ${plural(f.many, 'kind')}. Close up you would never know.`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
const HUEWORD = ['yellow', 'orange'];
const up = (s: Shape3): Shape3 => {
  const t = (p: readonly number[]) => [p[0], p[2], -p[1]];
  return { faces: s.faces?.map((f) => ({ ...f, loop: f.loop.map(t) })), rods: s.rods?.map((r) => ({ ...r, from: t(r.from), to: t(r.to) })), balls: s.balls?.map((b) => ({ ...b, at: t(b.at) })) };
};
