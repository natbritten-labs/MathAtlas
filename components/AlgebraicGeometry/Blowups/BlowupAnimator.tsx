'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { directions, resolve, type Stage } from '@/lib/algebraic-geometry/blowup';
import { poly, terms, text } from '@/lib/algebraic-geometry/poly';
import { qnum, qtext } from '@/lib/algebraic-geometry/rational';
import { MathText } from '@/components/shared/MathText';
import { capital, DemoCallout, INK, Key, label, Legend, useSimLoop, useStill, words } from '../shared/kit';
import { paintSorted, patch, Space, tube, type Item, type P3 } from '../shared/Space';

const CURVES = {
  loop: { name: 'Crossing', f: 'y^2 - x^2 - x^3' },
  cusp: { name: 'Cusp', f: 'y^2 - x^3' },
  touch: { name: 'Two that touch', f: 'y^2 - x^4 - x^5/2' },
  petals: { name: 'Three petals', f: '(x^2 + y^2)^2 - x^3 + 3x*y^2' },
  ramphoid: { name: 'Sharper cusp', f: 'y^2 - x^5' },
  lonely: { name: 'Lonely point', f: 'y^2 + x^2 - x^3' },
} as const;
type Id = keyof typeof CURVES;
const R = 1.3;
const TALL = 1.05;
const FLOOR = -1.75;
const FOOT: P3 = [0, 0, -0.36];
const [NA, NR] = [150, 130];

/** The curve on the strip: pairs (angle, distance) where f(r cos θ, r sin θ) = 0 once the line r = 0 is taken out. */
function onStrip(stage: Stage): [number, number, number, number][] {
  const m = stage.multiplicity;
  const list = terms(stage.curve).map((t) => ({ i: t.e[0], j: t.e[1], d: t.e[0] + t.e[1] - m, c: qnum(t.c) }));
  const angle = (k: number) => -Math.PI / 2 + ((k + 0.37) * Math.PI) / NA;
  const dist = (k: number) => -R + ((k + 0.31) * 2 * R) / NR;
  const rows = Array.from({ length: NA + 1 }, (_, a) => {
    const [c, s] = [Math.cos(angle(a)), Math.sin(angle(a))];
    const by = list.map((t) => ({ d: t.d, v: t.c * c ** t.i * s ** t.j }));
    return Array.from({ length: NR + 1 }, (__, k) => by.reduce((v, t) => v + t.v * dist(k) ** t.d, 0));
  });
  const out: [number, number, number, number][] = [];
  for (let a = 0; a < NA; a++) for (let k = 0; k < NR; k++) {
    const v = [rows[a][k], rows[a][k + 1], rows[a + 1][k + 1], rows[a + 1][k]];
    const at = [[a, k], [a, k + 1], [a + 1, k + 1], [a + 1, k]];
    const cuts: [number, number][] = [];
    for (let e = 0; e < 4; e++) {
      const [p, q] = [v[e], v[(e + 1) % 4]];
      if (p < 0 === q < 0) continue;
      const u = p / (p - q);
      const [A, B] = [at[e], at[(e + 1) % 4]];
      cuts.push([angle(A[0] + (B[0] - A[0]) * u), dist(A[1] + (B[1] - A[1]) * u)]);
    }
    for (let i = 0; i + 1 < cuts.length; i += 2) out.push([...cuts[i], ...cuts[i + 1]]);
  }
  return out;
}

/** One hue for each band of directions, the same on the ramp and on the plane below it. */
const tint = (u: number, light: boolean): [number, number, number] => {
  const k = light ? 1.15 : 0.95;
  return [k * (50 + 95 * u), k * (100 - 38 * u), k * (150 + 5 * u)];
};
const floor = (i: Item): Item => ({ ...i, depth: -9 });

export function BlowupAnimator() {
  const still = useStill();
  const [id, setId] = useState<Id>('loop');
  const [lift, setLift] = useState(100);
  const [run, setRun] = useState(false);
  const [path, setPath] = useState<number[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const root = useMemo(() => resolve(poly(CURVES[id].f, 'xy')), [id]);
  const stage = path.reduce((s, i) => s.children[i] ?? s, root);
  const segments = useMemo(() => onStrip(stage), [stage]);
  const meets = useMemo(() => directions(stage.curve), [stage]);
  useSimLoop((dt) => {
    const next = Math.min(100, lift + dt * 38);
    setLift(next);
    if (next >= 100) setRun(false);
  }, run, box);
  const h = lift / 100;
  const at = (r: number, a: number): P3 => [r * Math.cos(a), r * Math.sin(a), (TALL * h * 2 * a) / Math.PI];
  const next = stage.children.findIndex((c) => c.multiplicity > 1);
  const distinct = meets.real.length;
  const tangled = next >= 0;
  const pick = (v: Id) => {
    setId(v);
    setPath([]);
    setLift(still ? 100 : 0);
    setRun(!still);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Space
          size={1.85}
          centre={FOOT}
          start={{ yaw: -0.42, pitch: 0.36 }}
          className="aspect-square sm:aspect-[8/5]"
          deps={[segments, h, meets]}
          label={`${CURVES[id].name}: the curve drawn on a strip that is ${h < 0.02 ? 'still flat' : 'twisted up like a spiral ramp'}. It meets the new line at ${words(distinct, 'point')}.`}
          draw={(ctx, shot) => {
            const items: Item[] = [];
            const [na, nr] = [36, 8];
            for (let a = 0; a < na; a++) for (let k = 0; k < nr; k++) {
              const [a0, a1] = [-Math.PI / 2 + (a * Math.PI) / na, -Math.PI / 2 + ((a + 1) * Math.PI) / na];
              const [r0, r1] = [-R + (k * 2 * R) / nr, -R + ((k + 1) * 2 * R) / nr];
              items.push(patch(shot, [at(r0, a0), at(r1, a0), at(r1, a1), at(r0, a1)], tint((a + 0.5) / na, (a >> 2) % 2 === 1), 0.86));
            }
            // the plane itself, underneath, with the curve as it was
            for (let k = 0; k < 24; k++) {
              const [p, q] = [(k * Math.PI) / 12, ((k + 1) * Math.PI) / 12];
              items.push(floor(patch(shot, [[0, 0, FLOOR], [R * Math.cos(p), R * Math.sin(p), FLOOR], [R * Math.cos(q), R * Math.sin(q), FLOOR]], tint(((k + 6.5) % 12) / 12, (k >> 1) % 2 === 1), 0.4)));
            }
            const flat = (r: number, a: number): P3 => [r * Math.cos(a), r * Math.sin(a), FLOOR];
            for (const [a, r, b, s] of segments) if (Math.abs(r) + Math.abs(s) > 1e-9) items.push(...tube(shot, [flat(r, a), flat(s, b)], '#7c6cb8', 2).map(floor).map((i) => ({ ...i, depth: -8 })));
            const near = (list: Item[], by: number) => list.map((i) => ({ ...i, depth: i.depth + by }));
            for (const [a, r, b, s] of segments) items.push(...near(tube(shot, [at(r, a), at(s, b)], INK.curve, 3.6), 0.1));
            if (h > 0.01) {
              const line = Array.from({ length: 41 }, (_, i): P3 => at(0, -Math.PI / 2 + (i * Math.PI) / 40));
              items.push(...near(tube(shot, line, INK.other, 3), 0.06));
              for (const e of [-1, 1]) items.push(...near(tube(shot, [at(-R, (e * Math.PI) / 2), at(R, (e * Math.PI) / 2)], INK.infinite, 1.6), 0.02));
            }
            for (const d of meets.real) {
              const p = shot.at(at(0, Math.atan(d.value)));
              items.push({
                depth: 9,
                paint: (c) => {
                  c.beginPath();
                  c.arc(p[0], p[1], 6, 0, 7);
                  c.fillStyle = INK.found;
                  c.strokeStyle = INK.background;
                  c.lineWidth = 2;
                  c.fill();
                  c.stroke();
                  if (h > 0.45) label(c, d.slope ? `slope ${qtext(d.slope)}` : d.value === Infinity ? 'straight up' : `slope ${d.value.toFixed(2)}`, p[0] + 10, p[1] - 9, INK.found, 'left', 'bold 12px ui-sans-serif, system-ui, sans-serif');
                },
              });
            }
            paintSorted(ctx, items);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Curve" options={(Object.keys(CURVES) as Id[]).map((v) => ({ value: v, label: CURVES[v].name }))} value={id} onValueChange={pick} />
        <LabeledSlider label="Lift each point by its direction" value={Math.round(lift)} min={0} max={100} displayValue={`${Math.round(lift)}%`} onValueChange={(v) => { setRun(false); setLift(v); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (still) setLift(lift > 50 ? 0 : 100);
              else if (run) setRun(false);
              else {
                if (lift >= 100) setLift(0);
                setRun(true);
              }
            }}
          >
            {run ? 'Pause' : 'Lift off the plane'}
          </ActionButton>
          <ActionButton
            disabled={!tangled}
            onClick={() => {
              setPath([...path, next]);
              setLift(still ? 100 : 0);
              setRun(!still);
            }}
          >
            Blow up again
          </ActionButton>
          <ActionButton disabled={!path.length} onClick={() => { setPath(path.slice(0, -1)); setLift(100); }}>One step back</ActionButton>
        </div>
        <p className="overflow-x-auto whitespace-nowrap font-mono text-xs text-muted-foreground"><MathText>{`${path.length ? `after ${words(path.length, 'blow-up')}` : 'start'}: ${text(stage.curve, 'xy')} = 0`}</MathText></p>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={path.length + 1} label="blow-up number" />
          <DemoStat value={stage.multiplicity} label="branches through the point, counted" />
          <DemoStat value={distinct} label="real directions there" />
        </div>
        <Legend>
          <Key colour={INK.curve}>the curve</Key>
          <Key colour={INK.other}>the new line, one point for each direction</Key>
          <Key colour={INK.found} dot>where the curve meets it</Key>
          <Key colour="#7c6cb8">the curve in the plane below</Key>
          <Key colour={INK.infinite}>two edges that are really one</Key>
        </Legend>
        <DemoCallout>
          {h < 0.3 ? (
            <p><strong>{distinct ? 'Everything passes through one point.' : 'One point on its own.'}</strong> The plane is coloured in sectors, one for each band of directions. Lift each sector to its own height, and paths that arrive in different directions will no longer meet.</p>
          ) : !distinct ? (
            <p>
              <strong>The point has gone.</strong> The branches through it have the slopes i and −i, which are not real numbers. So they meet the new line at two complex points, and the real picture is left with nothing there. The rest of the curve is untouched.
            </p>
          ) : tangled ? (
            <p>
              <strong>Not smooth yet.</strong> The branches arrive in the same direction, so they are lifted to the same height and still meet. But they are less tangled than they were. Press “Blow up again” to treat the green point in the same way.
            </p>
          ) : (
            <p>
              <strong>Smooth{path.length ? ` after ${words(path.length + 1, 'blow-up')}` : ''}.</strong> {distinct > 1 ? `${capital(words(distinct, 'direction'))} gave ${words(distinct, 'point')} on the gold line, so the branches have come apart.` : 'There is one branch, and it now runs through the gold line without a corner.'} Away from the gold line, each point of the strip still sits over exactly one point of the plane.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
