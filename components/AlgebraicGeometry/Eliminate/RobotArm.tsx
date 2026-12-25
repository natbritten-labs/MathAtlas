'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { byOrder, dimension, groebner, isOne } from '@/lib/algebraic-geometry/groebner';
import { armEquations, rat } from '@/lib/algebraic-geometry/mechanisms';
import { coefficient, compile, degreeIn, terms, text } from '@/lib/algebraic-geometry/poly';
import { q, qadd, qdiv, qmul, qneg, qnum, Q1 } from '@/lib/algebraic-geometry/rational';
import { DemoCallout, INK, Key, Legend, polyline, disc } from '../shared/kit';
import { Plane } from '../shared/Plane';

type Pt = [number, number];
export function RobotArm() {
  const [a, setA] = useState(1.4);
  const [b, setB] = useState(1.1);
  const [hand, setHand] = useState<Pt>([1.5, 1.4]);
  const [turn, setTurn] = useState(4); // hand direction: tan of half the angle, in tenths
  const [pick, setPick] = useState(0);
  const LAST = 0.6;
  // a direction with fractions for its sine and cosine
  const m = useMemo(() => {
    const t = q(turn, 10);
    const d = qadd(Q1, qmul(t, t));
    const [cos, sin] = [qdiv(qadd(Q1, qneg(qmul(t, t))), d), qdiv(qmul(q(2), t), d)];
    const wrist = [qadd(rat(hand[0], 20), qneg(qmul(rat(LAST), cos))), qadd(rat(hand[1], 20), qneg(qmul(rat(LAST), sin)))] as const;
    const eqs = armEquations(rat(a, 20), rat(b, 20), ...wrist);
    const { basis } = groebner(eqs, 'lex');
    const last = basis.find((p) => degreeIn(p, 0) === 0 && terms(p).length > 0);
    const other = basis.find((p) => degreeIn(p, 0) === 1);
    let elbows: Pt[] = [];
    let disc2 = NaN;
    if (!isOne(basis) && dimension(basis, 'lex') === 0) {
      const W = wrist.map(qnum);
      if (last && other) {
        const [c0, c1, c2] = [0, 1, 2].map((k) => qnum(coefficient(last, [0, k])));
        disc2 = c1 * c1 - 4 * c2 * c0;
        const o = compile(other);
        const vs = disc2 < -1e-12 ? [] : disc2 < 1e-12 ? [-c1 / (2 * c2)] : [(-c1 + Math.sqrt(disc2)) / (2 * c2), (-c1 - Math.sqrt(disc2)) / (2 * c2)];
        elbows = vs.map((v) => [-o(0, v) / (o(1, v) - o(0, v)), v]);
      } else {
        // the wrist is level with the shoulder: u is fixed and v is ± a root
        const u = (a * a - b * b + W[0] ** 2) / (2 * W[0]);
        disc2 = a * a - u * u;
        elbows = disc2 < -1e-12 ? [] : disc2 < 1e-12 ? [[u, 0]] : [[u, Math.sqrt(disc2)], [u, -Math.sqrt(disc2)]];
      }
    }
    return { basis, elbows, wrist: wrist.map(qnum) as Pt, free: dimension(basis, 'lex') === 1, dir: [qnum(cos), qnum(sin)] as Pt, disc: disc2 };
  }, [a, b, hand, turn]);
  const chosen = m.elbows[Math.min(pick, m.elbows.length - 1)];
  const degrees = (v: number) => `${Math.round((v * 180) / Math.PI)}°`;
  return (
    <DemoFrame>
      <Plane
        window={{ cx: 0.4, cy: 0.5, span: 2.7 }}
        label={`A robot arm with ${m.elbows.length} ways to reach the target`}
        deps={[m, pick, hand]}
        draw={(ctx, f) => {
          const P = ([x, y]: Pt): Pt => [f.x(x), f.y(y)];
          const w = P(m.wrist);
          // where the wrist can be
          ctx.fillStyle = 'rgba(167, 139, 250, 0.07)';
          ctx.beginPath();
          ctx.arc(f.x(0), f.y(0), (a + b) * f.unit, 0, 7);
          ctx.closePath();
          ctx.moveTo(f.x(Math.abs(a - b)), f.y(0));
          ctx.arc(f.x(0), f.y(0), Math.abs(a - b) * f.unit, 0, 7, true);
          ctx.fill();
          for (const [c, r] of [[[0, 0] as Pt, a], [m.wrist, b]] as const) {
            ctx.strokeStyle = INK.guide;
            ctx.setLineDash([4, 5]);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(f.x(c[0]), f.y(c[1]), r * f.unit, 0, 7);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          const arm = (e: Pt, main: boolean) => {
            const pts = [P([0, 0]), P(e), w, P(hand)];
            polyline(ctx, pts, main ? 'rgba(167, 139, 250, 0.95)' : 'rgba(251, 191, 36, 0.5)', main ? 13 : 5);
            for (const p of pts.slice(0, 3)) {
              disc(ctx, p[0], p[1], main ? 8 : 5, '#0a0a1a');
              disc(ctx, p[0], p[1], main ? 5 : 3, main ? '#e2e8f0' : INK.other);
            }
          };
          m.elbows.forEach((e) => e !== chosen && arm(e, false));
          if (chosen) arm(chosen, true);
          else {
            polyline(ctx, [w, P(hand)], INK.singular, 6);
            disc(ctx, w[0], w[1], 5, INK.singular);
          }
          ctx.fillStyle = '#64748b';
          ctx.fillRect(f.x(0) - 16, f.y(0) + 6, 32, 9);
        }}
        handles={[{ id: 'h', x: hand[0], y: hand[1], label: 'Target for the hand', colour: INK.found }]}
        onMove={(_, x, y) => setHand([Math.round(x * 20) / 20, Math.round(y * 20) / 20])}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Upper arm" value={a} min={0.4} max={2} step={0.05} displayValue={a.toFixed(2)} onValueChange={setA} />
          <LabeledSlider label="Forearm" value={b} min={0.4} max={2} step={0.05} displayValue={b.toFixed(2)} onValueChange={setB} />
          <LabeledSlider label="Direction of the hand" value={turn} min={-30} max={30} displayValue={degrees(2 * Math.atan(turn / 10)).replace('-', '−')} onValueChange={setTurn} />
        </div>
        {m.elbows.length === 2 && <OptionGroup aria-label="Which solution to use" options={[{ value: 0, label: 'Elbow one way' }, { value: 1, label: 'Elbow the other way' }]} value={pick} onValueChange={setPick} />}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={m.free ? '∞' : m.elbows.length} label="real positions for the elbow" />
          <DemoStat value={chosen ? degrees(Math.atan2(chosen[1], chosen[0])).replace('-', '−') : '—'} label="angle at the shoulder" />
          <DemoStat value={chosen ? degrees(turnBetween(chosen, m.wrist)).replace('-', '−') : '—'} label="bend at the elbow" />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">The solved equations for the elbow (x, y), worked out afresh for this target</p>
          <ul className="max-h-28 space-y-1 overflow-auto rounded-md border p-2 font-mono text-xs">
            {m.basis.map((p, i) => <li key={i}><MathText>{`${text(p, 'xy', { order: byOrder('lex') })} = 0`}</MathText></li>)}
          </ul>
        </div>
        <Legend>
          <Key colour={INK.curve}>the arm</Key>
          <Key colour={INK.other}>its other solution</Key>
          <Key colour={INK.guide} dashed>circles the elbow must be on</Key>
          <Key colour={INK.found} dot>target to drag</Key>
        </Legend>
        <DemoCallout>
          {m.free ? (
            <p><strong>Infinitely many.</strong> The wrist is folded back onto the shoulder and the two links have equal length, so the elbow can swing right round.</p>
          ) : m.elbows.length === 2 ? (
            <p><strong>Two ways to reach it.</strong> The basis has a polynomial in y alone, of degree two. Each of its roots gives one position of the elbow. The robot can pick the one that misses the furniture.</p>
          ) : m.elbows.length === 1 ? (
            <p><strong>One way, with the arm straight.</strong> The two solutions have merged. In this position the hand cannot move further out, however hard the motors push: engineers call it a singular position.</p>
          ) : (
            <p><strong>Out of reach.</strong> The equations still have two solutions, but they are complex numbers, and no joint can bend to those.</p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
const turnBetween = (e: Pt, w: Pt) => {
  const [x, y] = [w[0] - e[0], w[1] - e[1]];
  return Math.atan2(e[0] * y - e[1] * x, e[0] * x + e[1] * y);
};
