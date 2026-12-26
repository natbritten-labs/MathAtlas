'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { cornerLaw, cornersOfCloud, CLOUDS, type Cloud } from '@/lib/polytopes/many';
import { random } from '@/lib/polytopes/vec';
import { Callout, chart, fmt, INK, Key, Legend, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const NS = [10, 30, 100, 300, 1000, 3000, 10000, 30000];
const COLOUR: Record<Cloud, string> = { disc: INK.shape, square: INK.partner, triangle: INK.answer, normal: INK.cut };
type Sums = Record<Cloud, { sum: number; runs: number }[]>;
const none = (): Sums => ({ disc: [], square: [], triangle: [], normal: [] });
const RUNS_AT_FIRST = 6;
/** How many corners the hull of n random points has, measured beside the laws of Rényi and Sulanke. */
export function CornerLawDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState<Cloud>('disc');
  const [running, setRunning] = useRunning();
  const turn = useRef(0);
  const rnd = useRef(random(11));
  const [sums, setSums] = useState<Sums>(() => {
    const r = random(5);
    const s = none();
    for (const c of CLOUDS) NS.forEach((n, i) => {
      if (n > 1000) return;
      s[c.id][i] = { sum: 0, runs: 0 };
      for (let k = 0; k < RUNS_AT_FIRST; k++) {
        s[c.id][i].sum += cornersOfCloud(c.id, n, r);
        s[c.id][i].runs++;
      }
    });
    return s;
  });
  useSimLoop(() => {
    // One cloud a frame, small ones more often than large ones.
    const t = turn.current++;
    const kind = CLOUDS[t % 4].id;
    const i = Math.floor(t / 4) % NS.length;
    const add = cornersOfCloud(kind, NS[i], rnd.current);
    setSums((s) => {
      const row = s[kind].slice();
      const old = row[i] ?? { sum: 0, runs: 0 };
      row[i] = { sum: old.sum + add, runs: old.runs + 1 };
      return { ...s, [kind]: row };
    });
  }, running, box);
  const top = 120;
  const laws = useMemo(() => Object.fromEntries(CLOUDS.map((c) => [c.id, Array.from({ length: 60 }, (_, i): [number, number] => {
    const n = 30 * 1000 ** (i / 59);
    return [n, cornerLaw(c.id, n)];
  })])) as Record<Cloud, [number, number][]>, []);
  const got = (c: Cloud, i: number) => (sums[c][i]?.runs ? sums[c][i].sum / sums[c][i].runs : null);
  const at = NS.length - 2;
  const measured = got(show, at) ?? got(show, 4)!;
  const n = got(show, at) === null ? NS[4] : NS[at];
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Average number of corners against the number of points, for four clouds"
          height={(w) => Math.min(440, Math.max(320, w * 0.6))}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [10, 40000], y: [0, top], logX: true, xTicks: [10, 100, 1000, 10000], yTicks: [0, 20, 40, 60, 80, 100, 120], xText: (v) => v.toLocaleString('en-US'), yName: 'corners of the hull, on average', xName: 'points thrown (each step is ten times as many)', right: 18 });
            for (const { id } of CLOUDS) {
              const main = id === show;
              c.curve(laws[id], main ? INK.law : 'rgba(248, 250, 252, 0.35)', main ? 2 : 1.2, [6, 5]);
              NS.forEach((v, i) => {
                const m = got(id, i);
                if (m !== null) c.dot(v, m, COLOUR[id], main ? 6 : 3.6);
              });
            }
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Look at" value={show} onValueChange={setShow} options={CLOUDS.map((c) => ({ value: c.id, label: c.name }))} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Legend>
          {CLOUDS.map((c) => <Key key={c.id} dot colour={COLOUR[c.id]}>{c.name.toLowerCase()}, measured</Key>)}
          <Key colour={INK.law} dashed>the laws</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(measured, 1)} label={`corners, average for ${n.toLocaleString('en-US')} points`} />
          <DemoStat value={fmt(cornerLaw(show, n), 1)} label="what the law says" />
          <DemoStat value={NS.reduce((s, _, i) => s + (sums[show][i]?.runs ?? 0), 0).toLocaleString('en-US')} label="clouds of this kind so far" />
        </div>
        <Callout>
          {show === 'disc'
            ? 'In a disc there is no corner to hide in. A thousand times as many points give ten times as many corners: the number grows like the cube root of n.'
            : show === 'normal'
              ? 'A bell-shaped cloud has a few stragglers far out, and they do nearly all the wrapping. The number grows like the square root of the logarithm of n, which is hardly at all.'
              : `In a ${show} the hull gets its new corners only near the ${show === 'square' ? 'four' : 'three'} corners, and the number grows like the logarithm of n: every ten times as many points add ${show === 'square' ? '6.1' : '4.6'} more.`}
        </Callout>
        <DemoNote>The laws hold for large n, so the smallest clouds may miss them. New clouds are thrown while the demo runs, and each dot is an average over all of its size so far.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
