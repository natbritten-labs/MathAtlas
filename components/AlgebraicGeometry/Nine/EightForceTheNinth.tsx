'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { compile } from '@/lib/algebraic-geometry/poly';
import { asNumbers, ninthPoint, type Spot } from '@/lib/algebraic-geometry/ninePoints';
import { q, qnum } from '@/lib/algebraic-geometry/rational';
import { clamp, DemoCallout, fmt, INK, Key, Legend, useSimLoop, useStill } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';
import { inkLevel } from '../shared/level';

type P = [number, number];
/** Positions in tenths, so that all the arithmetic is exact. */
const SETS: Record<string, P[]> = {
  Scattered: [[-22, 6], [-9, 16], [8, 13], [21, 4], [15, -10], [2, -16], [-14, -11], [1, 1]],
  'A grid, less one': [[-12, -12], [0, -12], [12, -12], [-12, 0], [0, 0], [12, 0], [-12, 12], [0, 12]],
  'Four on a line': [[-21, 5], [-7, 5], [7, 5], [21, 5], [-14, -9], [3, -14], [16, -6], [-2, 17]],
  'Seven on a conic': [[15, 0], [-15, 0], [0, 15], [0, -15], [9, 12], [-9, 12], [12, -9], [-3, 2]],
};
const NAMES = Object.keys(SETS);

export function EightForceTheNinth() {
  const still = useStill();
  const [pts, setPts] = useState<P[]>(SETS[NAMES[0]]);
  const [t, setT] = useState(35);
  const [run, setRun] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const found = useMemo(() => ninthPoint(pts.map(([x, y]): Spot => [q(x, 10), q(y, 10)])), [pts]);
  const two = useMemo(() => {
    const [f, g] = found.pencil;
    const size = (p: typeof f) => Math.max(...asNumbers(p).map(Math.abs));
    const [a, b] = [compile(f), compile(g)];
    const [sa, sb] = [size(f), size(g)];
    return { a: (x: number, y: number) => a(x, y) / sa, b: (x: number, y: number) => b(x, y) / sb };
  }, [found]);
  useSimLoop((dt) => setT((v) => (v + dt * 14) % 180), run, box);
  const { ninth } = found;
  const nine: P | null = ninth.kind === 'point' ? [qnum(ninth.at[0]), qnum(ninth.at[1])] : null;
  const outside = nine && (Math.abs(nine[0]) > 4.6 || Math.abs(nine[1]) > 2.9);
  const doubled = nine && pts.some((p) => Math.hypot(p[0] / 10 - nine[0], p[1] / 10 - nine[1]) < 1e-9);
  return (
    <DemoFrame>
      <div ref={box}>
        <Plane
          window={{ cx: 0, cy: 0, span: 2.9 }}
          label={nine ? `Cubics through eight points. They all pass through a ninth at ${nine[0].toFixed(2)}, ${nine[1].toFixed(2)}.` : 'Cubics through eight points'}
          deps={[two, t, nine?.[0], nine?.[1]]}
          handles={pts.map((p, i) => ({ id: `${i}`, x: p[0] / 10, y: p[1] / 10, label: `Point ${i + 1}`, colour: INK.other }))}
          onMove={(id, x, y) => setPts((s) => s.map((p, i) => (i === +id ? [clamp(Math.round(x * 10), -60, 60), clamp(Math.round(y * 10), -40, 40)] : p)))}
          draw={(ctx, f) => {
            if (ninth.kind !== 'loose') {
              const member = (deg: number) => {
                const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
                return (x: number, y: number) => c * two.a(x, y) + s * two.b(x, y);
              };
              for (let k = 0; k < 6; k++) inkLevel(ctx, f, member(k * 30), INK.curve, { width: 1, alpha: 0.3, cell: 7 });
              inkLevel(ctx, f, member(t), INK.curve, { width: 2.8, cell: 4 });
            }
            if (nine) {
              mark(ctx, f.x(nine[0]), f.y(nine[1]), 'disc', INK.found, 9);
              mark(ctx, f.x(nine[0]), f.y(nine[1]), 'ring', '#ffffff', 11);
            }
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {NAMES.map((n) => <ActionButton key={n} onClick={() => setPts(SETS[n])}>{n}</ActionButton>)}
        </div>
        <LabeledSlider label="Which cubic through the eight points" value={Math.round(t) % 180} min={0} max={179} displayValue={`${Math.round(t) % 180} of 180`} onValueChange={(v) => { setRun(false); setT(v); }} />
        {!still && <ActionButton primary onClick={() => setRun((r) => !r)}>{run ? 'Stop' : 'Run through all of them'}</ActionButton>}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={nine ? `${fmt(nine[0], 3)}, ${fmt(nine[1], 3)}` : ninth.kind === 'infinity' ? 'at infinity' : 'none'} label="the ninth point" />
          <DemoStat value={found.pencil.length} label="independent cubics through the eight points" />
        </div>
        <Legend>
          <Key colour={INK.other} dot>your eight points</Key>
          <Key colour={INK.found} dot>the ninth, ringed in white</Key>
          <Key colour={INK.curve}>cubics through the eight</Key>
        </Legend>
        <DemoCallout>
          {ninth.kind === 'loose' ? (
            <p><strong>Too much freedom.</strong> These eight points are in such a special position that they give fewer than eight separate conditions. More than one family of cubics passes through them, so no ninth point is forced. It happens when two points coincide, when five are on a line, or when all eight are on a conic.</p>
          ) : ninth.kind === 'shared' ? (
            <p><strong>A whole piece in common.</strong> Four points on a line already use up the three meetings a cubic is allowed with it, so every cubic here contains the line. Seven points on a conic do the same. The cubics share infinitely many points, and Bézout’s count does not apply.</p>
          ) : ninth.kind === 'infinity' ? (
            <p><strong>The ninth point is at infinity.</strong> All the cubics run off in one common direction. Move any point a little and the ninth comes back into the plane.</p>
          ) : (
            <p>
              <strong>{doubled ? 'The ninth is one of your eight.' : outside ? 'The ninth point is out of the picture.' : 'You chose eight. The ninth chose itself.'}</strong> {doubled ? 'All the cubics touch one another there.' : 'Every cubic through your points goes through the green one too.'} Its position is worked out in exact fractions, from the sum of the nine roots of one equation. {outside && 'Move a point to bring it back.'}
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
