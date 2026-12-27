'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, sub, type Complex } from '@/lib/complex/arithmetic';
import { arrival, depthOf, family, follow, nestName, spell, stubborn, wordPath, type Nest } from '@/lib/galois/monodromy';
import { advance, begin, isHome, nesting, readFormula, rootsIn, showExpr, turns, type Expr, type Held } from '@/lib/galois/radical';
import { Callout, clamp, Examples, fade, glow, INK, Key, label, Legend, line, makeView, Pair, Panel, permText, polyline, radical, ring, ROOTS, Row, Rows, SMALL, stamp, Stage, TextField, type P2 } from '../shared/kit';
import { drawPath, drawRoots } from '../Loops/pictures';
import { useLoops } from '../Loops/useLoops';

const PRESETS: Record<number, string[]> = {
  2: ['(1 + sqrt(1 - 4t))/2', 'sqrt(t)', 't^2 + 1'],
  3: ['cbrt(-t/2 + sqrt(t^2/4 - 1/27)) + 1/(3cbrt(-t/2 + sqrt(t^2/4 - 1/27)))', 'sqrt(1 - t)', 'cbrt(t)'],
  4: ['sqrt(t) + cbrt(1 - t)', 'sqrt(t + cbrt(t - 0.4))', 'cbrt(t)'],
  5: ['cbrt(t + sqrt(t^2 - 0.1))', 'root5(t) + sqrt(1 - t)', 'root5(sqrt(t + 0.5i) + cbrt(t^2 + sqrt(t)))', '(t^2 + 1)/(t - 2)'],
};
const TITLES: Record<number, string[]> = {
  2: ['The quadratic formula', '√t', 'No roots at all'],
  3: ['Cardano’s formula', '√(1 − t)', '∛t'],
  4: ['Two roots, side by side', 'A root in a root', '∛t'],
  5: ['Like Cardano', 'A fifth root and a square root', 'Three deep', 'No roots at all'],
};
type Read = { e: Expr } | { error: string };
const parse = (text: string, base: Complex): Read => {
  const r = readFormula(text);
  if ('error' in r) return r;
  return begin(r.e, base) ? r : { error: 'At the start, something in this formula is zero or enormous under a root or below a fraction bar. Change it a little.' };
};
export function ArnoldsGame() {
  const [n, setN] = useState(5);
  const f = useMemo(() => family(n), [n]);
  const [text, setText] = useState(PRESETS[5][0]);
  const [good, setGood] = useState(PRESETS[5][0]);
  const [target, setTarget] = useState(0);
  const [lost, setLost] = useState(false);
  const [done, setDone] = useState<{ perm: number[]; level: number; home: boolean; key: string } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const e = useMemo(() => (parse(good, f.base) as { e: Expr }).e, [good, f]);
  const first = useMemo(() => begin(e, f.base)!, [e, f]);
  const held = useRef<Held>(first);
  const trail = useRef<P2[]>([[first.value.re, first.value.im]]);
  const key = `${n}|${good}|${target}`;
  const was = useRef(key);
  if (was.current !== key) { was.current = key; held.current = first; trail.current = [[first.value.re, first.value.im]]; }
  const level = useRef(0);
  const L = useLoops({
    at: f.at, base: f.base, start: f.start, box, scale: 0.8,
    onStep: (from, to) => {
      const next = advance(e, from, to, held.current);
      if (!next) { setLost(true); return false; }
      held.current = next;
      const l = trail.current;
      const z = next.value;
      if (Math.hypot(z.re - l[l.length - 1][0], z.im - l[l.length - 1][1]) > 0.006) l.push([z.re, z.im]);
      if (l.length > 1500) l.shift();
      return true;
    },
    onClose: (c) => setDone({ perm: c.perm, level: level.current, home: isHome(first, held.current), key }),
  });
  const { live } = L;
  const deep = nesting(e);
  const sheets = rootsIn(e).filter((r, i, all) => all.findIndex((q) => q.id === r.id) === i);
  const nests = useMemo(() => [0, 1, 2, 3, 4].map((d) => stubborn(d, f.basic, target)), [f, target]);
  const start = (nest: Nest) => {
    held.current = first;
    trail.current = [[first.value.re, first.value.im]];
    setLost(false);
    setDone(null);
    level.current = depthOf(nest);
    const path = wordPath(spell(nest), f.loops);
    const length = path.slice(1).reduce((s, z, i) => s + abs(sub(z, path[i])), 0);
    L.play(path, nest && `a loop of level ${level.current}`, Math.max(1, length / (level.current > 2 ? 16 : 9) / 0.8));
  };
  const reset = (m: number, formula: string) => { setN(m); setText(formula); setGood(formula); setTarget(0); setDone(null); setLost(false); L.reset(); };
  const change = (v: string) => { setText(v); if ('e' in parse(v, f.base)) { setGood(v); setDone(null); setLost(false); L.reset(); } };
  const read = parse(text, f.base);
  const value = held.current.value;
  const is = f.start.findIndex((z) => abs(sub(z, first.value)) < 1e-7);
  const result = done?.key === key ? done : null;
  const off = result ? turns(e, first, held.current) : null;
  const stray = !!off && [...off.values()].some((k) => k !== 0);
  const moved = arrival(f.start, live.roots);
  const letter = 'ABCDE'[target];
  const far = Math.min(4, Math.max(1.55, 1.15 * Math.max(...trail.current.map(([x, y]) => Math.hypot(x, y)))));
  const nest = nests[deep];
  // Before the first run, faint tracks show where the catching loop will take the roots.
  const ghost = useMemo(() => { const m = nests[Math.min(deep, 2)]; const s = m && follow(wordPath(spell(m), f.loops).map(f.at), f.start); return s ? f.start.map((_, i) => s.map((r) => [r[i].re, r[i].im] as P2)) : null; }, [nests, deep, f]);
  const fresh = live.path.length < 2;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The way of t">
            <Stage height={(w) => Math.min(360, w)} label="The plane of t with the crosses where two roots meet" draw={(ctx, w, h) => {
              // Only the latest stretch, so that long loops stay readable.
              drawPath(ctx, makeView(w, h, n === 2 ? 0.55 : 0.82), { path: L.running ? live.path.slice(-140) : live.path.length > 1 ? live.path.slice(-600) : f.loops[0], home: f.base, meetings: f.meetings, step: 0.5 });
              const v = makeView(w, h, n === 2 ? 0.55 : 0.82);
              glow(ctx, v.X(live.t.re), v.Y(live.t.im), 5, INK.exact);
            }} />
          </Panel>
          <Panel title="The roots, and your formula F">
            <Stage height={(w) => Math.min(360, w)} label={`The ${n} roots and the value of the formula, ${value.re.toFixed(2)} + ${value.im.toFixed(2)}i`} draw={(ctx, w, h) => {
              const v = makeView(w, h, far);
              drawRoots(ctx, v, { roots: live.roots, trails: (fresh && ghost) || live.trails.map((l) => l.slice(-260)), start: f.start });
              polyline(ctx, trail.current.map(([x, y]) => [v.X(x), v.Y(y)] as P2), fade(INK.exact, 0.55), 1.8);
              const [x0, y0] = [v.X(first.value.re), v.Y(first.value.im)];
              ctx.strokeStyle = INK.exact;
              ctx.lineWidth = 1.5;
              ctx.strokeRect(x0 - 13, y0 - 13, 26, 26);
              const [x, y] = [clamp(v.X(value.re), 10, w - 10), clamp(v.Y(value.im), 10, h - 10)];
              ctx.fillStyle = INK.exact;
              ctx.fillRect(x - 9, y - 9, 18, 18);
              stamp(ctx, 'F', x, y + 0.5);
            }} />
          </Panel>
        </Pair>
        {sheets.length ? (
          <Stage height={() => 98} label={`${sheets.length} dials, one for each root sign in the formula`} draw={(ctx, w) => {
            label(ctx, 'one dial for each root sign, innermost first', 10, 12, INK.dim, 'left', SMALL);
            const gap = Math.min(78, (w - 20) / sheets.length);
            sheets.forEach((s, i) => {
              const [x, y, r] = [10 + gap * (i + 0.5), 48, Math.min(20, gap / 2 - 3)];
              const [a, b] = [first.roots.get(s.id)!.z, held.current.roots.get(s.id)!.z];
              const t = Math.atan2(b.im * a.re - b.re * a.im, a.re * b.re + a.im * b.im);
              ring(ctx, x, y, r, fade(INK.exact, 0.4), 1.5);
              for (let k = 0; k < s.n; k++) { const q = (2 * Math.PI * k) / s.n; line(ctx, x + Math.sin(q) * (r - 4), y - Math.cos(q) * (r - 4), x + Math.sin(q) * r, y - Math.cos(q) * r, INK.exact, 1.5); }
              const still = Math.abs(t) < 1e-4;
              line(ctx, x, y, x - Math.sin(t) * r * 0.8, y - Math.cos(t) * r * 0.8, still ? INK.good : INK.two, 3);
              radical(ctx, s.n, x, 84, still ? INK.good : INK.two);
            });
          }} />
        ) : null}
      </div>
      <Legend>
        <Key colour={INK.exact}>the way of t, and the square F for your formula</Key>
        <Key colour={ROOTS[0]}>the roots of x<sup>{n}</sup> − x + t</Key>
        <Key colour={INK.good}>a dial that is home</Key>
        <Key colour={INK.two}>a dial that is not</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Degree" value={n} onValueChange={(m) => reset(m, PRESETS[m][0])} options={[2, 3, 4, 5].map((v) => ({ value: v, label: `Degree ${v}` }))} />
        <TextField label="Your formula F for a root, made of t, numbers, + − * / and sqrt, cbrt, root5" value={text} onChange={change} problem={'error' in read ? read.error : null} mono max={160} />
        <Examples items={PRESETS[n]} names={TITLES[n]} onPick={(p) => reset(n, p)} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">You claim that F is root</span>
          <OptionGroup aria-label="The root the formula is meant to give" value={target} onValueChange={(v) => { setTarget(v); setDone(null); L.reset(); }} options={f.start.map((_, i) => ({ value: i, label: 'ABCDE'[i] }))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!nest} onClick={() => nest && start(nest)}>Run the loop that catches it (level {deep})</ActionButton>
          {[0, 1, 2, 3].filter((d) => d !== deep && d < deep).map((d) => <ActionButton key={d} disabled={!nests[d]} onClick={() => nests[d] && start(nests[d])}>Try level {d}</ActionButton>)}
          {L.running ? <ActionButton onClick={L.finish}>Skip to the end</ActionButton> : null}
        </div>
        <Callout>
          {lost ? 'On this way something under a root sign becomes zero, and its root cannot be followed. Change a number in the formula a little.'
            : L.running ? `Running a loop of level ${level.current}, made of ${4 ** level.current} simple loops.`
              : result ? result.home
                ? <><strong>Caught.</strong> F is back at its starting value{!sheets.length ? ', as it has no root signs' : stray ? ', though not every dial is home' : ', and so is every dial'}. But the roots did {permText(result.perm)}: {letter} now stands where {'ABCDE'[result.perm[target]]} began. A formula for {letter} would have gone there with it. So F is not root {letter}.</>
                : <><strong>This loop proves nothing.</strong> {stray ? 'A dial has ended on another mark, so F changed along with the roots.' : 'F did not come home.'} {result.level >= deep ? '' : nest ? `F has roots ${deep} deep. Nest the loops to level ${deep}.` : `F has roots ${deep} deep, and for degree ${n} no loop of level ${deep} moves any root. So the argument cannot catch this F.`}</>
                : nest ? <>F has {deep === 0 ? 'no roots' : deep === 1 ? 'roots, but none inside another' : `roots ${deep} deep`}. For degree {n} there is a loop of level {deep} that brings every such formula home and still moves root {letter}. Run it.</>
                  : <><strong>F gets away.</strong> F has roots {deep} deep, and for degree {n} no loop of level {deep} moves any root. So this argument cannot rule out a formula of that shape. {is === target ? `And F really is root ${letter}.` : is >= 0 ? `This F is root ${'ABCDE'[is]}, not ${letter}.` : 'This F fails for a simpler reason: it does not even start on a root.'}</>}
        </Callout>
        <Rows>
          <Row name="F">{showExpr(e)}</Row>
          <Row name={`Level ${Math.min(deep, 2)}`}>{(() => { const m = nests[Math.min(deep, 2)]; return m ? <><span className="font-mono">{nestName(m)}</span>{deep > 2 ? `, and [x, y] of two such loops for level 3, ${4 ** deep} simple loops in all` : ''}. Here [x, y] means x, y, x back, y back.</> : 'no such loop moves a root'; })()}</Row>
        </Rows>
        <DemoNote>
          Loops of level 0 are single trips. A loop of level k + 1 is x, y, x back, y back, for two loops x and y of level k. {moved && !L.running ? `The roots now: ${permText(moved)}.` : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
