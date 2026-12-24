'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fitness, interior, replicatorPath } from '@/lib/game-theory/evolution';
import { LIZARDS } from '@/lib/game-theory/data/experiments';
import { Board, DragSvg, Key, Panels, PixelSvg, ReadTable, Axes, TriangleFrame, linear, makeTriangle, pathThrough, percent, plain } from '../shared/Kit';
import { INK, TRIO } from '../shared/palette';

const LIZARD_COLOURS = ['#fb923c', '#60a5fa', '#fde047'] as const;
const GAMES = {
  rps: { name: 'Rock, paper, scissors', names: ['rock', 'paper', 'scissors'], colours: TRIO as readonly string[], time: 60 },
  lizards: { name: 'Lizards', names: ['orange', 'blue', 'yellow'], colours: LIZARD_COLOURS as readonly string[], time: 700 },
} as const;
type Name = keyof typeof GAMES;

/** Three kinds that beat one another in a ring, as a flow on the triangle of possible populations. */
export function FlowOnATriangle() {
  const [name, setName] = useState<Name>('rps');
  const [win, setWin] = useState(10);
  const [start, setStart] = useState([0.6, 0.25, 0.15]);
  const { names, colours, time } = GAMES[name];
  const a = useMemo(() => {
    const w = win / 10;
    return name === 'lizards' ? LIZARDS.payoffs.map((r) => [...r]) : [[0, -1, w], [w, 0, -1], [-1, w, 0]];
  }, [name, win]);
  const path = useMemo(() => replicatorPath(a, start, time, 900), [a, start, time]);
  const mid = interior(a);
  const grid = useMemo(() => {
    const out: { p: number[]; d: number[]; fast: number }[] = [];
    for (let i = 1; i < 9; i++) for (let j = 1; i + j < 10; j++) {
      const p = [i / 10, j / 10, 1 - (i + j) / 10];
      const f = fitness(a, p);
      const mean = f.reduce((s, v, k) => s + v * p[k], 0);
      const d = p.map((v, k) => v * (f[k] - mean));
      out.push({ p, d, fast: Math.hypot(...d) });
    }
    return out;
  }, [a]);
  const end = path[path.length - 1];
  const gap = mid ? Math.max(...end.map((v, i) => Math.abs(v - mid[i]))) : 1;
  const nudge = (r: number, u: number) => setStart((p) => {
    const t = Math.min(0.98, Math.max(0.01, p[0] + 0.02 * u));
    const c = Math.min(0.99 - t, Math.max(0.01, p[2] + 0.02 * r - 0.01 * u));
    return [t, 1 - t - c, c];
  });
  const put = (p: number[]) => {
    // Keep every kind present, however faintly.
    const q = p.map((v) => Math.max(0.01, v));
    const s = q.reduce((x, y) => x + y, 0);
    setStart(q.map((v) => v / s));
  };

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <DragSvg height={(w) => Math.min(320, w * 0.95)} label={`Starting from ${start.map((v, i) => `${names[i]} ${percent(v)}`).join(', ')}.`} onDrag={(px, py, w, h) => put(makeTriangle(w, h).read(px, py))} onNudge={nudge}>
            {(w, h) => {
              const t = makeTriangle(w, h);
              const from = t.point(start);
              const to = t.point(end);
              const centre = mid && t.point(mid);
              return (
                <>
                  <TriangleFrame t={t} names={names.map((n) => `all ${n}`)} colours={colours} />
                  {grid.map(({ p, d, fast }, i) => {
                    if (fast < 1e-9) return null;
                    const [x1, y1] = t.point(p);
                    const [x2, y2] = t.point(p.map((v, k) => v + (0.045 * d[k]) / fast));
                    return <g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.dim} opacity={0.7} /><circle cx={x2} cy={y2} r={1.8} fill={INK.dim} /></g>;
                  })}
                  <path d={pathThrough(path.map((p) => t.point(p)))} fill="none" stroke={INK.good} strokeWidth={2} />
                  {centre && <circle cx={centre[0]} cy={centre[1]} r={5} fill={INK.solved} />}
                  <circle cx={from[0]} cy={from[1]} r={8} fill="none" stroke={INK.text} strokeWidth={3} />
                  <circle cx={to[0]} cy={to[1]} r={4.5} fill={INK.good} />
                </>
              );
            }}
          </DragSvg>
          <div className="space-y-2">
            <PixelSvg height={190} label="Share of each kind over time.">
              {(w, h) => {
                const box = { left: 40, right: w - 16, top: 26, bottom: h - 22 };
                const x = linear(0, path.length - 1, box.left, box.right);
                const y = linear(0, 1, box.bottom, box.top);
                return (
                  <>
                    <Axes box={box} x={x} y={y} xTicks={[]} yTicks={[0, 0.5, 1]} yLabel="share of each kind, over time" formatY={(v) => `${v * 100}%`} />
                    {colours.map((c, k) => <path key={c} d={pathThrough(path.filter((_, i) => i % 3 === 0).map((p, i) => [x(3 * i), y(p[k])]))} fill="none" stroke={c} strokeWidth={2} />)}
                  </>
                );
              }}
            </PixelSvg>
            <ReadTable a={a} rows={names} cols={names} format={(v) => (name === 'lizards' ? v.toFixed(2) : plain(v))} />
          </div>
        </Panels>
        <Key items={[[INK.text, 'ring: start'], [INK.good, 'the path, ending at the green dot'], [INK.solved, 'balance'], [INK.dim, 'which way each population moves']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Game" value={name} onValueChange={(n) => { setName(n); setStart(n === 'rps' ? [0.6, 0.25, 0.15] : [0.7, 0.2, 0.1]); }} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
        <LabeledSlider label="Gain from a win, when a loss costs 1" value={win} displayValue={plain(win / 10)} min={5} max={20} disabled={name === 'lizards'} onValueChange={setWin} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={mid ? mid.map((v) => Math.round(100 * v)).join(' / ') : 'none'} label={`balance, in %: ${names.join(' / ')}`} tone="amber" />
          <DemoStat value={end.map((v) => Math.round(100 * v)).join(' / ')} label="at the end of the path, in %" tone="emerald" />
        </div>
        <DemoCallout tone={name === 'lizards' ? 'orange' : win > 10 ? 'emerald' : win < 10 ? 'rose' : 'violet'}>
          {name === 'lizards'
            ? `Male side-blotched lizards come in three throat colours, each with its own way of holding ground or stealing matings. In this measured table every colour does worse than both of the others when it is common, so the population ${gap < 0.03 ? 'winds in to a balance' : 'is winding in to a balance'}. In the wild the colours still rise and fall in turn over a few years.`
            : win > 10
              ? 'Wins are worth more than losses cost, so mixed populations do well and the path winds in to a third each.'
              : win < 10
                ? 'Losses cost more than wins bring. The path winds outwards: each kind nearly vanishes in turn, by more each time. In a real, finite population one of them would soon be gone.'
                : 'Wins and losses balance exactly. The path closes on itself and the three kinds rise and fall for ever, without ever reaching the balance.'}
        </DemoCallout>
        <DemoNote>Rows are the kind being scored, columns the kind it lives among. Lizards: Friedman, Magnani, Paranjpe and Sinervo, PLOS ONE 12 (2017), e0184052, Figure 2(b), CC BY 4.0, at average density and temperature. The cycle was first reported by Sinervo and Lively, Nature 380 (1996), 240–243. A mix can be a Nash equilibrium without drawing populations to it, as the first game shows.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
