'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeGraph, neighbours, type Graph } from '@/lib/graph-theory/graph';
import { newcomers, regular, smallWorld } from '@/lib/graph-theory/random';
import { finalSize, HEALTHY, ILL, outbreak, protect, PROTECTED, spread, type Outbreak, type Rule } from '@/lib/graph-theory/spreading';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { NetworkView, bytes, makeNet } from '../shared/NetworkView';
import { useLayout } from '../shared/useLayout';
import { DemoCallout, INK, Key, Legend, chart, count, percent, polyline, useCanvas, useSimLoop } from '../shared/kit';

const N = 1200;
const NETS = {
  hubs: ['With hubs', () => makeGraph(N, newcomers(N, 2, true, makeRandom(2)))],
  even: ['Four links each', () => regular(N, 4, makeRandom(2))],
  ring: ['Mostly neighbours', () => smallWorld(N, 2, 0.03, makeRandom(2))],
} as const satisfies Record<string, readonly [string, () => Graph]>;
type Kind = keyof typeof NETS;
const RULES: Record<Rule, string> = { random: 'Anyone', friend: 'A friend of anyone', hubs: 'The best connected' };
const NAMES = Object.keys(RULES) as Rule[];
const RUNS = 120;
const LOOK = { healthy: '#64748b', ill: INK.warn, past: INK.pick, safe: INK.other };

export function AnOutbreak() {
  const box = useRef<HTMLDivElement>(null);
  const rand = useRef(makeRandom(3));
  const [kind, setKind] = useState<Kind>('hubs');
  const [rule, setRule] = useState<Rule>('random');
  const [share, setShare] = useState(10);
  const [rate, setRate] = useState(0.8);
  const graph = useMemo(() => NETS[kind][1](), [kind]);
  const adj = useMemo(() => neighbours(graph), [graph]);
  const shield = useMemo(() => protect(graph, Math.round((share / 100) * N), rule, makeRandom(9)), [graph, share, rule]);
  const begin = (safe: readonly number[]) => {
    const inside = new Set(safe);
    // Ten at once, so that it seldom dies out by bad luck in the first moments.
    const first = new Set<number>();
    while (first.size < Math.min(10, N - inside.size)) {
      const v = Math.floor(rand.current() * N);
      if (!inside.has(v)) first.add(v);
    }
    return outbreak(N, [...first], safe);
  };
  const [now, setNow] = useState<{ o: Outbreak; past: [number, number][] }>(() => {
    const o = begin(shield);
    const past: [number, number][] = [[0, o.ill / N]];
    while (o.time < 1.9 && o.ill) {
      spread(o, adj, 0.8, 0.1, rand.current);
      past.push([o.time, o.ill / N]);
    }
    return { o, past };
  });
  const [run, setRun] = useState(false);
  const net = useMemo(() => {
    const out = makeNet(N, graph.edges);
    out.edgeColour = new Uint8Array(4 * graph.edges.length);
    return out;
  }, [graph]);
  const layout = useLayout(net, graph.edges, 4);
  useMemo(() => {
    const [healthy, ill, past, safe] = Object.values(LOOK).map(bytes);
    const [quiet, used] = [bytes('rgba(148, 163, 184, 0.16)'), bytes('rgba(251, 191, 36, 0.6)')];
    const { state, from } = now.o;
    for (let v = 0; v < N; v++) {
      net.colour.set(state[v] === HEALTHY ? healthy : state[v] === ILL ? ill : state[v] === PROTECTED ? safe : past, 4 * v);
      net.size[v] = (state[v] === ILL ? 2.6 : 1.6) + 0.5 * Math.sqrt(adj[v].length);
    }
    graph.edges.forEach(([a, b], i) => net.edgeColour.set(from[a] === b || from[b] === a ? used : quiet, 4 * i));
  }, [net, now, graph, adj]);
  useSimLoop((dt) => {
    const o = { ...now.o, state: now.o.state.slice(), passed: now.o.passed.slice(), from: now.o.from.slice() };
    spread(o, adj, rate, 0.9 * dt, rand.current);
    setNow({ o, past: [...now.past, [o.time, o.ill / N]] });
    if (!o.ill) setRun(false);
  }, run, box);
  const restart = (safe: readonly number[], go = false) => {
    const o = begin(safe);
    setNow({ o, past: [[0, o.ill / N]] });
    setRun(go);
  };
  const change = (next: { kind?: Kind; rule?: Rule; share?: number }) => {
    const [k, r, s] = [next.kind ?? kind, next.rule ?? rule, next.share ?? share];
    setKind(k);
    setRule(r);
    setShare(s);
    restart(protect(NETS[k][1](), Math.round((s / 100) * N), r, makeRandom(9)));
  };
  /** Mean final sizes for the three rules under these settings, from many runs that are not shown. */
  const settings = `${kind} ${share} ${rate}`;
  const [test, setTest] = useState<{ settings: string; runs: number; sums: number[] }>({ settings, runs: 0, sums: [0, 0, 0] });
  const tested = test.settings === settings ? test : { settings, runs: 0, sums: [0, 0, 0] };
  useSimLoop(() => {
    const sums = tested.sums.slice();
    for (let i = 0; i < 3; i++) {
      NAMES.forEach((r, j) => {
        const safe = new Set(protect(graph, Math.round((share / 100) * N), r, rand.current));
        const first = new Set<number>();
        while (first.size < Math.min(10, N - safe.size)) {
          const v = Math.floor(rand.current() * N);
          if (!safe.has(v)) first.add(v);
        }
        sums[j] += finalSize(adj, rate, [...first], safe, rand.current) / N;
      });
    }
    setTest({ settings, runs: tested.runs + 3, sums });
  }, tested.runs < RUNS, box);
  const canvas = useCanvas((ctx, w, h) => {
    const last = Math.max(8, now.o.time);
    const top = Math.max(0.1, ...now.past.map((p) => p[1])) * 1.15;
    const plot = chart(ctx, w, h, { x: [0, last], y: [0, top], xName: 'time, in mean durations of an illness', yName: 'ill at the same time', fmtY: (v) => percent(v, 0) });
    polyline(ctx, now.past.map(([t, v]): [number, number] => [plot.x(t), plot.y(v)]), INK.warn, 2.5);
  }, [now]);
  const ever = now.o.everIll / N;
  const means = tested.sums.map((s) => (tested.runs ? s / tested.runs : 0));
  return (
    <DemoFrame>
      <div ref={box}>
        <NetworkView net={net} version={now} moving onFrame={layout.tick} onGrab={layout.grab} fitKey={kind} label={`A network of ${count(N)} vertices. ${now.o.ill} are ill and ${now.o.everIll} have ever been.`} />
        <canvas ref={canvas} role="img" aria-label={`${percent(now.o.ill / N, 0)} are ill now.`} className="block h-[180px] w-full border-t border-white/10" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <Legend>
          <Key dot colour={LOOK.healthy}>healthy</Key>
          <Key dot colour={LOOK.ill}>ill</Key>
          <Key dot colour={LOOK.past}>recovered</Key>
          <Key dot colour={LOOK.safe}>protected</Key>
        </Legend>
        <OptionGroup aria-label="Network" value={kind} onValueChange={(k) => change({ kind: k })} options={(Object.keys(NETS) as Kind[]).map((k) => ({ value: k, label: NETS[k][0] }))} />
        <OptionGroup aria-label="Who is protected" value={rule} onValueChange={(r) => change({ rule: r })} options={NAMES.map((r) => ({ value: r, label: RULES[r] }))} />
        <LabeledSlider label="Share protected" value={share} displayValue={`${share}%`} min={0} max={50} step={1} onValueChange={(s) => change({ share: s })} />
        <LabeledSlider label="Passed along each link, per duration of an illness" value={rate} displayValue={rate.toFixed(2)} min={0.1} max={3} step={0.05} onValueChange={setRate} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (now.o.ill ? setRun(!run) : restart(shield, true))}>{run ? 'Pause' : now.o.ill ? 'Let it spread' : 'Start another'}</ActionButton>
          <ActionButton onClick={() => restart(shield)}>Back to the start</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(now.o.ill)} label="ill now" />
          <DemoStat value={percent(ever, 0)} label="of the network was ever ill" />
        </div>
        <div className="space-y-2" role="group" aria-label="Mean outcome by rule">
          <p className="text-sm text-muted-foreground">Ever ill on average with these settings, from {tested.runs} runs for each rule:</p>
          {NAMES.map((r, j) => (
            <div key={r} className="grid grid-cols-[8.5rem_1fr_3rem] items-center gap-2 text-sm">
              <span>{RULES[r]}</span>
              <span className="h-3 overflow-hidden rounded bg-muted"><span className="block h-full rounded" style={{ width: `${100 * means[j]}%`, background: r === rule ? INK.warn : '#94a3b8' }} /></span>
              <span className="text-right font-mono tabular-nums">{percent(means[j], 0)}</span>
            </div>
          ))}
        </div>
        <DemoCallout>
          {kind === 'hubs'
            ? 'In a network with hubs it matters a great deal who is protected. A friend of a random person tends to be better connected than that person, so asking for a friend finds hubs without a map of the network.'
            : kind === 'even'
              ? 'Here everyone has four links, so a friend is no better connected than anyone else. The three rules do about equally well.'
              : 'Nearly all links lead to neighbours, so it moves along like a fire along a fuse, and jumps only where there is a shortcut. The numbers of links hardly differ, and the rules hardly differ either.'}
        </DemoCallout>
        <DemoNote>A model with three states and one rate, meant to show how the shape of a network matters. It describes no real disease and is no basis for decisions about health.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
