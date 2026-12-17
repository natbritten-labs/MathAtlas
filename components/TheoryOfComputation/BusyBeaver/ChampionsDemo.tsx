'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { WRAP_STAT, useWidth } from '@/components/CollatzConjecture/shared/chart';
import { CHAMPIONS, TuringRun } from '@/lib/collatz/turing';
import { INK } from '../shared/palette';
import { useChunkLoop } from '../shared/useChunkLoop';
import { SpaceTime } from './SpaceTime';

/**
 * The busy beaver champions run live. Up to four states the whole run fits in a space-time
 * diagram. The five-state champion's 47,176,870 steps run in chunks, and a snapshot of the whole
 * tape is kept every 160,000 steps, so the run appears as a picture of its tape over time.
 */

const fmt = (v: number) => v.toLocaleString('en-US');
const SNAPSHOT_EVERY = 160_000;

interface Snapshot {
  step: number;
  from: number;
  cells: Uint8Array;
  head: number;
}

function TapeHistory({ snaps }: { snaps: Snapshot[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const lo = Math.min(0, ...snaps.map((s) => Math.min(s.from, s.head)));
  const hi = Math.max(1, ...snaps.map((s) => Math.max(s.from + s.cells.length, s.head + 1)));
  const span = hi - lo;
  const cols = Math.max(1, Math.min(span, Math.floor(width)));
  const rows = Math.max(1, snaps.length);
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx) return;
    c.width = cols;
    c.height = rows;
    const img = ctx.createImageData(cols, rows);
    const per = span / cols;
    snaps.forEach((s, r) => {
      const sums = new Float32Array(cols);
      for (let i = 0; i < s.cells.length; i++) if (s.cells[i]) sums[Math.min(cols - 1, Math.floor((s.from + i - lo) / per))]++;
      for (let x = 0; x < cols; x++) {
        const d = Math.min(1, sums[x] / Math.max(1, per));
        const k = (r * cols + x) * 4;
        // Blend the tape colour (sky) over the panel colour by the fraction of ones.
        img.data[k] = 17 + d * (56 - 17);
        img.data[k + 1] = 17 + d * (189 - 17);
        img.data[k + 2] = 42 + d * (248 - 42);
        img.data[k + 3] = 255;
      }
      const hx = Math.min(cols - 1, Math.floor((s.head - lo) / per));
      const k = (r * cols + hx) * 4;
      img.data[k] = 253;
      img.data[k + 1] = 224;
      img.data[k + 2] = 71;
    });
    ctx.putImageData(img, 0, 0);
  }, [snaps, cols, rows, span, lo]);
  return (
    <div ref={ref} className="w-full">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`The five-state champion's tape at ${snaps.length} moments, one row every ${fmt(SNAPSHOT_EVERY)} steps; brighter blue means more ones, the head in yellow.`}
        style={{ width: '100%', height: 300, imageRendering: 'pixelated', display: 'block', background: INK.panel }}
      />
      <div className="mt-1 flex justify-between text-[11px]" style={{ color: INK.dim }}>
        <span>cell {fmt(lo)}</span>
        <span>time runs down</span>
        <span>cell {fmt(hi - 1)}</span>
      </div>
    </div>
  );
}

function BigRun({ code, chunk }: { code: string; chunk: number }) {
  const run = useRef<TuringRun | null>(null);
  const snapsRef = useRef<Snapshot[]>([]);
  const [snaps, setSnaps] = useState<Snapshot[]>([]);
  const [running, setRunning] = useState(false);
  const [, setVersion] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  if (run.current === null) run.current = new TuringRun(code);

  useChunkLoop(box, running, () => {
    const r = run.current!;
    const next = (Math.floor(r.steps / SNAPSHOT_EVERY) + 1) * SNAPSHOT_EVERY;
    r.run(Math.min(chunk, next - r.steps));
    if (r.steps === next || r.halted) {
      const { from, cells } = r.nonBlank();
      snapsRef.current = [...snapsRef.current, { step: r.steps, from, cells, head: r.position }];
      setSnaps(snapsRef.current);
    }
    setVersion((v) => v + 1);
    if (r.halted) {
      setRunning(false);
      return false;
    }
    return true;
  });

  const r = run.current;
  const done = r.halted;
  return (
    <>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <TapeHistory snaps={snaps} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((v) => !v)} disabled={done}>
            {running ? 'Pause' : r.steps ? 'Continue' : 'Run'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              run.current = new TuringRun(code);
              snapsRef.current = [];
              setSnaps([]);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(r.steps)} label="Steps" className={WRAP_STAT} />
          <DemoStat value={fmt(r.ones)} label="Ones" />
          <DemoStat value={done ? 'halted' : `${((100 * r.steps) / 47_176_870).toFixed(0)}%`} label={done ? 'State' : 'Of the way'} tone={done ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={done ? 'emerald' : 'teal'}>
          {done
            ? `Halted after ${fmt(r.steps)} steps with ${fmt(r.ones)} ones. Heiner Marxen and Jürgen Buntrock found this machine in 1989; in 2024 the bbchallenge collaboration proved, checked in Coq, that no five-state machine that halts runs longer. So BB(5) = 47,176,870.`
            : r.steps === 0
              ? 'Press Run to follow the five-state champion for all 47,176,870 steps, a million or so per frame. Each row of the picture is the whole tape at one moment.'
              : `${fmt(r.steps)} steps. The machine lays down long blocks of ones and sweeps back and forth over them, each sweep a little wider: the steps grow roughly with the square of the tape’s width.`}
        </DemoCallout>
      </DemoControls>
    </>
  );
}

export function ChampionsDemo({ chunk = 1_500_000 }: { chunk?: number }) {
  const [id, setId] = useState('bb4');
  const champ = CHAMPIONS.find((c) => c.id === id) ?? CHAMPIONS[0];
  const options = CHAMPIONS.filter((c) => c.id !== 'bb3-ones');
  return (
    <DemoFrame>
      <div className="p-3 pb-0" style={{ background: INK.background }}>
        <OptionGroup aria-label="Champion" options={options.map((c) => ({ value: c.id, label: c.label }))} value={id} onValueChange={setId} />
      </div>
      {champ.id === 'bb5' ? (
        <BigRun code={champ.code} chunk={chunk} />
      ) : (
        <>
          <div className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
            <p className="font-mono text-sm" style={{ color: INK.data }}>
              {champ.code}
            </p>
            <SpaceTime code={champ.code} maxRows={120} />
          </div>
          <DemoControls>
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={champ.steps} label="Steps" tone="amber" />
              <DemoStat value={champ.ones} label="Ones left" />
              <DemoStat value={champ.code.split('_').length} label="States" />
            </div>
            <DemoCallout>{`${champ.note} Time runs down the diagram, one row per step; ones are sky blue and the head is yellow.`}</DemoCallout>
            <DemoNote>Machines in bbchallenge notation: for each state, the rule on reading 0 then on reading 1 (write, move, next state; Z halts).</DemoNote>
          </DemoControls>
        </>
      )}
    </DemoFrame>
  );
}
