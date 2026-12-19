'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { mulberry32 } from '@/lib/rl/random';
import { NeuralCharModel, bitsPerChar, generate } from '@/lib/machine-learning/charlm';
import { Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { useTrainer } from '../shared/useTrainer';
import { ALPHABET, MAX_ORDER, TEST_TEXT, TRAIN_TEXT, ngrams } from './aliceModels';

/**
 * Character-level language models of Alice in Wonderland, scored in bits per character on held-out
 * text. Left: n-gram models that look up the last n − 1 characters in a table of counts. Right: a
 * small neural model (5 characters of context, embeddings, one hidden layer) trained live.
 */

const MAX_STEPS = 4000;
const T1 = { temperature: 1, topK: ALPHABET.length, topP: 1 };

export function CharModelDemo() {
  const { models, train, test } = useMemo(ngrams, []);
  const [order, setOrder] = useState(4);
  const [sampleSeed, setSampleSeed] = useState(1);
  const [running, setRunning] = useState(false);
  const neural = useRef<{
    m: NeuralCharModel;
    rng: () => number;
    history: [number, number][];
  } | null>(null);
  if (!neural.current) {
    const m = new NeuralCharModel(ALPHABET, 5, 8, 48, 1);
    neural.current = {
      m,
      rng: mulberry32(2),
      history: [[0, bitsPerChar(m, TEST_TEXT, 5, 800)]],
    };
  }
  const ref = useRef<HTMLDivElement>(null);
  useTrainer(
    ref,
    running,
    () => {
      const n = neural.current!;
      if (n.m.steps >= MAX_STEPS) return false;
      n.m.trainStep(TRAIN_TEXT, 32, 0.01, n.rng);
      if (n.m.steps % 100 === 0) n.history.push([n.m.steps, bitsPerChar(n.m, TEST_TEXT, 5, 800)]);
      return true;
    },
    () => setRunning(false),
    8,
  );
  const n = neural.current;
  const neuralBits = n.history[n.history.length - 1][1];
  const ngramSample = useMemo(() => generate(models[order - 1], 'alice ', 160, T1, mulberry32(sampleSeed), MAX_ORDER).slice(6), [models, order, sampleSeed]);
  const neuralSample = generate(n.m, 'alice ', 160, T1, mulberry32(sampleSeed), 5).slice(6);
  const best = test.reduce((bi, v, i) => (v < test[bi] ? i : bi), 0);
  const uniform = Math.log2(ALPHABET.length);

  let callout: React.ReactNode;
  if (order === 1)
    callout = (
      <>
        Order 1 ignores context and just uses each character&apos;s frequency: {test[0].toFixed(2)} bits per character on unseen text, against {uniform.toFixed(2)} for guessing
        uniformly among {ALPHABET.length} characters. The sample has the right letters in the wrong order.
      </>
    );
  else if (order > best + 1)
    callout = (
      <>
        Order {order} memorises: {train[order - 1].toFixed(2)} bits on its own training text but {test[order - 1].toFixed(2)} on unseen text, worse than order {best + 1} at{' '}
        {test[best].toFixed(2)}. Most {order - 1}
        -character contexts in new text never appeared in the {TRAIN_TEXT.length.toLocaleString('en-US')} characters of training text, so the model has to lean on shorter ones. Its
        samples copy long stretches of the book.
      </>
    );
  else
    callout = (
      <>
        Order {order}: {test[order - 1].toFixed(2)} bits per character on unseen text. Unseen-text error is lowest at order {best + 1}, the n-gram version of the overfitting
        trade-off.{' '}
        {n.m.steps === 0 ? (
          <>The neural model starts from random weights, so its sample is noise; train it and watch its score fall.</>
        ) : (
          <>
            After {n.m.steps.toLocaleString('en-US')} steps the neural model scores {neuralBits.toFixed(2)} bits with {n.m.parameterCount.toLocaleString('en-US')} parameters,
            sharing what it learns across similar contexts instead of storing each one.
          </>
        )}
      </>
    );

  return (
    <DemoFrame>
      <div
        ref={ref}
        className="space-y-3 p-3"
        style={{
          background: INK.background,
          fontSize: FONT.tick,
          color: INK.dim,
        }}
      >
        <LineChart
          label="Bits per character of n-gram models on training and unseen text against the order, with the neural model for comparison"
          xLabel="n-gram order (characters of context + 1)"
          yLabel="bits per character"
          xDomain={[1, MAX_ORDER]}
          yDomain={[0, Math.max(5, n.m.steps > 0 ? neuralBits + 0.3 : 0)]}
          height={200}
          vLines={[{ x: order, colour: INK.pick }]}
          series={[
            {
              points: train.map((v, i) => [i + 1, v] as const),
              colour: INK.model,
              dots: true,
            },
            {
              points: test.map((v, i) => [i + 1, v] as const),
              colour: INK.test,
              dots: true,
            },
            ...(n.m.steps > 0
              ? [
                  {
                    points: [
                      [1, neuralBits],
                      [MAX_ORDER, neuralBits],
                    ] as const,
                    colour: INK.train,
                    dashed: true,
                  },
                ]
              : []),
          ]}
        />
        <Legend
          items={[
            { colour: INK.model, label: 'n-gram, training text', line: true },
            { colour: INK.test, label: 'n-gram, unseen text', line: true },
            {
              colour: INK.train,
              label: 'neural model, unseen text',
              line: true,
              dashed: true,
            },
          ]}
        />
        <div className="space-y-2 font-mono text-xs leading-relaxed">
          <div>
            <span style={{ color: INK.test }}>order-{order} sample:</span> <span style={{ color: INK.text }}>{ngramSample}</span>
          </div>
          <div>
            <span style={{ color: INK.train }}>neural sample ({n.m.steps.toLocaleString('en-US')} steps):</span> <span style={{ color: INK.text }}>{neuralSample}</span>
          </div>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="n-gram order" value={order} displayValue={String(order)} min={1} max={MAX_ORDER} step={1} onValueChange={(v) => setOrder(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={n.m.steps >= MAX_STEPS}>
            {running ? 'Pause the neural model' : n.m.steps ? 'Keep training the neural model' : 'Train the neural model'}
          </ActionButton>
          <ActionButton onClick={() => setSampleSeed((s) => s + 1)}>New samples</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={test[order - 1].toFixed(2)} label={`order ${order}, unseen text (bits/char)`} />
          <DemoStat value={models[order - 1].size.toLocaleString('en-US')} label="contexts stored" />
          <DemoStat value={neuralBits.toFixed(2)} label="neural model, unseen text" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Training text: the first 90% of chapters 1 and 2 of Alice&apos;s Adventures in Wonderland (public domain, Project Gutenberg); unseen text: the last 10%. Bits per
          character = average −log₂ p(actual next character). Samples start after the prompt &ldquo;alice &rdquo; at temperature 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
