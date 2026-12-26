'use client';

import React, { useMemo, useRef, useState } from 'react';
import { coinTests, middleColumn, stepRing, type Row } from '@/lib/cellular-automata/elementary';
import { CellBoard, Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, Key, LabeledSlider, Legend, OptionGroup, count, rgb, useSimLoop, useTick, useWide, type Series } from '../shared/Kit';

const RULES = [30, 45, 90, 110];
const MOST = 100_000;
const COLOURS = [GROUND, [148, 163, 184] as const, rgb(INK.live)];

export function MiddleColumn() {
  const [rule, setRule] = useState(30);
  const [exp, setExp] = useState(12);
  const wide = useWide();
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const make = (r: number) => ({ rule: r, run: middleColumn(r, MOST), bits: new Uint8Array(0) as Uint8Array, done: false });
  const first = useMemo(() => make(30), []);
  const held = useRef(first);
  if (held.current.rule !== rule) held.current = make(rule);
  const h = held.current;
  const wanted = Math.min(MOST, Math.round(2 ** exp));
  useSimLoop(
    () => {
      const until = performance.now() + 10;
      while (performance.now() < until && !h.done && h.bits.length < wanted) {
        const n = h.run.next();
        h.bits = n.value;
        h.done = !!n.done;
      }
      redraw();
    },
    !h.done && h.bits.length < wanted,
    box,
  );
  const n = Math.min(wanted, h.bits.length);
  const bits = h.bits.subarray(0, n);
  const [w, rows] = wide ? [181, 90] : [101, 90];
  const picture = useMemo(() => {
    const out = new Uint8Array(w * rows);
    const W = 2 * rows + 3;
    let row: Row = new Uint8Array(W);
    row[rows + 1] = 1;
    const from = rows + 1 - (w >> 1);
    for (let t = 0; t < rows; t++) {
      for (let x = 0; x < w; x++) out[t * w + x] = row[from + x] ? (x === w >> 1 ? 2 : 1) : 0;
      row = stepRing(rule, row);
    }
    return out;
  }, [rule, w, rows]);
  const tests = coinTests(bits);
  const walk = useMemo((): Series[] => {
    const pts: [number, number][] = [];
    let s = 0;
    const every = Math.max(1, Math.floor(n / 600));
    for (let i = 0; i < n; i++) {
      s += h.bits[i] ? 1 : -1;
      if (i % every === 0) pts.push([i, s]);
    }
    const band = (sign: number): [number, number][] => Array.from({ length: 60 }, (_, k) => [(k / 59) * n, sign * 2 * Math.sqrt((k / 59) * n)]);
    return [{ points: band(1), colour: INK.exact, dash: [5, 4], width: 1.3 }, { points: band(-1), colour: INK.exact, dash: [5, 4], width: 1.3 }, { points: pts, colour: INK.live, width: 1.8 }];
  }, [n, h.bits]);
  const high = Math.max(10, 3 * Math.sqrt(n), ...walk[2].points.map((p) => Math.abs(p[1]) * 1.05));
  const odd = tests.filter((t) => Math.abs(t.sigmas) > 4);
  return (
    <DemoFrame>
      <CellBoard width={w} height={rows} read={() => picture} colours={COLOURS} redraw={picture} label={`Rule ${rule} from one cell, its middle column in amber`} boxRef={box} />
      <Chart label="Ones minus zeros in the middle column" redraw={tick} x={[0, Math.max(16, n)]} y={[-high, high]} xName="steps" yName="ones minus zeros so far" height={210} series={walk} />
      <DemoControls>
        <Legend>
          <Key colour={INK.live}>middle column</Key>
          <Key colour={INK.exact} dashed>where a fair coin stays about 95% of the time at each step</Key>
        </Legend>
        <OptionGroup aria-label="Rule" value={rule} onValueChange={setRule} options={RULES.map((r) => ({ value: r, label: `Rule ${r}` }))} />
        <LabeledSlider label="Steps" min={5} max={17} step={0.5} value={exp} displayValue={count(wanted)} onValueChange={setExp} />
        <div className="overflow-x-auto">
          <table className="w-full max-w-2xl text-left text-sm">
            <thead><tr className="text-xs text-muted-foreground"><th className="py-1 pr-2 font-normal">Test</th><th className="px-2 text-right font-normal">found</th><th className="px-2 text-right font-normal">coin</th><th className="pl-2 text-right font-normal">deviations</th></tr></thead>
            <tbody>
              {tests.map((t) => (
                <tr key={t.name} className="border-t">
                  <td className="py-1 pr-2">{t.name}</td>
                  <td className="px-2 text-right font-mono">{count(Math.round(t.found))}</td>
                  <td className="px-2 text-right font-mono">{count(Math.round(t.expected))}</td>
                  <td className={`pl-2 text-right font-mono ${Math.abs(t.sigmas) > 4 ? 'text-rose-400' : ''}`}>{t.sigmas > 0 ? '+' : ''}{t.sigmas.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {n < wanted ? `Working out the column: ${count(n)} steps so far. ` : ''}
          {odd.length ? `Rule ${rule} gives itself away: ${odd.length === 1 ? 'one test is' : `${odd.length} tests are`} more than four standard deviations from a fair coin.` : `None of these tests tells the first ${count(n)} cells of rule ${rule} from tosses of a fair coin. That is evidence, and it proves nothing about the cells further down.`}
        </DemoCallout>
        <DemoNote>A standard deviation is the usual size of a chance difference. Within two or three of them nothing is unusual.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
