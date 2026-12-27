'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs } from '@/lib/complex/arithmetic';
import { allTrees, grow, passport, prune, SEED, treeKey, treeOf, trueShape, type Shape, type Tree } from '@/lib/galois/dessins';
import { Callout, disc, fade, INK, Key, label, Legend, Panel, polyline, ring, Row, Rows, Stage, type P2 } from '../shared/kit';

const MOST = 7;
const START: Tree = [[0, true], [0, true], [1, false], [2, false], [2, false]].reduce<Tree>((t, [e, b]) => grow(t, e as number, b as boolean), SEED);
const chain = (n: number) => { let t = SEED; for (let i = 1; i < n; i++) { const leaf = [...Array(t.n).keys()].find((e) => (i % 2 ? t.black : t.white)[e] === e && (t.n === 1 || (i % 2 ? t.white : t.black)[e] !== e)) ?? 0; t = grow(t, leaf, i % 2 === 1); } return t; };
const star = (n: number) => { let t = SEED; for (let i = 1; i < n; i++) t = grow(t, i - 1, true); return t; };
const PLANTS: [string, Tree][] = [['One edge', SEED], ['A star', star(6)], ['A path', chain(6)], ['A bushy one', START]];
function frame(s: Shape, w: number, h: number, pad: number) {
  const all = s.paths.flat();
  const [x0, x1] = [Math.min(...all.map((z) => z.re)), Math.max(...all.map((z) => z.re))];
  const [y0, y1] = [Math.min(...all.map((z) => z.im)), Math.max(...all.map((z) => z.im))];
  const k = Math.min((w - 2 * pad) / Math.max(1e-6, x1 - x0), (h - 2 * pad) / Math.max(1e-6, y1 - y0));
  return { k, X: (x: number) => w / 2 + (x - (x0 + x1) / 2) * k, Y: (y: number) => h / 2 - (y - (y0 + y1) / 2) * k };
}
function drawTree(ctx: CanvasRenderingContext2D, s: Shape, w: number, h: number, pad: number, r: number, ox = 0, oy = 0) {
  const f = frame(s, w, h, pad);
  s.paths.forEach((p) => polyline(ctx, p.map((z): P2 => [ox + f.X(z.re), oy + f.Y(z.im)]), fade(INK.one, 0.9), r > 5 ? 3 : 1.8));
  s.black.forEach((v) => { disc(ctx, ox + f.X(v.at.re), oy + f.Y(v.at.im), r, INK.background); ring(ctx, ox + f.X(v.at.re), oy + f.Y(v.at.im), r - 1, INK.two, r > 5 ? 3 : 1.8); });
  s.white.forEach((v) => disc(ctx, ox + f.X(v.at.re), oy + f.Y(v.at.im), r, INK.exact));
}
export function DessinBuilder() {
  const [tree, setTree] = useState<Tree>(START);
  const [mode, setMode] = useState<'grow' | 'cut'>('grow');
  const [family, setFamily] = useState(false);
  const s = useMemo(() => trueShape(tree) ?? trueShape(START)!, [tree]);
  // The tree with its edges numbered as in the picture.
  const T = useMemo(() => treeOf(s), [s]);
  const kin = useMemo(() => { const p = passport(T); return allTrees(T.n).filter((t) => passport(t) === p); }, [T]);
  const shapes = useMemo(() => (family ? kin.map((t) => trueShape(t)) : []), [family, kin]);
  const me = treeKey(T);
  const press = (x: number, y: number, w: number, h: number) => {
    const f = frame(s, w, h, 46);
    const all = [...s.black.map((v) => ({ v, b: true })), ...s.white.map((v) => ({ v, b: false }))];
    const near = all.reduce((a, c) => (Math.hypot(f.X(c.v.at.re) - x, f.Y(c.v.at.im) - y) < Math.hypot(f.X(a.v.at.re) - x, f.Y(a.v.at.im) - y) ? c : a));
    if (Math.hypot(f.X(near.v.at.re) - x, f.Y(near.v.at.im) - y) > 60) return;
    if (mode === 'cut') { if (near.v.edges.length === 1) { const c = prune(T, near.v.edges[0]); if (c) setTree(c); } return; }
    if (T.n >= MOST) return;
    // The new edge goes into the gap that was tapped.
    const tap = Math.atan2(f.Y(near.v.at.im) - y, x - f.X(near.v.at.re));
    const way = (e: number) => { const p = near.b ? s.paths[e] : [...s.paths[e]].reverse(); const q = p[Math.min(p.length - 1, 4)]; return Math.atan2(q.im - near.v.at.im, q.re - near.v.at.re); };
    const before = near.v.edges.reduce((a, e) => { const d = (u: number) => (((tap - way(u)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return d(e) < d(a) ? e : a; });
    setTree(grow(T, before, near.b));
  };
  const cols = kin.length <= 4 ? kin.length : kin.length <= 6 ? 3 : 5;
  const lines = Math.ceil(kin.length / Math.max(1, cols));
  const lead = Math.max(...s.P.map(abs));
  return (
    <DemoFrame>
      <Panel title={mode === 'grow' ? (T.n < MOST ? 'Tap near a corner, and a new edge grows there' : `${MOST} edges are the most here`) : 'Tap an end of the tree to take it off'}>
        <Stage height={(w) => Math.min(440, 0.8 * w)} label={`The true shape of a tree with ${T.n} edges`} pointer={{ start: (x, y, w, h) => { press(x, y, w, h); return null; }, move: () => {} }} draw={(ctx, w, h) => drawTree(ctx, s, w, h, 46, 9)} />
      </Panel>
      {family ? (
        <Panel title={kin.length === 1 ? 'This tree is alone in its family' : `All ${kin.length} trees with the same numbers of edges at their corners`}>
          <Stage height={(w) => lines * Math.min(150, w / cols)} label={`${kin.length} trees of one family`} pointer={{ start: (x, y, w, h) => { const i = Math.floor((y / h) * lines) * cols + Math.floor((x / w) * cols); if (kin[i]) setTree(kin[i]); return null; }, move: () => {} }} draw={(ctx, w, h) => {
            const [cw, ch] = [w / cols, h / lines];
            kin.forEach((t, i) => { const [x, y] = [(i % cols) * cw, Math.floor(i / cols) * ch]; if (treeKey(t) === me) { ctx.fillStyle = fade(INK.good, 0.13); ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6); } const q = shapes[i]; if (q) drawTree(ctx, q, cw, ch, 18, 4.5, x, y); else label(ctx, '?', x + cw / 2, y + ch / 2, INK.dim, 'center'); });
          }} />
        </Panel>
      ) : null}
      <Legend>
        <Key colour={INK.two}>hollow corner: P = 0</Key>
        <Key dot colour={INK.exact}>full corner: P = 1</Key>
        <Key colour={INK.one}>edges: P is a real number between 0 and 1</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="What a tap does" value={mode} onValueChange={setMode} options={[{ value: 'grow', label: 'Grow an edge' }, { value: 'cut', label: 'Take off an end' }]} />
        <div className="flex flex-wrap gap-2">
          {PLANTS.map(([l, t]) => <ActionButton key={l} onClick={() => setTree(t)}>{l}</ActionButton>)}
          <ActionButton onClick={() => setTree(grow(T, T.n - 1, T.n % 2 === 0))} disabled={T.n >= MOST}>Grow somewhere</ActionButton>
          <ActionButton onClick={() => setFamily(!family)}>{family ? 'Hide the family' : 'Show the whole family'}</ActionButton>
        </div>
        <Callout><strong>This tree is a polynomial of degree {T.n}.</strong> Its edges are exactly the places where P is real and between 0 and 1. No other shape of this tree has such a polynomial, up to moving, turning and scaling.</Callout>
        <Rows>
          <Row name="Edges at the corners">hollow: {s.black.map((v) => v.edges.length).sort((a, b) => b - a).join(', ')}. Full: {s.white.map((v) => v.edges.length).sort((a, b) => b - a).join(', ')}</Row>
          <Row name="P, about">{s.P.map((c, i) => ({ c, i })).filter(({ c }) => abs(c) > 1e-9 * lead).reverse().map(({ c, i }) => `(${tidy(c)})${i ? `z${i > 1 ? `^{${i}}` : ''}` : ''}`).join(' + ')}</Row>
          <Row name="Family">{kin.length === 1 ? 'no other tree has the same numbers of edges at its corners, so P can be written with fractions' : `${kin.length} trees share these numbers. A symmetry of the algebraic numbers moves the coefficients of P, and takes this tree to one of these`}</Row>
        </Rows>
        <DemoNote>Corners bend and edges stretch until everything fits: the computer solves for the polynomial, draws it, and compares the drawing with your tree. The French name, dessins d’enfants, means children’s drawings.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
const tidy = (c: { re: number; im: number }) => { const f = (v: number) => (Math.abs(v - Math.round(v)) < 1e-7 ? String(Math.round(v)) : Math.abs(v) >= 1000 ? v.toFixed(1) : v.toFixed(3)).replace('-', '−').replace(/^−0$/, '0'); return Math.abs(c.im) < 1e-7 * (1 + abs(c)) ? f(c.re) : `${f(c.re)} ${c.im < 0 ? '−' : '+'} ${f(Math.abs(c.im))}i`; };
