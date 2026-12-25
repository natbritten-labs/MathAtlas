'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { singularLink, type SingularLink } from '@/lib/algebraic-geometry/singularLink';
import { multiplicity } from '@/lib/algebraic-geometry/blowup';
import { degree } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, Examples, INK, Key, label, Legend, PIECES, PolyInput, usePoly, useSimLoop, words } from '../shared/kit';
import { paintSorted, Space, tube, type Item, type P3 } from '../shared/Space';
import { hasRepeats, REPEATED, useCurve } from '../shared/curves';

const LIST = [
  { name: 'Cusp', value: 'y^2 - x^3', knot: 'This one is the trefoil, the simplest knot of all.' },
  { name: 'Crossing', value: 'y^2 - x^2 - x^3', knot: 'Two rings, linked once: the Hopf link.' },
  { name: 'Sharper cusp', value: 'y^2 - x^5', knot: 'This is the knot with five crossings that winds twice one way and five times the other.' },
  { name: 'Beak', value: 'y^3 - x^4', knot: 'This knot winds three times one way and four times the other.' },
  { name: 'Two that touch', value: 'y^2 - x^4', knot: 'Two rings again, but now linked twice.' },
  { name: 'Three petals', value: '(x^2 + y^2)^2 - x^3 + 3x*y^2', knot: 'Three rings, each linked once with each of the others.' },
  { name: 'Knot round a knot', value: '(y^2 - x^3)^2 - 4x^5*y - x^7', knot: 'This is a cable: a thinner knot that follows a trefoil twice round.' },
];
const BIG = 1.75;
/** Where the strand at height y over direction φ sits: on a solid ring in ordinary space. */
const place = (phi: number, re: number, im: number, k: number): P3 => [(BIG + k * re) * Math.cos(phi), (BIG + k * re) * Math.sin(phi), k * im];

function strandsOf(l: SingularLink, k: number): P3[][] {
  const n = l.y.length - 1;
  return l.components.map((c) => c.flatMap((i) => l.y.slice(0, n).map((row, s) => place((2 * Math.PI * s) / n, row[i].re, row[i].im, k))));
}

export function KnotAtThePoint() {
  const state = usePoly(LIST[0].value, 'xy', { maxDegree: 8, check: (p) => (degree(p) < 1 ? 'Type an equation with x or y in it.' : multiplicity(p) < 1 ? 'This curve misses the point (0, 0). Remove the constant term.' : null) });
  const { c } = useCurve(state.poly);
  const link = useMemo(() => (c ? singularLink(c.reduced) : null), [c]);
  const k = link ? 0.72 / (link.size || 1) : 1;
  const loops = useMemo(() => (link ? strandsOf(link, k) : []), [link, k]);
  const [turn, setTurn] = useState(40);
  const [run, setRun] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setTurn((t) => (t + dt * 40) % 360), run, box);
  const known = LIST.find((e) => e.value === state.text);
  const pairs = link ? link.linking.flatMap((r, i) => r.slice(i + 1)) : [];
  const m = link?.y[0].length ?? 0;
  const smooth = link?.milnor === 0;
  return (
    <DemoFrame>
      <div ref={box}>
        <Space
          size={2.65}
          start={{ yaw: 0.3, pitch: 1.38 }}
          className="aspect-square sm:aspect-[8/5]"
          deps={[loops, turn]}
          label={link ? `${words(link.components.length, 'closed loop')} in space, the trace of the curve round its point.` : 'No picture for this curve.'}
          draw={(ctx, shot) => {
            if (!link) return;
            const items: Item[] = loops.flatMap((p, i) => tube(shot, p, PIECES[i % PIECES.length], 7, true));
            const phi = (turn * Math.PI) / 180;
            const n = link.y.length - 1;
            const row = link.y[Math.round((turn / 360) * n) % n];
            const ring = Array.from({ length: 49 }, (_, i): P3 => place(phi, Math.cos((i * Math.PI) / 24), Math.sin((i * Math.PI) / 24), 0.86));
            items.push(...tube(shot, ring, 'rgba(226, 232, 240, 0.55)', 1.4));
            paintSorted(ctx, items);
            for (const y of row) {
              const p = shot.at(place(phi, y.re, y.im, k));
              ctx.beginPath();
              ctx.arc(p[0], p[1], 5, 0, 7);
              ctx.fillStyle = '#ffffff';
              ctx.strokeStyle = INK.background;
              ctx.lineWidth = 2;
              ctx.fill();
              ctx.stroke();
            }
            const t = shot.at(place(phi, 1.1, 0, 1));
            label(ctx, 'one x', t[0], t[1], INK.text, 'center', '12px ui-sans-serif, system-ui, sans-serif');
          }}
        />
      </div>
      <DemoControls>
        <PolyInput state={state} label="Equation of the curve" />
        <Examples items={LIST} onPick={state.setText} />
        <LabeledSlider label="Direction of x, going once round zero" value={Math.round(turn) % 360} min={0} max={359} displayValue={`${Math.round(turn) % 360}°`} onValueChange={(v) => { setRun(false); setTurn(v); }} />
        <ActionButton primary onClick={() => setRun((r) => !r)}>{run ? 'Stop' : 'Carry x round zero'}</ActionButton>
        {link && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={m} label={m === 1 ? 'value of y for each x' : 'values of y for each x'} />
            <DemoStat value={link.components.length} label={link.components.length === 1 ? 'closed loop' : 'closed loops'} />
            <DemoStat value={pairs.length ? [...new Set(pairs)].join(', ') : '—'} label="linking number of a pair" />
            <DemoStat value={link.milnor} label="Milnor number" />
          </div>
        )}
        <Legend>
          {loops.slice(0, 5).map((_, i) => <Key key={i} colour={PIECES[i]}>{loops.length > 1 ? `branch ${i + 1}` : 'the branch'}</Key>)}
          <Key colour="#ffffff" dot>the values of y for one x</Key>
        </Legend>
        <DemoCallout>
          {!link ? (
            <p>The branches of this curve could not be followed safely round the point, so no knot is drawn.</p>
          ) : smooth ? (
            <p><strong>A plain unknotted ring.</strong> The curve is smooth at (0, 0), and near a smooth point a complex curve is just a flat disc. Its edge is an ordinary circle.</p>
          ) : (
            <>
              <p>
                <strong>{link.components.length === 1 ? 'One loop, so one branch.' : `${words(link.components.length, 'loop')[0].toUpperCase()}${words(link.components.length, 'loop').slice(1)}, one for each branch.`}</strong> {known?.knot}
              </p>
              <p className="mt-2">
                Take x once round zero. The {words(m, 'value')} of y {m === 1 ? 'moves' : 'move'} about without touching, and {link.components.length === m ? 'each comes home to its own place.' : 'some come home to each other’s places. That is why there are fewer loops than values.'} Bend the curve slightly and it becomes smooth near the point, with {words(link.milnor, 'independent loop')} on it: the Milnor number.
              </p>
            </>
          )}
          {hasRepeats(state.poly, c) && <p className="mt-2">{REPEATED}</p>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
