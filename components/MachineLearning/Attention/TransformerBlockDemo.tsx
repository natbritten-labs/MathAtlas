'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { mulberry32, randn } from '@/lib/rl/random';
import { GPT2_SMALL, sinusoidalPositions, transformerBlock, transformerParameters } from '@/lib/machine-learning/attention';
import { MatrixGrid, sequentialColour } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * Where a transformer's parameters live, for any number of layers and width (GPT-2's vocabulary
 * and context length), and one block with random weights run on six tokens: each head's causal
 * attention map, and how much the block changes the residual stream.
 */

const WIDTHS = [128, 256, 512, 768, 1024, 1600];
const TOKENS = ['the', 'fox', 'saw', 'the', 'hens', 'and'];
const PARTS = [
  { key: 'embeddings', label: 'token and position embeddings', colour: INK.train },
  { key: 'attention', label: 'attention (Q, K, V, output)', colour: INK.model },
  { key: 'mlp', label: 'MLPs', colour: INK.truth },
  { key: 'norms', label: 'layer norms', colour: INK.test },
] as const;

export function TransformerBlockDemo() {
  const [layers, setLayers] = useState(GPT2_SMALL.layers);
  const [width, setWidth] = useState(GPT2_SMALL.dModel);
  const [heads, setHeads] = useState(4);
  const [seed, setSeed] = useState(1);
  const counts = transformerParameters({ ...GPT2_SMALL, layers, dModel: width });
  const isGpt2 = layers === 12 && width === 768;
  const trace = useMemo(() => {
    const rng = mulberry32(seed);
    const d = 16;
    const pos = sinusoidalPositions(TOKENS.length, d);
    const table = new Map<string, number[]>();
    const x = TOKENS.map((t, i) => {
      if (!table.has(t)) table.set(t, Array.from({ length: d }, () => randn(rng)));
      return table.get(t)!.map((v, k) => v + pos[i][k]);
    });
    return transformerBlock(x, heads, seed + 100);
  }, [heads, seed]);
  const norm = (m: number[][]) => Math.sqrt(m.flat().reduce((s, v) => s + v * v, 0));
  const change = norm(trace.afterMlp.map((r, i) => r.map((v, c) => v - trace.input[i][c]))) / norm(trace.input);
  const fmt = (v: number) => v.toLocaleString('en-US');
  const share = (v: number) => ((100 * v) / counts.total < 0.1 ? '<0.1%' : `${((100 * v) / counts.total).toFixed(1)}%`);

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <div>
          <div className="mb-1">Where the {fmt(counts.total)} parameters are</div>
          <div className="flex h-6 w-full overflow-hidden rounded" role="img" aria-label="Share of parameters in each part of the model">
            {PARTS.map((p) => (
              <div key={p.key} style={{ width: `${(100 * counts[p.key]) / counts.total}%`, background: p.colour }} />
            ))}
          </div>
          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
            {PARTS.map((p) => (
              <li key={p.key} className="flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: p.colour }} />
                <span style={{ color: INK.text }}>{p.label}</span>
                <span className="ml-auto font-mono">
                  {fmt(counts[p.key])} ({share(counts[p.key])})
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-1">One block with random weights on six tokens: each head&apos;s attention (rows attend to columns)</div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {trace.weights.map((w, h) => (
              <div key={h}>
                <div className="mb-0.5 text-center">head {h + 1}</div>
                <MatrixGrid values={w} colour={(v) => sequentialColour(v)} label={`Attention map of head ${h + 1}`} rowLabels={TOKENS} maxCell={22} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Layers" value={layers} displayValue={String(layers)} min={1} max={48} step={1} onValueChange={(v) => setLayers(Math.round(v))} />
          <OptionGroup<number> aria-label="Width d_model" value={width} onValueChange={setWidth} options={WIDTHS.map((w) => ({ value: w, label: String(w) }))} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<number>
            aria-label="Heads in the example block"
            value={heads}
            onValueChange={setHeads}
            options={[1, 2, 4].map((h) => ({ value: h, label: `${h} head${h > 1 ? 's' : ''}` }))}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New random weights</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat className={WRAP_STAT} value={fmt(counts.total)} label="parameters" />
          <DemoStat value={(counts.total / 1e6).toFixed(1) + 'M'} label="in millions" />
          <DemoStat value={change.toFixed(2)} label="block's change ÷ input size" />
        </div>
        <DemoCallout>
          {isGpt2 ? (
            <>
              12 layers of width 768 with a 50,257-token vocabulary and 1,024 positions: {fmt(counts.total)} parameters, the published size of the smallest GPT-2 (Alec Radford
              and colleagues, 2019), with the output layer sharing the token embedding matrix. The embeddings are almost a third of it.
            </>
          ) : layers === 48 && width === 1600 ? (
            <>48 layers of width 1,600 gives {fmt(counts.total)}, the largest GPT-2 (&ldquo;1.5 billion&rdquo;). The embeddings are now a small share; MLPs dominate.</>
          ) : (
            <>
              Each layer adds about 12d² parameters, 4d² in attention and 8d² in the MLP, so doubling the width quadruples the per-layer cost. Try 12 layers of width 768 (GPT-2
              small) or 48 of width 1,600 (GPT-2 XL).
            </>
          )}{' '}
          In the random block below, the causal mask leaves the upper triangle of every head empty: no token sees the future. The residual connection keeps each token&apos;s
          vector, and the block adds a change {change.toFixed(2)} times its size.
        </DemoCallout>
        <DemoNote>
          Counts: embeddings V·d + T·d; per layer 4d² + 4d for attention, 8d² + 5d for the MLP (hidden width 4d), 4d for two layer norms; plus a final layer norm. The example
          block uses width 16 and seeded random weights, so its attention patterns mean nothing until trained.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
