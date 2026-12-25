'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { indexOfEdge, makeGraph, withEdge, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { matchSides } from '@/lib/graph-theory/matching';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { DemoCallout, INK, label, list, several } from '../shared/kit';

const PEOPLE = ['Ada', 'Ben', 'Cleo', 'Dev', 'Elif', 'Finn', 'Gita'];
const JOBS = ['Baker', 'Pilot', 'Nurse', 'Carpenter', 'Gardener', 'Translator', 'Welder'];
const N = 7;
const at: Pt[] = [...Array.from({ length: N }, (_, i): Pt => [-0.52, -0.9 + (1.8 * i) / (N - 1)]), ...Array.from({ length: N }, (_, i): Pt => [0.52, -0.9 + (1.8 * i) / (N - 1)])];
const pairs = (knows: number[][]) => makeGraph(2 * N, knows.flatMap((k, i) => k.map((j) => [i, N + j])));
const STARTS: Record<string, { name: string; knows: number[][] }> = {
  trap: { name: 'A hidden trap', knows: [[0, 1], [1, 2, 4], [0, 2], [0, 1, 2], [1, 2], [3, 4, 5], [2, 4, 5, 6]] },
  works: { name: 'It works out', knows: [[0, 1], [1, 2, 4], [0, 2], [0, 3], [1, 5], [3, 4, 5], [2, 6]] },
  loner: { name: 'Two after one job', knows: [[2], [0, 1, 3], [2], [3, 4], [1, 4, 5], [5, 6], [0, 6]] },
};

export function HallsCondition() {
  const [graph, setGraph] = useState<Graph>(() => pairs(STARTS.trap.knows));
  const [start, setStart] = useState('trap');
  const [seed, setSeed] = useState(1);
  const [chosen, setChosen] = useState<ReadonlyMap<number, number>>(new Map([[0, 7], [1, 8]]));
  const [train, setTrain] = useState(false);
  const [show, setShow] = useState(false);
  const knows = useMemo(() => {
    const out: number[][] = Array.from({ length: N }, () => []);
    for (const [a, b] of graph.edges) out[a].push(b - N);
    return out;
  }, [graph]);
  const best = useMemo(() => matchSides(knows, N), [knows]);
  const taken = new Map([...chosen].map(([a, b]) => [b, a]));
  const pick = (a: number, b: number) => {
    const [p, j] = a < b ? [a, b] : [b, a];
    if (p >= N || j < N) return;
    const k = indexOfEdge(graph, p, j);
    if (train) {
      setGraph(k >= 0 ? withoutEdge(graph, k) : withEdge(graph, p, j));
      setStart('');
      if (chosen.get(p) === j) setChosen(new Map([...chosen].filter(([q]) => q !== p)));
      return;
    }
    if (k < 0) return;
    const next = new Map([...chosen].filter(([q, i]) => q !== p && i !== j));
    if (chosen.get(p) !== j) next.set(p, j);
    setChosen(next);
  };
  const load = (g: Graph, name: string) => (setGraph(g), setStart(name), setChosen(new Map()), setShow(false));
  /** One longer pairing than the reader's, found by changing pairs along a path that alternates. */
  const oneMore = () => {
    for (const s of Array.from({ length: N }, (_, i) => i).filter((i) => !chosen.has(i))) {
      const from = new Map<number, number>();
      const queue = [s];
      for (const v of queue) {
        for (const j of knows[v].map((x) => x + N)) {
          if (from.has(j)) continue;
          from.set(j, v);
          if (taken.has(j)) {
            queue.push(taken.get(j)!);
            continue;
          }
          const next = new Map(chosen);
          for (let w: number | undefined = j; w !== undefined; ) {
            const p: number = from.get(w)!;
            const old = next.get(p);
            next.set(p, w);
            w = old;
          }
          return setChosen(next);
        }
      }
    }
  };
  const stuck = show ? best.stuck : null;
  const names = (over: Pen) => {
    for (let i = 0; i < N; i++) {
      label(over.ctx, PEOPLE[i], over.x(at[i][0]) - 18, over.y(at[i][1]), INK.text, 'right', '13px ui-sans-serif, system-ui, sans-serif');
      label(over.ctx, JOBS[i], over.x(at[N + i][0]) + 18, over.y(at[N + i][1]), INK.text, 'left', '13px ui-sans-serif, system-ui, sans-serif');
    }
  };
  const full = chosen.size === best.size;
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        over={names}
        onLink={pick}
        onEdge={(k) => pick(...graph.edges[k])}
        node={(v) => ({
          r: 10,
          fill: stuck && (v < N ? stuck.left.includes(v) : stuck.right.includes(v - N)) ? INK.warn : (v < N ? chosen.has(v) : taken.has(v)) ? INK.pick : v < N ? INK.node : INK.other,
        })}
        edge={(k) => {
          const [p, j] = graph.edges[k];
          if (chosen.get(p) === j) return { colour: INK.pick, width: 6 };
          return stuck?.left.includes(p) ? { colour: INK.warn, width: 2.5 } : { width: 1.8 };
        }}
        className="h-[400px] sm:h-[480px]"
        label="Seven people and seven jobs, joined where the person can do the job."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Situation" value={start} onValueChange={(k) => load(pairs(STARTS[k].knows), k)} options={Object.entries(STARTS).map(([value, s]) => ({ value, label: s.name }))} />
          <ActionButton
            onClick={() => {
              const rand = makeRandom(seed);
              setSeed(seed + 1);
              load(pairs(Array.from({ length: N }, () => Array.from({ length: N }, (_, j) => j).filter(() => rand() < 0.32))), '');
            }}
          >
            By chance
          </ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Tool" value={train ? 'train' : 'hire'} onValueChange={(v) => setTrain(v === 'train')} options={[{ value: 'hire', label: 'Give out jobs' }, { value: 'train', label: 'Change who can do what' }]} />
          <ActionButton primary onClick={oneMore} disabled={full}>Place one more</ActionButton>
          <ActionButton onClick={() => setChosen(new Map())} disabled={!chosen.size}>Clear</ActionButton>
          <ToggleButton pressed={show} onPressedChange={setShow} disabled={!best.stuck}>Show the reason</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${chosen.size} of ${N}`} label="people with a job (amber)" />
          <DemoStat value={best.size} label="the most that can have one" />
          <DemoStat value={best.stuck ? 'yes' : 'no'} label="somebody must go without" alarming={!!best.stuck} />
        </div>
        <DemoCallout tone={stuck ? 'rose' : undefined}>
          {stuck
            ? stuck.right.length === 0
              ? `${list(stuck.left.map((v) => PEOPLE[v]))} can do none of these jobs.`
              : `${list(stuck.left.map((v) => PEOPLE[v]))} are ${stuck.left.length} people, and between them they can do only ${several(stuck.right.length, 'job')}: ${list(stuck.right.map((j) => JOBS[j].toLowerCase()))}. However you arrange it, one of them goes without.`
            : chosen.size === N
              ? 'Everybody has a job.'
              : full
                ? `${several(chosen.size, 'person has a job', 'people have jobs')}, and no arrangement places more. Ask for the reason.`
                : train
                  ? 'Drag from a person to a job to teach or unteach it. Can you make everyone employable with a single new skill?'
                  : 'Tap a line to give that person that job. A gain may need changes: somebody moves to another job so that somebody else can have theirs.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
