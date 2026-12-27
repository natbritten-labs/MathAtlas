'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, cx, sub, type Complex } from '@/lib/complex/arithmetic';
import { compose, isIdentity } from '@/lib/group-theory/perm';
import { arrival, closure, family, follow } from '@/lib/galois/monodromy';
import { Callout, clamp, Grip, INK, Key, Legend, makeView, Pair, Panel, permText, ROOTS, Stage, type P2 } from '../shared/kit';
import { drawPath, drawRoots } from './pictures';
import { useLoops, type Closed } from './useLoops';

interface Loop { path: Complex[]; perm: number[] }
const NAMES = 'abcdefgh';
const back = (p: readonly Complex[]) => [...p].reverse();
const join = (...ps: (readonly Complex[])[]) => ps.flatMap((p, i) => (i ? p.slice(1) : p.slice()));
export function LoopRecorder() {
  const [n, setN] = useState(3);
  const f = useMemo(() => family(n), [n]);
  const [loops, setLoops] = useState<Loop[]>(() => family(3).loops.map((path, k) => ({ path, perm: family(3).basic[k] })));
  const [one, setOne] = useState(0);
  const [two, setTwo] = useState(1);
  const [last, setLast] = useState<Closed | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const onClose = (c: Closed) => {
    setLast(c);
    if (c.tag === null) setLoops((l) => [...l, { path: c.path, perm: c.perm }].slice(-8));
  };
  const L = useLoops({ at: f.at, base: f.base, start: f.start, box, scale: 0.8, onClose });
  const { live } = L;
  const pick = (m: number) => { setN(m); const g = family(m); setLoops(g.loops.slice(0, 4).map((path, k) => ({ path, perm: g.basic[k] }))); setOne(0); setTwo(Math.min(1, g.loops.length - 1)); setLast(null); };
  const group = useMemo(() => (loops.length ? closure(loops.map((l) => l.perm)).length : 1), [loops]);
  const all = [1, 1, 2, 6, 24, 120][n];
  const reach = n === 2 ? 0.55 : 0.82;
  const [x, y] = [loops[Math.min(one, loops.length - 1)], loops[Math.min(two, loops.length - 1)]];
  const [nx, ny] = [NAMES[Math.min(one, loops.length - 1)], NAMES[Math.min(two, loops.length - 1)]];
  // Before the reader has done anything, the picture shows what the first loop does.
  const shown = useMemo(() => {
    const steps = follow(f.loops[0].map(f.at), f.start)!;
    return { path: f.loops[0], trails: f.start.map((_, i) => steps.map((s) => [s[i].re, s[i].im] as P2)), roots: steps[steps.length - 1], perm: arrival(f.start, steps[steps.length - 1])! };
  }, [f]);
  const idle = !last && live.path.length < 2 && !L.running;
  const path = idle ? shown.path : live.path;
  const away = abs(sub(live.t, f.base)) > 0.05;
  const options = loops.map((_, i) => ({ value: i, label: NAMES[i] }));
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The last coefficient, t. Take it for a walk">
            <Stage
              height={(w) => Math.min(380, w)}
              label={`The plane of t, now ${live.t.re.toFixed(2)} + ${live.t.im.toFixed(2)}i, with ${f.meetings.length} crosses where two roots would meet.`}
              draw={(ctx, w, h) => drawPath(ctx, makeView(w, h, reach), { path, home: f.base, meetings: f.meetings, step: 0.5 })}
              overlay={(w, h) => {
                const v = makeView(w, h, reach);
                const to = (a: number, b: number) => L.drag(cx(clamp(a, -reach, reach), clamp(b, -reach, reach)));
                return <Grip x={v.X(live.t.re)} y={v.Y(live.t.im)} colour={INK.exact} name="The coefficient t" value={`${live.t.re.toFixed(2)} + ${live.t.im.toFixed(2)}i`} onMove={(px, py) => to(v.x(px), v.y(py))} onNudge={(a, b) => to(live.t.re + 0.03 * a, live.t.im + 0.03 * b)} />;
              }}
            />
          </Panel>
          <Panel title={<>The {n} roots follow it</>}>
            <Stage
              height={(w) => Math.min(380, w)}
              label={`The roots: ${live.roots.map((z, i) => `${'ABCDE'[i]} at ${z.re.toFixed(2)} + ${z.im.toFixed(2)}i`).join(', ')}`}
              draw={(ctx, w, h) => drawRoots(ctx, makeView(w, h, 1.55), idle ? { ...shown, start: f.start } : { roots: live.roots, trails: live.trails, start: f.start })}
            />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key colour={INK.exact}>the way of t, from the white ring and back</Key>
        <Key colour={INK.bad}>crosses: two roots would meet</Key>
        <Key colour={ROOTS[0]}>rings: where each root began</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Degree" value={n} onValueChange={pick} options={[2, 3, 4, 5].map((v) => ({ value: v, label: v === 2 ? 'x^{2} − x + t' : `x^{${v}} − x + t` }))} />
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Your recorded loops. Tap one to run it again.</p>
          <div className="flex flex-wrap gap-2">
            {loops.map((l, i) => <ActionButton key={i} onClick={() => L.play(l.path, NAMES[i])}><span className="font-mono">{NAMES[i]}</span>: {permText(l.perm)}</ActionButton>)}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <OptionGroup aria-label="First loop" value={Math.min(one, loops.length - 1)} onValueChange={setOne} options={options} />
          <span className="text-sm text-muted-foreground">and</span>
          <OptionGroup aria-label="Second loop" value={Math.min(two, loops.length - 1)} onValueChange={setTwo} options={options} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => L.play(join(x.path, y.path), `${nx}, then ${ny}`, 1.4)}>{nx}, then {ny}</ActionButton>
          <ActionButton onClick={() => L.play(join(y.path, x.path), `${ny}, then ${nx}`, 1.4)}>{ny}, then {nx}</ActionButton>
          <ActionButton onClick={() => L.play(join(x.path, y.path, back(x.path), back(y.path)), `${nx}, ${ny}, ${nx} back, ${ny} back`, 2)}>{nx}, {ny}, {nx} back, {ny} back</ActionButton>
          {L.running ? <ActionButton onClick={L.finish}>Skip to the end</ActionButton> : null}
        </div>
        <Callout>
          {live.blocked ? 'Two roots are about to meet there, so t stops. Go round the cross instead.'
            : L.running ? `Running ${live.tag}. Every root moves without a jump.`
              : idle ? <><strong>Loop a: {permText(shown.perm)}.</strong> The equation is back where it was, and two roots have traded places. Now draw a loop of your own.</>
                : away ? 'Bring t back into its white ring to close the loop.'
                  : last ? isIdentity(last.perm) ? <><strong>{last.tag ? `After ${last.tag}, every` : 'Every'} root is back in its own ring.</strong> {last.tag ? '' : 'Your loop is recorded all the same.'}</> : <><strong>{last.tag ? `After ${last.tag}: ` : 'Recorded. Your loop does '}{permText(last.perm)}.</strong> Read (A B C) as: A now stands where B began, B where C began, and C where A began.</>
                    : 'Drag the white handle round a cross and back.'}
        </Callout>
        <DemoNote>
          With the {loops.length} loops in the list you can make {group === all ? <>all {all} orders of the roots</> : <>{group} of the {all} orders of the roots</>}, by running them one after another. “{nx}, then {ny}” gives {permText(compose(x.perm, y.perm))}; “{ny}, then {nx}” gives {permText(compose(y.perm, x.perm))}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
