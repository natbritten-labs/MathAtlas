'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { climb, kleeMinty, kleeMintyStart, RULES, shake, startsAt, type Rule } from '@/lib/polytopes/climb';
import { meshFromWalls } from '@/lib/polytopes/solids';
import { gaussian, norm, random, scale } from '@/lib/polytopes/vec';
import { Callout, chart, clamp, HUES, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useSimLoop, useSlices } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

const SHAKES = [0, 1e-5, 1e-4, 1e-3, 3e-3, 1e-2, 3e-2, 1e-1];
const SHAKE_NAMES = ['none', '0.001%', '0.01%', '0.1%', '0.3%', '1%', '3%', '10%'];
const MOST = 11;
const tone = (r: Rule) => HUES[RULES.findIndex((v) => v.id === r)];
/** A shaken cube whose first corner still exists. A strong shake can cut it off; then the walls are thrown again. */
function program(n: number, lean: number, amount: number, seed: number) {
  const p = kleeMinty(n, lean);
  if (!amount) return p;
  for (let s = 0; s < 400; s++) {
    const rnd = random(seed * 1000 + s * 7 + n);
    const q = shake(p, amount, () => gaussian(rnd));
    if (startsAt(q, kleeMintyStart(n))) return q;
  }
  return null;
}
/** The bent cube of Klee and Minty: a rule that looks sensible visits every corner. */
export function BentCubeDemo() {
  const [lean, setLean] = useState(0.3);
  const [rule, setRule] = useState<Rule>('dantzig');
  const [level, setLevel] = useState(0);
  const [seed, setSeed] = useState(1);
  const [n, setN] = useState(10);
  const [at, setAt] = useState(99);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const small = useMemo(() => {
    const p = kleeMinty(3, lean);
    const run = climb(p, kleeMintyStart(3), rule, random(3), 100);
    const place = (v: readonly number[]) => [1.7 * (v[0] - 0.5), 1.7 * (v[2] - 0.5), 1.7 * (0.5 - v[1])];
    const walls = p.rows.map((r, i) => {
      // The same walls in the picture's coordinates.
      const l = norm(r);
      const q = [r[0] / l, r[2] / l, -r[1] / l];
      return { normal: q, offset: 1.7 * (p.limits[i] / l - (q[0] + q[1] - q[2]) * 0.5) };
    });
    return { mesh: meshFromWalls(walls), path: run.path.map(place) };
  }, [lean, rule]);
  const last = small.path.length - 1;
  const k = Math.min(at, last);
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.65) return;
    clock.current = 0;
    if (k >= last) setRunning(false);
    else setAt(k + 1);
  }, running, box);
  const shape = useMemo<Shape3>(() => {
    if (!small.mesh) return {};
    const s = solid(small.mesh, { colour: INK.shape, alpha: 0.32, edge: '#fecdd3', r: 0.01, corners: INK.law, ball: 0.035 });
    for (let i = 0; i < k; i++) s.rods!.push({ from: small.path[i], to: small.path[i + 1], colour: INK.answer, r: 0.03 });
    for (let i = 0; i <= k; i++) s.balls!.push({ at: small.path[i], colour: i ? INK.answer : INK.partner, r: i === k ? 0.085 : 0.055 });
    s.labels = small.path.slice(0, k + 1).map((p, i) => ({ at: scale(p, 1.16), text: String(i), colour: i ? INK.answer : INK.partner }));
    return s;
  }, [small, k]);
  // Thousands of steps for each rule: a slice at a time, with the old picture standing until the new one is done.
  const [table, setTable] = useState<readonly { rule: Rule; steps: [number, number][] }[] | null>(null);
  const slices = useSlices();
  useEffect(() => {
    const rows = RULES.map((r) => ({ rule: r.id, steps: [] as [number, number][] }));
    let i = 0;
    return slices(() => {
      const row = rows[i % rows.length];
      const dim = 2 + Math.floor(i / rows.length);
      const p = program(dim, lean, SHAKES[level], seed);
      const run = p && climb(p, kleeMintyStart(dim), row.rule, random(3), 5000);
      row.steps.push([dim, run && run.end === 'top' ? run.path.length - 1 : NaN]);
      return ++i >= rows.length * (MOST - 1);
    }, (ready) => ready && setTable(rows));
  }, [lean, level, seed, slices]);
  const mine = table?.find((t) => t.rule === rule)!.steps[n - 2][1] ?? NaN;
  const name = RULES.find((r) => r.id === rule)!.name;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Three dimensions: up is up" tone={INK.shape}>
            <Scene3 label="A cube with leaning walls and a walk along its edges" height={(w) => Math.min(430, Math.max(300, w * 0.95))} reach={1.62} shape={shape} />
          </Panel>
          <Panel title="Steps to the top, in more dimensions" tone={INK.answer}>
            <Stage
              label="The number of steps of each rule against the dimension, on a scale where each line is ten times the last"
              height={(w) => Math.min(430, Math.max(270, w * 0.8))}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [1.8, MOST + 0.2], y: [-0.25, 3.6], xTicks: [2, 4, 6, 8, 10], yTicks: [0, 1, 2, 3], yText: (v) => (10 ** v).toLocaleString('en-US'), yName: 'steps (each line is ten times the last)', xName: 'dimension' });
                c.curve(Array.from({ length: MOST - 1 }, (_, i): [number, number] => [i + 2, Math.log10(2 ** (i + 2) - 1)]), INK.law, 1.6, [6, 5]);
                c.upright(n, INK.mute);
                for (const t of [...table ?? []].reverse()) {
                  const pts = t.steps.map(([a, b]): [number, number] => [a, Math.log10(b)]);
                  c.curve(pts, tone(t.rule), t.rule === rule ? 3.2 : 1.6);
                  pts.forEach(([a, b]) => Number.isFinite(b) && c.dot(a, b, tone(t.rule), t.rule === rule ? 4.5 : 2.6));
                }
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Rule" value={rule} onValueChange={(v) => { setRule(v); setAt(99); }} options={RULES.map((r) => ({ value: r.id, label: r.name }))} />
        <PlayButtons running={running} onToggle={() => { clock.current = 0; if (!running && k >= last) setAt(0); setRunning(!running); }} />
        <LabeledSlider label="How far the walls lean" value={lean} min={0.2} max={0.45} step={0.01} displayValue={lean.toFixed(2)} onValueChange={setLean} />
        <LabeledSlider label="Dimension to read off" value={n} min={2} max={MOST} onValueChange={setN} />
        <LabeledSlider label="Shake the walls of the second picture" value={level} min={0} max={SHAKES.length - 1} displayValue={SHAKE_NAMES[level]} onValueChange={(v) => setLevel(clamp(v, 0, SHAKES.length - 1))} />
        <ActionButton disabled={level === 0} onClick={() => setSeed((s) => (s % 900) + 1)}>Shake again</ActionButton>
        <Legend>
          {RULES.map((r) => <Key key={r.id} colour={tone(r.id)}>{r.name}</Key>)}
          <Key colour={INK.law} dashed>every corner visited</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={Number.isFinite(mine) ? mine.toLocaleString('en-US') : '—'} label={`steps by the rule “${name}” in dimension ${n}`} />
          <DemoStat value={(2 ** n).toLocaleString('en-US')} label="corners the unshaken cube has" />
        </div>
        <Callout>
          {!table
            ? 'Counting the steps of every rule…'
            : level === 0
            ? mine === 2 ** n - 1
              ? `It visits all ${(2 ** n).toLocaleString('en-US')} corners. Every step climbs, but as little as it can. One more dimension doubles the work.`
              : 'This rule is not fooled by this cube. Others have been bent to fool it.'
            : Number.isFinite(mine)
              ? `Each number in the walls was moved by about ${SHAKE_NAMES[level]} of its size, at random. ${mine < 0.5 * (2 ** n - 1) ? 'The long walk has fallen apart.' : 'That is not enough here. Shake harder, or raise the dimension.'}`
              : 'A shake like this keeps cutting off the corner where the walk starts, or the walk was lost to rounding. Shake again.'}
        </Callout>
        <DemoNote>The walls of the first picture are never shaken. For “Random” the lot is drawn once, the same for every cube.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
