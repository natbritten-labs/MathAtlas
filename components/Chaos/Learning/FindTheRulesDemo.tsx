'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { recordSource, runRules, SOURCES, TERMS, type SourceId } from '@/lib/chaos/learning';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, useTask, type Points } from '../shared/kit';

const LENGTHS = [150, 400, 1000, 4000] as const;
const VIEW = {
  lorenz: { a: 0, b: 2, x: [-28, 28], y: [-6, 56], names: ['x', 'z'], cut: 0.4 },
  rossler: { a: 0, b: 1, x: [-16, 18], y: [-18, 14], names: ['x', 'y'], cut: 0.1 },
} as const;
/** Ten possible terms for each equation. A machine that likes short answers decides which ones are really there. */
export function FindTheRulesDemo() {
  const [id, setId] = useState<SourceId>('lorenz');
  const [noise, setNoise] = useState(0.03);
  const [rows, setRows] = useState<number>(1000);
  const v = VIEW[id];
  const source = SOURCES[id];
  const { result, fresh } = useTask('rules', { id, noise, rows, cut: v.cut }, `${id}-${noise}-${rows}`);
  const now = fresh ? result : null;
  const rules = now?.rules ?? null;
  const extra = rules ? rules.reduce((s, r, i) => s + r.filter((c, k) => c && !source.truth[i][k]).length, 0) : 0;
  const missing = rules ? rules.reduce((s, r, i) => s + r.filter((c, k) => !c && source.truth[i][k]).length, 0) : 0;
  const worst = rules ? Math.max(...rules.flatMap((r, i) => r.map((c, k) => (c && source.truth[i][k] ? Math.abs(c / source.truth[i][k] - 1) : 0)))) : 0;
  const rerun = useMemo(() => {
    if (!rules) return null;
    const p = recordSource({ rule: runRules(rules), every: source.every }, source.start, 2500, 500);
    const out: [number, number][] = [];
    for (let t = 0; t < p.length / 3; t++) {
      const q: [number, number] = [p[3 * t + v.a], p[3 * t + v.b]];
      if (!(Math.abs(q[0]) < 1e3 && Math.abs(q[1]) < 1e3)) break;
      out.push(q);
    }
    return out;
  }, [rules, source, v]);
  const alive = rerun ? rerun.length === 2500 && spreadOf(rerun.slice(-800)) > 1 : false;
  const heard: Points = now ? Array.from({ length: Math.min(rows, 2500) }, (_, t) => [now.heard[3 * t + v.a], now.heard[3 * t + v.b]]) : [];
  const axes = { x: v.x, y: v.y, xName: v.names[0], yName: v.names[1], left: 14 };
  const right = rules !== null && !extra && !missing;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`What it is given: ${rows.toLocaleString('en-US')} noisy readings`}>
          <Stage label="Noisy recording as a cloud of points" height={(w) => clamp(w * 0.75, 230, 320)} draw={(ctx, w, h) => { const c = chart(ctx, w, h, axes); heard.forEach((p) => c.dot(...p, INK.crowd, 1.5)); }} />
        </Panel>
        <Panel title="What the rules that it found do on their own">
          <Stage
            label="Path of the rules that were found"
            height={(w) => clamp(w * 0.75, 230, 320)}
            draw={(ctx, w, h) => { const c = chart(ctx, w, h, axes); if (rerun) c.curve(rerun, INK.one, 1.2); }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd} dot>recording</Key>
          <Key colour={INK.one}>rules found, run again</Key>
          <Key colour={INK.limit}>a term that should not be there</Key>
        </Legend>
        <div className="space-y-1 rounded-lg bg-black/30 px-4 py-3 font-mono text-sm sm:text-base">
          {(rules ?? source.truth.map(() => [])).map((r, i) => (
            <p key={i} className="flex flex-wrap gap-x-2">
              <span>rate of {'xyz'[i]} =</span>
              {rules && r.every((c) => !c) ? <span>0</span> : null}
              {r.map((c, k) => c ? (
                <span key={k} style={{ color: source.truth[i][k] ? INK.calm : INK.limit }}>
                  {c < 0 ? '−' : '+'} {fmt(Math.abs(c), 2)}{k ? ` ${TERMS[k]}` : ''}{source.truth[i][k] ? '' : ' (?)'}
                </span>
              ) : null)}
              {rules ? null : <span>…</span>}
            </p>
          ))}
        </div>
        <OptionGroup aria-label="System" value={id} onValueChange={setId} options={[{ value: 'lorenz', label: 'Lorenz' }, { value: 'rossler', label: 'Rössler' }]} />
        <LabeledSlider label="Noise in the readings" value={noise} min={0} max={0.4} step={0.01} displayValue={`${fmt(100 * noise, 0)}% of the spread`} onValueChange={setNoise} />
        <OptionGroup aria-label="Length of the recording" value={rows} onValueChange={setRows} options={LENGTHS.map((n) => ({ value: n, label: `${n.toLocaleString('en-US')} readings` }))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={rules ? `${extra} / ${missing}` : '…'} label="terms too many / missing" />
          <DemoStat value={rules ? `${fmt(100 * worst, worst < 0.1 ? 1 : 0)}%` : '…'} label="largest error in a number" />
        </div>
        <Callout>
          {!rules
            ? 'Looking for rules.'
            : right
              ? `Exactly the right terms, out of thirty possible ones. ${id === 'lorenz' ? 'Lorenz wrote these down in 1963 with 10, 28 and 8/3.' : 'Rössler wrote these down in 1976 with 0.2, 0.2 and 5.7.'} ${alive ? 'Run on their own, they make the same kind of shape.' : 'But the numbers are a little off, and run on their own the rules settle down or fly apart.'}`
              : `${extra ? 'It has been fooled into terms that are not there.' : 'A term has been lost in the noise.'} ${alive ? 'The shape still looks convincing. That is a warning: a good picture does not prove that the rules are right.' : 'Run on their own, these rules do not even give the right shape.'} Try less noise or a longer recording.`}
        </Callout>
        <DemoNote>After Steven Brunton, Joshua Proctor and Nathan Kutz (2016). Fit all terms, drop the small ones (below {v.cut}), and fit again until nothing changes. It could only find these rules because their terms were on the list.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
function spreadOf(p: Points): number {
  const m = p.reduce((s, q) => s + q[0], 0) / Math.max(1, p.length);
  return Math.sqrt(p.reduce((s, q) => s + (q[0] - m) ** 2, 0) / Math.max(1, p.length));
}
