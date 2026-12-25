'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type Library, reach, schedule, total } from '@/lib/proof-assistants/mathlib';
import { Axes, Board, Caption, Key, PixelSvg, Stat, Stats, linear, niceTicks, pathThrough, plural } from '../shared/Kit';
import { MathlibSource, WithLibrary } from '../shared/MathlibData';
import { INK } from '../shared/palette';

const WORKERS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128];
const CHANGES = [
  { value: 'all', label: 'Everything' },
  { value: 'Order.Basic', label: 'After a change to Order.Basic' },
  { value: 'Topology.Basic', label: 'After a change to Topology.Basic' },
  { value: 'NumberTheory.Real.Irrational', label: 'After a change to √2' },
];
const round = (x: number) => (x < 10 ? x.toFixed(1) : String(Math.round(x)));

function Check({ lib }: { lib: Library }) {
  const [change, setChange] = useState('all');
  const [k, setK] = useState(5);
  const { runs, files } = useMemo(() => {
    let only: Uint8Array | undefined;
    if (change !== 'all') {
      const from = lib.names.indexOf(change);
      only = reach(lib.usedBy, from);
      only[from] = 1;
    }
    return { runs: WORKERS.map((w) => schedule(lib, w, only)), files: only ? total(only) : lib.names.length };
  }, [lib, change]);
  const workers = WORKERS[k];
  const now = runs[k];
  const speed = now.work / now.span;
  const limit = now.work / now.chain;
  const idle = 1 - now.work / (workers * now.span);
  return (
    <DemoFrame>
      <Board>
        <Stats>
          <Stat value={files.toLocaleString('en-US')} label="files to check" />
          <Stat value={now.work.toLocaleString('en-US')} label="lines to check" />
          <Stat value={`${round(speed)} ×`} label={`as fast as one worker, with ${workers}`} tone={INK.picked} />
          <Stat value={`${Math.round(100 * idle)}%`} label="of the workers’ time spent waiting" tone={idle > 0.3 ? INK.axiom : undefined} />
        </Stats>
        <PixelSvg height={210} label={`Speed for each number of workers. The limit is ${round(limit)} times.`}>
          {(w, h) => {
            const box = { left: 40, right: w - 14, top: 28, bottom: h - 34 };
            const top = Math.max(2, limit * 1.15);
            const x = linear(0, 7, box.left + 8, box.right);
            const y = linear(0, top, box.bottom, box.top);
            const at = (n: number) => x(Math.log2(n));
            const line = WORKERS.map((n, i) => [at(n), y(runs[i].work / runs[i].span)] as const);
            const ideal = WORKERS.filter((n) => n <= top).map((n) => [at(n), y(n)] as const);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 1, 2, 3, 4, 5, 6, 7]} yTicks={niceTicks(0, top, 4)} xLabel="workers" yLabel="times faster than one worker" formatX={(v) => String(2 ** v)} />
                <path d={pathThrough(ideal)} fill="none" stroke={INK.slate} strokeDasharray="4 4" />
                <line x1={box.left} x2={box.right} y1={y(limit)} y2={y(limit)} stroke={INK.axiom} strokeDasharray="6 4" strokeWidth={1.5} />
                <path d={pathThrough(line)} fill="none" stroke={INK.known} strokeWidth={2} />
                {line.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={i === k ? 6 : 3} fill={i === k ? INK.picked : INK.known} />)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.known, 'what is reached'], [INK.slate, 'if work could always be shared'], [INK.axiom, `no number of workers does better: ${round(limit)} ×`]]} />
        <Caption>Workers busy, from the start to the end of the job</Caption>
        <PixelSvg height={90} label={`Workers busy over time, at most ${workers}`}>
          {(w, h) => now.busy.map((b, i) => <rect key={i} x={(i * w) / 100} y={h - (b / workers) * h} width={w / 100 - 0.5} height={(b / workers) * h} fill={INK.type} />)}
        </PixelSvg>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="What to check" options={CHANGES} value={change} onValueChange={setChange} />
        <LabeledSlider label="Workers" value={k} min={0} max={WORKERS.length - 1} displayValue={`${workers}`} onValueChange={setK} />
        <DemoCallout tone={speed > 0.97 * limit ? 'amber' : undefined}>
          {speed > 0.97 * limit
            ? `This is as fast as it gets. One chain of ${now.chain.toLocaleString('en-US')} lines has to be checked in order, and more workers only wait for it.`
            : `${plural(workers, 'worker')}, ${round(speed)} times the speed. A file can be checked as soon as everything it imports is done, and there is still plenty to share out.`}
        </DemoCallout>
        <MathlibSource lib={lib}>We count one line as one unit of time. Real files differ enormously, so the shape is right and the numbers are rough. Some of the proofs in “A Million Lines” were checked on 80 threads at once.</MathlibSource>
      </DemoControls>
    </DemoFrame>
  );
}
export const CheckItAgain = () => <WithLibrary>{(lib) => <Check lib={lib} />}</WithLibrary>;
