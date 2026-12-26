'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PUBLISHED, cacheBytes, operationsPerToken, trainingCompute, weightBytes } from '@/lib/language-models/costs';
import { Board, Caption, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const GPU = 80e9;
const gb = (b: number) => (b >= 1e12 ? `${(b / 1e12).toFixed(2)} TB` : b >= 1e9 ? `${(b / 1e9).toFixed(b >= 1e11 ? 0 : 1)} GB` : `${(b / 1e6).toFixed(0)} MB`);
const ops = (x: number) => (x >= 1e12 ? `${(x / 1e12).toFixed(2)} trillion` : `${(x / 1e9).toFixed(1)} billion`);
const sci = (x: number) => {
  const e = Math.floor(Math.log10(x));
  return (
    <>
      {(x / 10 ** e).toFixed(1)} × 10<sup>{e}</sup>
    </>
  );
};

/**
 * The memory and arithmetic of four published models, worked out from the shapes their makers published: weights at
 * a chosen precision, the key–value cache for one conversation of a chosen length, and operations per new token.
 */
export function WhatANumberCosts() {
  const [id, setId] = useState('llama3');
  const m = PUBLISHED.find((p) => p.id === id)!;
  const [bits, setBits] = useState(16);
  const [logCtx, setLogCtx] = useState(13);
  const ctx = Math.min(m.context, 2 ** logCtx);
  const w = weightBytes(m, bits);
  const kv = cacheBytes(m, ctx);
  const total = w + kv;
  const per = operationsPerToken(m, ctx);
  const attentionShare = 1 - (2 * (m.active ?? m.parameters)) / per;
  const train = trainingCompute(m);
  const bar = (v: number, c: string) => <span className="inline-block h-full" style={{ width: `${(100 * v) / Math.max(total, GPU)}%`, background: c }} />;

  return (
    <DemoFrame>
      <Board>
        <Caption>
          Memory for one conversation of {ctx.toLocaleString('en-US')} tokens on {m.name}: weights at {bits} bits each (violet) and the key–value cache at 16 bits (amber). The dashed mark is one 80 GB accelerator.
        </Caption>
        <div className="relative h-8 w-full overflow-hidden rounded" style={{ background: INK.panel }}>
          <div className="flex h-full">
            {bar(w, INK.stream)}
            {bar(kv, INK.attention)}
          </div>
          <span className="absolute inset-y-0 border-r-2 border-dashed" style={{ left: `${(100 * GPU) / Math.max(total, GPU)}%`, borderColor: INK.picked }} />
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4" style={{ color: INK.dim }}>
          <span>parameters: <b style={{ color: INK.text }}>{(m.parameters / 1e9).toFixed(m.parameters < 1e10 ? 2 : 0)} billion</b></span>
          <span>layers × width: <b style={{ color: INK.text }}>{m.layers} × {m.width.toLocaleString('en-US')}</b></span>
          <span>vocabulary: <b style={{ color: INK.text }}>{m.vocab.toLocaleString('en-US')}</b></span>
          <span>longest context: <b style={{ color: INK.text }}>{m.context.toLocaleString('en-US')}</b></span>
        </div>
        <Key items={[[INK.stream, `weights ${gb(w)}`], [INK.attention, `cache ${gb(kv)}`], [INK.picked, 'one 80 GB accelerator']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Model" value={id} onValueChange={setId} options={PUBLISHED.map((p) => ({ value: p.id, label: p.name }))} />
        <LabeledSlider label="Bits per weight" value={bits} min={4} max={32} step={4} onValueChange={setBits} />
        <LabeledSlider label="Conversation length in tokens (power of two)" value={logCtx} min={8} max={17} step={1} onValueChange={setLogCtx} displayValue={(2 ** logCtx).toLocaleString('en-US')} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={Math.max(1, Math.ceil(total / GPU))} label="80 GB accelerators just to hold it" tone="amber" />
          <DemoStat value={ops(per)} label="operations per new token" tone="cyan" />
          <DemoStat value={Number.isFinite(train) ? sci(train) : 'not published'} label="training operations, 6 × parameters × tokens" />
        </div>
        <DemoCallout>
          {`${m.name} at ${bits} bits per weight needs ${gb(w)} for its weights alone${ctx < 2 ** logCtx ? `; its context stops at ${m.context.toLocaleString('en-US')} tokens` : ''}. One conversation of ${ctx.toLocaleString('en-US')} tokens adds a ${gb(kv)} cache${m.kvHeads ? `, kept small by sharing each key and value among ${m.heads / m.kvHeads} query heads` : m.cachePerLayer ? `, kept small by storing ${m.cachePerLayer} compressed numbers per token per layer instead of ${(2 * m.heads * m.headSize).toLocaleString('en-US')}` : ''}. Each new token costs about ${ops(per)} operations, ${attentionShare < 0.005 ? 'under 1' : Math.round(100 * attentionShare)}% of them for attention over the conversation so far.${m.active ? ` Only ${(m.active / 1e9).toFixed(0)} billion of its ${(m.parameters / 1e9).toFixed(0)} billion parameters are used for each token: a mixture of experts.` : ''}${m.reportedNote ? ` Its makers reported ${m.reportedNote}.` : ''}`}
        </DemoCallout>
        <DemoNote>
          Shapes are as published by OpenAI (2019, 2020), Meta (2024) and DeepSeek (2024); the shapes of many leading models have not been published. Operations count two per weight used plus attention, and ignore
          batching, which lets one copy of the weights serve many conversations at once. Our story model, for comparison, has 1.4 million parameters and fits in 1.5 MB.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
