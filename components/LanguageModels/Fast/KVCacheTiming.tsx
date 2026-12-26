'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { STATS, useSeen, Axes, Board, Caption, Key, ModelGate, PixelSvg, linear, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

interface Timing {
  steps: number;
  cached: number;
  uncached: number;
  cachedTimes: number[];
  fullTimes: number[];
  same: boolean;
}

/**
 * Writing 100 tokens with the story model twice, timed on this device: once keeping every layer's keys and values
 * (the key–value cache), once recomputing the whole text for every new token.
 */
export function KVCacheTiming() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [again, setRun] = useState(0);
  const [frame, seen] = useSeen();
  // The first timing runs by itself when the demo comes into view.
  const run = seen ? again + 1 : 0;
  const prompt = useMemo(() => (tok ? tok.encode('Once upon a time') : []), [tok]);
  const { result, busy } = useJob<Timing>(lm, run && prompt.length ? { kind: 'timing', prompt, steps: 100 } : null, `t${run}`, 0);
  const smooth = (xs: number[]) => xs.map((_, i) => {
    const w = xs.slice(Math.max(0, i - 4), i + 5);
    return w.reduce((s, x) => s + x, 0) / w.length;
  });
  const top = result ? Math.max(...smooth(result.fullTimes), 0.01) : 1;

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board boardRef={frame}>
          <Caption>Milliseconds to produce each new token on this device, as the text grows (smoothed).</Caption>
          <PixelSvg height={220} label={result ? `With the cache ${result.cached.toFixed(0)} ms in all; without ${result.uncached.toFixed(0)} ms.` : 'Not run yet.'}>
            {(w, h) => {
              const b = { left: 44, right: w - 12, top: 24, bottom: h - 32 };
              const n = result?.steps ?? 100;
              const x = linear(1, n, b.left, b.right);
              const y = linear(0, top, b.bottom, b.top);
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={[1, 25, 50, 75, 100].filter((v) => v <= n)} yTicks={[0, top / 2, top].map((v) => (top >= 10 ? Math.round(v) : +v.toFixed(1)))} xLabel="tokens written so far" yLabel="milliseconds per token" formatX={(v) => String(v)} />
                  {result && <path d={pathThrough(smooth(result.fullTimes).map((v, i) => [x(i + 1), y(v)]))} fill="none" stroke={INK.loss} strokeWidth={2.5} />}
                  {result && <path d={pathThrough(smooth(result.cachedTimes).map((v, i) => [x(i + 1), y(v)]))} fill="none" stroke={INK.right} strokeWidth={2.5} />}
                </>
              );
            }}
          </PixelSvg>
          <Key items={[[INK.loss, 'recompute everything for each token'], [INK.right, 'keep the cache']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <ActionButton primary onClick={() => setRun((r) => r + 1)} disabled={busy || !run}>Time it again</ActionButton>
        <div className={STATS}>
          <DemoStat value={result ? `${result.cached.toFixed(0)} ms` : '–'} label="100 tokens, with the cache" tone="emerald" />
          <DemoStat value={result ? `${result.uncached.toFixed(0)} ms` : '–'} label="100 tokens, recomputing" tone="rose" />
          <DemoStat value={result ? `${(result.uncached / result.cached).toFixed(1)}×` : '–'} label="speed-up" />
        </div>
        <DemoCallout>
          {!result
            ? 'Timing: the model writes the same 100 tokens twice, always taking its top choice.'
            : `Both ways wrote ${result.same ? 'exactly the same' : 'different'} text${result.same ? '' : ' (rounding differences)'}; keeping the cache was ${(result.uncached / result.cached).toFixed(1)} times faster. Without it, each new token costs more than the last, because the whole text is processed again; with it, only the new token passes through the layers, reading the stored keys and values.`}
        </DemoCallout>
        <DemoNote>
          Earlier tokens’ keys and values never change, because a token cannot look at later ones, which is what makes storing them safe. The price is memory: for a large model the cache for one long conversation can be tens of
          gigabytes, as the first demo on this page shows.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
