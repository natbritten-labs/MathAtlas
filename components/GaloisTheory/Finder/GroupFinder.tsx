'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { abs, sub, type Complex } from '@/lib/complex/arithmetic';
import { deg, plain, rat, showP, showR, type Rat } from '@/lib/galois/exact';
import { findGroup, typeShares, type Finding } from '@/lib/galois/finder';
import { cycles, cycleType, isIdentity } from '@/lib/group-theory/perm';
import { arrow, bead, BOLD, Callout, disc, drawGrid, drawPerm, Examples, fade, gridStep, INK, Key, label, LabeledSlider, Legend, makeView, Pair, Panel, permText, PlayButtons, ring, ROOTS, roundRect, Row, Rows, SMALL, Stage, useRunning, usePoly, useSimLoop, type P2 } from '../shared/kit';

const PRESETS = ['x^5 - 5x + 12', 'x^5 - x - 1', 'x^5 + 20x + 16', 'x^5 + 15x + 12', 'x^5 + x^4 - 4x^3 - 3x^2 + 3x + 1', 'x^4 + 1', 'x^4 + 8x + 12', 'x^3 - 3x + 1', '(x^2 - 2)(x^3 - 2)'];
const check = (p: Rat[]) => { const g = findGroup(p); return 'error' in g ? g.error : null; };
const cut = (s: string) => { if (s.length <= 190) return s; const at = s.lastIndexOf(' ', 175); return `${s.slice(0, at)} …`; };
/** Pushes beads apart on the screen where roots lie close together. */
function spread(pts: P2[], r: number): P2[] {
  const out = pts.map(([x, y]): P2 => [x, y]);
  for (let k = 0; k < 40; k++) for (let i = 0; i < out.length; i++) for (let j = 0; j < i; j++) {
    const [dx, dy] = [out[i][0] - out[j][0], out[i][1] - out[j][1]];
    const d = Math.hypot(dx, dy) || 1;
    if (d >= 2 * r) continue;
    const s = (2 * r - d) / 2 / d;
    out[i][0] += dx * s; out[i][1] += (dy || 1) * s; out[j][0] -= dx * s; out[j][1] -= (dy || 1) * s;
  }
  return out;
}
export function GroupFinder() {
  const poly = usePoly(PRESETS[0], 5, useCallback(check, []));
  const g = useMemo(() => findGroup(poly.p) as Finding, [poly.p]);
  const [k, setK] = useState(4);
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const members = useMemo(() => [...g.perms].sort((a, b) => Number(!isIdentity(a)) - Number(!isIdentity(b)) || cycleType(a).join().localeCompare(cycleType(b).join()) || a.join().localeCompare(b.join())), [g]);
  const at = Math.min(k, members.length - 1);
  useSimLoop((dt) => { clock.current += dt; if (clock.current > 0.9) { clock.current = 0; setK((v) => (Math.min(v, members.length - 1) + 1) % members.length); } }, running, box);
  const p = members[at];
  const mid = g.roots.reduce((s, z) => ({ re: s.re + z.re / g.roots.length, im: s.im + z.im / g.roots.length }), { re: 0, im: 0 } as Complex);
  const far = 1.3 * Math.max(0.3, ...g.roots.map((z) => abs(sub(z, mid))));
  const solvable = g.order !== 60 && g.order !== 120;
  const lines = g.steps.length + 1;
  const shares = typeShares(g.perms);
  const repeated = g.degree < deg(poly.p);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The roots, and one member of the group">
            <Stage height={(w) => Math.min(380, w)} label={`The ${g.degree} roots. The chosen member does ${permText(p)}.`} draw={(ctx, w, h) => {
              const v = makeView(w, h, far, mid.re, mid.im);
              drawGrid(ctx, v, { step: gridStep(far) });
              const pts = spread(g.roots.map((z): P2 => [v.X(z.re), v.Y(z.im)]), 13);
              drawPerm(ctx, pts, p, { gap: 14 });
              pts.forEach(([x, y], i) => { if (p[i] === i) ring(ctx, x, y, 15, ROOTS[i], 1.5); bead(ctx, x, y, i); });
            }} />
          </Panel>
          <Panel title="The way down from every order to the group">
            <Stage height={(w) => Math.min(380, w)} label={`From ${g.steps[0]?.from ?? g.name} down to ${g.name}`} draw={(ctx, w, h) => {
              const same = g.steps.length > 0 && g.steps[g.steps.length - 1].from === g.name;
              const rowH = Math.min(92, (h - 34) / Math.max(1, lines - Number(same)));
              const boxAt = (text: string, x: number, y: number, wide: number, colour: string, solid: boolean) => {
                roundRect(ctx, x, y - 14, wide, 28, 7);
                ctx.fillStyle = solid ? fade(colour, 0.25) : 'rgba(10, 10, 26, 0.6)';
                ctx.fill();
                ctx.strokeStyle = colour;
                ctx.lineWidth = 1.5;
                ctx.stroke();
                label(ctx, plain(text), x + wide / 2, y, solid ? '#ffffff' : INK.dim, 'center', BOLD);
              };
              const gap = Math.min(74, (w - 16) / 5);
              const wide = gap - 8;
              // One dot for every shuffle that is still possible.
              const dots = (count: number, x: number, y: number) => {
                const deep = Math.max(3, Math.floor(Math.min(rowH - 16, 64) / 7));
                if (x + 7 * Math.ceil(count / deep) > w - 4) return;
                for (let q = 0; q < count; q++) disc(ctx, x + 7 * Math.floor(q / deep), y - 11 + 7 * (q % deep), 2.2, fade(INK.two, 0.85));
              };
              g.steps.forEach((s, i) => {
                dots(s.order, 16 + gap * (Math.min(4, s.trials.length) + 1), 22 + i * rowH);
                const y = 22 + i * rowH;
                const size = rowH > 52;
                if (i + 1 < lines - Number(same)) arrow(ctx, 8 + wide / 2, y + (size ? 36 : 16), 8 + wide / 2, y + rowH - 17, INK.good, 2, 7);
                if (size) label(ctx, `${s.order} members`, 8 + wide / 2, y + 25, INK.dim, 'center', SMALL);
                boxAt(`${s.from}`, 8, y, wide, INK.two, true);
                s.trials.slice(0, 4).forEach((t, j) => boxAt(`${t.hit === null ? '✗' : '✓'} ${t.name}`, 8 + gap * (j + 1), y, wide, t.hit === null ? INK.bad : INK.good, false));
              });
              const y = 22 + g.steps.length * rowH;
              const wideName = Math.min(w - 16, Math.max(wide, 9 * plain(g.name).length + 24));
              if (!same) { boxAt(g.name, 8, y, wideName, INK.two, true); dots(g.order, 24 + wideName, y); }
              label(ctx, 'each row: a group, the smaller ones tried, a dot for each shuffle left', 10, h - 11, INK.dim, 'left', SMALL);
            }} />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key colour={ROOTS[0]}>arrows: this root goes to that place</Key>
        <Key colour={INK.good}>✓ the group lies inside it</Key>
        <Key colour={INK.bad}>✗ it does not</Key>
      </Legend>
      <DemoControls>
        {poly.field('A polynomial up to degree 5, with whole numbers or fractions')}
        <Examples items={PRESETS} onPick={(v) => { poly.set(v); setK(1); }} />
        <Callout>
          The group is <strong>{g.name}</strong>{g.order > 1 ? `, with ${g.order} members` : ''}. {repeated ? 'Some roots are repeated, and each is shown once. ' : ''}{g.factors.length > 1 ? `${repeated ? 'What is left' : 'The polynomial'} splits over the fractions into ${g.factors.map((f) => `(${showP(f)})`).join('')}, and no member carries a root from one piece to another. ` : g.degree > 1 ? `${repeated ? `Without repeats the polynomial is ${showP(g.factors[0])}, which does not split over the fractions` : 'The polynomial does not split over the fractions'}, so every root can be carried to every other. ` : ''}
          {solvable ? 'The group is solvable, so the roots can be written with root signs.' : <>The group is not solvable, so <strong>no root of {g.factors.length > 1 ? 'the large piece' : 'this equation'} can be written with root signs</strong>.</>}
        </Callout>
        <LabeledSlider label="Member of the group" value={at + 1} displayValue={`${at + 1} of ${members.length}: ${permText(p)}`} min={1} max={Math.max(2, members.length)} onValueChange={(v) => { setRunning(false); setK(Math.min(v, members.length) - 1); }} aria-label="Member of the group" />
        {members.length > 1 ? <PlayButtons running={running} onToggle={() => setRunning(!running)} /> : null}
        <Rows>
          <Row name="Cycle types">{shares.map((s) => `${s.type}: ${s.count}`).join(', ')}</Row>
          <Row name={repeated ? 'Discriminant without repeats' : 'Discriminant'}>{cut(showR(g.discriminant))}</Row>
          {g.steps.flatMap((s, i) => s.trials.map((t, j) => (
            <Row key={`${i}.${j}`} name={`Inside ${t.name}?`} tone={t.hit === null ? 'bad' : 'good'}>
              {t.kind === 'square'
                ? t.hit === null ? 'No. The discriminant is not a square, so some member swaps an odd number of times.' : 'Yes. The discriminant is a square, so every member is even.'
                : <>{t.hit === null ? 'No' : 'Yes'}. {t.index === 1 ? '' : <>The test polynomial {cut(showP(t.resolvent.map((c) => rat(c)), 'y'))} {t.hit === null ? 'has no whole number as a root' : `has the root ${cut(String(t.hit).replace('-', '−'))}`}.</>}</>}
            </Row>
          )))}
        </Rows>
        <DemoNote>
          The roots are found to hundreds of places, and every coefficient of a test polynomial is a whole number, so rounding cannot go wrong. A root of the test is then checked in whole numbers. The answers are proofs, not guesses. {cycles(p).length ? '' : 'Every group has a member that moves nothing.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
