'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { SkipGram, nearestWords } from '@/lib/machine-learning/embeddings';
import { pca, project } from '@/lib/machine-learning/pca';
import { PlaneView, Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { placeLabels } from '../shared/labels';
import { useTrainer } from '../shared/useTrainer';
import { GROUPS, corpus } from './corpus';

/**
 * Skip-gram with negative sampling trained live on a constructed corpus. Every word gets a
 * 16-number vector; the plot shows the plotted words' vectors projected onto their two principal
 * components, recomputed as training runs.
 */

const MAX_PASSES = 12;
const CHUNK = 150;

export function SkipGramDemo() {
  const { text, vocab, ids } = corpus();
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useState(true);
  const [focus, setFocus] = useState('king');
  const model = useRef<{ sg: SkipGram; seed: number; history: [number, number][] } | null>(null);
  if (model.current?.seed !== seed) model.current = { sg: new SkipGram(ids, vocab.words.length, 16, 2, 5, seed, vocab.counts), seed, history: [] };
  const ref = useRef<HTMLDivElement>(null);
  useTrainer(
    ref,
    running,
    () => {
      const m = model.current!;
      if (m.sg.pairsSeen >= MAX_PASSES * ids.length * 4) return false;
      const l = m.sg.train(CHUNK, 0.05);
      if (m.history.length === 0 || m.sg.pairsSeen - m.history[m.history.length - 1][0] > 4000) m.history.push([m.sg.pairsSeen, l]);
      return true;
    },
    () => setRunning(false),
    6,
  );
  const sg = model.current!.sg;
  const shown = GROUPS.flatMap((g) => g.words.filter((w) => vocab.index.has(w)).map((w) => ({ w, colour: g.colour, id: vocab.index.get(w)! })));
  // Recomputed every frame: a PCA of about 20 vectors in 16 dimensions is cheap.
  const vecs = shown.map((s) => sg.input[s.id]);
  const basis = pca(vecs);
  const raw = vecs.map((v) => project(basis, v, 2));
  // PCA fixes each axis only up to sign, and as the vectors train the sign would flip from frame
  // to frame. Orient the picture by meaning instead: people on the left, animals at the top.
  const groupMean = (g: number, axis: number) => {
    const idx = shown.map((s, i) => (s.colour === GROUPS[g].colour ? i : -1)).filter((i) => i >= 0);
    return idx.reduce((t, i) => t + raw[i][axis], 0) / Math.max(1, idx.length);
  };
  const flip = [groupMean(0, 0) > 0 ? -1 : 1, groupMean(1, 1) < 0 ? -1 : 1];
  const coords = raw.map((c) => [c[0] * flip[0], c[1] * flip[1]]);
  const span = Math.max(1e-6, ...coords.flatMap((c) => c.map(Math.abs))) * 1.25;
  const fid = vocab.index.get(focus)!;
  const near = nearestWords(sg.input, sg.input[fid], 5, [fid]);
  const passes = sg.pairsSeen / (ids.length * 4);
  const sentences = text.split('. ').slice(0, 4);

  const callout =
    passes < 0.3 ? (
      <>The vectors start random, so the plot is a jumble and the nearest neighbours of &ldquo;{focus}&rdquo; are arbitrary. Training has just begun.</>
    ) : (
      <>
        After {passes.toFixed(1)} passes over the text, the nearest words to &ldquo;{focus}&rdquo; are {near.map((n) => `${vocab.words[n.id]} (${n.sim.toFixed(2)})`).join(', ')}.
        Nothing told the model that a cat and a dog are both animals; they simply turn up in the same kinds of sentences, so the training pushes their vectors to predict the
        same neighbours.
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={{ x0: -span, x1: span, y0: -span, y1: span }}
          axes={false}
          label="Word vectors projected to two dimensions, coloured by kind of word"
          points={shown.map((s, i) => ({ x: coords[i][0], y: coords[i][1], fill: s.colour, r: s.w === focus ? 6 : 4, ring: s.w === focus ? INK.pick : undefined }))}
          onTap={(x, y) => {
            let best = 0;
            coords.forEach((c, i) => {
              if (Math.hypot(c[0] - x, c[1] - y) < Math.hypot(coords[best][0] - x, coords[best][1] - y)) best = i;
            });
            setFocus(shown[best].w);
          }}
        >
          {({ sx, sy, size }) => {
            const labels = placeLabels(
              shown.map((s, i) => ({ x: sx(coords[i][0]), y: sy(coords[i][1]), text: s.w })),
              size,
              size,
              FONT.tick,
            );
            return (
              <g fontSize={FONT.tick} fill={INK.text}>
                {shown.map((s, i) => (
                  <g key={s.w}>
                    {labels[i].moved && <line x1={sx(coords[i][0])} y1={sy(coords[i][1])} x2={labels[i].x} y2={labels[i].y - FONT.tick / 2} stroke={INK.grid} />}
                    <text x={labels[i].x} y={labels[i].y} textAnchor={labels[i].anchor}>
                      {s.w}
                    </text>
                  </g>
                ))}
              </g>
            );
          }}
        </PlaneView>
        <Legend items={GROUPS.map((g) => ({ colour: g.colour, label: g.name }))} />
      </div>
      <DemoControls>
        <OptionGroup<string>
          aria-label="Word whose neighbours to list"
          value={focus}
          onValueChange={setFocus}
          options={['king', 'girl', 'cat', 'cheese', 'palace'].map((w) => ({ value: w, label: w }))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Train'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setRunning(true);
            }}
          >
            Restart from random vectors
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={vocab.words.length.toString()} label="words in the vocabulary" />
          <DemoStat value={passes.toFixed(1)} label="passes over the text" />
          <DemoStat value={sg.loss.toFixed(2)} label="loss per pair (nats)" />
        </div>
        <LineChart
          label="Skip-gram loss against word pairs seen"
          xLabel="pairs seen"
          yLabel="loss"
          height={150}
          xDomain={[0, Math.max(50000, sg.pairsSeen)]}
          formatX={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
          series={[{ points: model.current!.history, colour: INK.model }]}
        />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Tap a word in the plot, or pick one above. The corpus is {ids.length.toLocaleString('en-US')} words of constructed sentences such as &ldquo;{sentences[0]}&rdquo; and
          &ldquo;{sentences[1]}&rdquo;. Window 2, 5 negative samples, 16 dimensions, learning rate 0.05; the 2D view is a PCA of the plotted words&apos; vectors.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
