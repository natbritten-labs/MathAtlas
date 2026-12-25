'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { isSquareB, showBig } from '@/lib/number-theory/big';
import { chakravala, pell, power, rootFraction } from '@/lib/number-theory/pell';
import { Board, Caption, Key, Panels, Reading, Readings, Stage, clamp, dot, niceTicks, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const MOST = 500;
const PRESETS = [2, 13, 61, 109, 277, 421].map((d) => ({ value: String(d), label: String(d) }));
const minus = (n: bigint) => (n < 0 ? `−${showBig(-n)}` : showBig(n));
const digitsOf = (n: bigint) => n.toString().length;

/** The least solution of x² − dy² = 1 for every d at once, and the Indian cyclic method for one of them. */
export function PellEquationSolver() {
  const sizes = useMemo(() => Array.from({ length: MOST + 1 }, (_, d) => { const s = d > 1 ? pell(BigInt(d)) : null; return s ? digitsOf(s[0]) : 0; }), []);
  const [d, setD] = useState(61);
  const [reach, setReach] = useState(140);
  const [turn, setTurn] = useState(4);
  const [which, setWhich] = useState(1);
  const [records, setRecords] = useState(true);
  const D = BigInt(d);
  const square = isSquareB(D);
  const least = useMemo(() => pell(BigInt(d)), [d]);
  const cycle = useMemo(() => chakravala(BigInt(d)), [d]);
  const block = useMemo(() => rootFraction(BigInt(d))!, [d]);
  const solution = least && power(D, least, which);
  const at = cycle ? Math.min(turn, cycle.length - 1) : 0;
  const go = (n: number) => { setD(n); setTurn(0); setWhich(1); if (n > reach) setReach(MOST); };
  const best = useMemo(() => { let top = 0; return sizes.map((s) => (s > top ? ((top = s), true) : false)); }, [sizes]);
  const frame = (w: number, h: number) => ({ left: 34, right: w - 8, top: 20, bottom: h - 32 });
  return (
    <DemoFrame>
      <Board>
        <Caption>Digits in the smallest x, for every d up to {reach}. Drag to choose d.</Caption>
        <Stage
          height="clamp(220px, 36vw, 300px)"
          label={`Digits in the least solution for each d up to ${reach}. For d = ${d} there are ${sizes[d]}.`}
          deps={[d, reach, records]}
          onDrag={(e) => { const b = frame(e.w, e.h); go(clamp(Math.round(((e.x - b.left) / (b.right - b.left)) * reach), 2, reach)); }}
          onNudge={(r, u) => go(clamp(d + r + 10 * u, 2, reach))}
          draw={(ctx, w, h) => {
            const b = frame(w, h);
            const top = Math.max(...sizes.slice(0, reach + 1)) * 1.08;
            const X = (v: number) => b.left + (v / reach) * (b.right - b.left);
            const Y = (v: number) => b.bottom - (v / top) * (b.bottom - b.top);
            for (const v of niceTicks(0, top, 4)) { segment(ctx, b.left, Y(v), b.right, Y(v), INK.grid); text(ctx, String(v), b.left - 6, Y(v), { size: 11, align: 'right', colour: INK.dim }); }
            for (const v of niceTicks(0, reach, w < 480 ? 4 : 8)) if (v) text(ctx, String(v), Math.min(X(v), w - 14), b.bottom + 12, { size: 11, colour: INK.dim });
            text(ctx, 'digits', b.left, 9, { size: 11, align: 'left', colour: INK.dim });
            text(ctx, 'd', (b.left + b.right) / 2, h - 7, { size: 11, colour: INK.dim });
            const wide = Math.max(1, ((b.right - b.left) / reach) * 0.72);
            for (let k = 2; k <= reach; k++) if (sizes[k]) {
              ctx.fillStyle = k === d ? INK.white : best[k] && records ? INK.prime : alpha(INK.other, 0.6);
              const bar = k === d ? Math.max(3, wide) : wide;
              ctx.fillRect(X(k) - bar / 2, Y(sizes[k]), bar, b.bottom - Y(sizes[k]));
            }
            if (records) {
              let free = -Infinity;
              for (let k = reach; k > 10; k--) if (best[k] && Math.abs(X(k) - free) > 30) { text(ctx, String(k), clamp(X(k), 44, w - 16), Y(sizes[k]) - 9, { size: 11, halo: true, colour: INK.prime }); free = X(k); }
            }
            if (square) dot(ctx, X(d), b.bottom, 5, INK.bad);
          }}
        />
        {cycle ? (
          <Panels>
            <div>
              <Caption>The cyclic method: a² − {d}b² = k. Drive k to 1.</Caption>
              <Stage
                height="clamp(190px, 28vw, 240px)"
                label={`${cycle.length} stages of the cyclic method. At stage ${at + 1}, k is ${cycle[at].k}.`}
                deps={[cycle, at]}
                onDrag={(e) => setTurn(clamp(Math.floor(((e.x - 10) / (e.w - 20)) * cycle.length), 0, cycle.length - 1))}
                onNudge={(r) => setTurn(clamp(at + r, 0, cycle.length - 1))}
                draw={(ctx, w, h) => {
                  const top = Math.max(4, ...cycle.map((s) => Math.abs(Number(s.k))));
                  const step = (w - 20) / cycle.length;
                  const mid = h / 2;
                  segment(ctx, 10, mid, w - 10, mid, INK.axis);
                  cycle.forEach((s, i) => {
                    const v = Number(s.k);
                    const tall = (v / top) * (h / 2 - 22);
                    ctx.fillStyle = v === 1 ? INK.good : i === at ? INK.white : alpha(v < 0 ? INK.third : INK.other, 0.7);
                    ctx.fillRect(10 + i * step + step * 0.12, Math.min(mid, mid - tall), step * 0.76, Math.max(2, Math.abs(tall)));
                    if (step > 22 || i === at) text(ctx, minus(s.k), clamp(10 + (i + 0.5) * step, 14, w - 14), mid - tall + (v < 0 ? 10 : -10), { size: 12, mono: true, halo: true });
                  });
                }}
              />
            </div>
            <div className="min-w-0 space-y-2 rounded-lg p-3 font-mono text-sm" style={{ background: INK.panel }}>
              <Caption>Stage {at + 1} of {cycle.length}</Caption>
              <p className="break-words"><span style={{ color: INK.prime }}>{showBig(cycle[at].a, 60)}</span><sup>2</sup></p>
              <p className="break-words">− {d} × <span style={{ color: INK.other }}>{showBig(cycle[at].b, 60)}</span><sup>2</sup></p>
              <p>= <span style={{ color: cycle[at].k === BigInt(1) ? INK.good : INK.third }}>{minus(cycle[at].k)}</span></p>
              <p className="font-sans text-xs" style={{ color: INK.dim }}>√{d} = [{showBig(block.first)}; {block.block.slice(0, 16).map(String).join(', ')}{block.block.length > 16 ? ', …' : ''}], a block of {block.block.length} that repeats.</p>
            </div>
          </Panels>
        ) : null}
        <Key items={[[INK.prime, 'larger than for any smaller d'], [INK.white, 'chosen'], [INK.good, 'k = 1: solved']]} />
        <Readings>
          <Reading name={`x, solution ${which}`} colour={INK.prime}>{solution ? showBig(solution[0], 48) : 'none'}</Reading>
          <Reading name={`y, solution ${which}`} colour={INK.other}>{solution ? showBig(solution[1], 48) : 'none'}</Reading>
          <Reading name="Digits in x">{solution ? digitsOf(solution[0]) : '—'}</Reading>
          <Reading name="Check, x² − dy²" colour={INK.good}>{solution ? showBig(solution[0] ** BigInt(2) - D * solution[1] ** BigInt(2)) : '—'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Values of d" value={String(d)} options={PRESETS} onValueChange={(v) => go(Number(v))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="d" value={d} min={2} max={MOST} onValueChange={go} />
          <LabeledSlider label="Which solution" value={which} min={1} max={6} tone="blue" onValueChange={setWhich} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!cycle || at >= cycle.length - 1} onClick={() => setTurn(at + 1)}>Next stage</ActionButton>
          <ActionButton onClick={() => { const n = best.findIndex((v, k) => v && k > d); go(n > 0 ? n : 2); }}>Next record d</ActionButton>
          <ToggleButton pressed={reach === MOST} onPressedChange={(v) => { setReach(v ? MOST : 140); if (!v && d > 140) go(61); }}>Show all to {MOST}</ToggleButton>
          <ToggleButton pressed={records} onPressedChange={setRecords}>Mark records</ToggleButton>
        </div>
        <DemoCallout tone={square ? 'rose' : cycle && cycle[at].k === BigInt(1) ? 'emerald' : undefined}>
          {square
            ? `${d} is a square, so x² − ${d}y² is a difference of two squares. It is 1 only when y is 0.`
            : cycle![at].k === BigInt(1)
              ? `Solved after ${cycle!.length} ${cycle!.length === 1 ? 'stage' : 'stages'}, and the numbers match the ones from the continued fraction of √${d}. Multiplying x + y√${d} by itself gives every further solution.`
              : `Each stage combines the last one with a well-chosen new triple and divides out what they share. The size of k stays small, and it reaches 1 at stage ${cycle!.length}.`}
          {d === 61 ? ' Bhaskara II solved this case in 1150. Fermat set it as a challenge in 1657.' : ''}
        </DemoCallout>
        <DemoNote>Brahmagupta showed in 628 how to combine two solutions into a third. The cyclic method, chakravala, was described by Jayadeva and by Bhaskara II. Lagrange proved in 1768 that there is a solution for every d that is not a square.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
