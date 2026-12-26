'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { cosine, principal, row } from '@/lib/language-models/vectors';
import { STATS, Board, Caption, Grid, Key, ModelGate, Panels, PixelSvg, linear, pathThrough, useWidth } from '../shared/Kit';
import { INK, heat } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

/**
 * The model's learned position vectors: one for each of the 128 places a token can sit, added to the token's own
 * vector before the first layer. The first picture compares every pair by cosine similarity; the second flattens
 * all 128 onto their two main directions and joins them in order.
 */
export function PositionVectors() {
  const lm = useLM('story');
  const width = lm.info?.config.width ?? 160;
  const ctx = lm.info?.config.context ?? 128;
  const { result } = useJob<{ wpe: Float32Array }>(lm, { kind: 'tables' }, 'tables', 0);
  const [pos, setPos] = useState(20);
  const sims = useMemo(() => {
    if (!result) return null;
    const rows = Array.from({ length: ctx }, (_, i) => row(result.wpe, width, i));
    const s = new Float64Array(ctx * ctx);
    for (let i = 0; i < ctx; i++) for (let j = 0; j < ctx; j++) s[i * ctx + j] = cosine(rows[i], rows[j]);
    return s;
  }, [result, ctx, width]);
  const pca = useMemo(() => (result ? principal(result.wpe, width, 2) : null), [result, width]);
  const [box, w] = useWidth<HTMLDivElement>(600);
  const panel = w >= 640 ? (w - 16) / 2 : w;
  const cell = Math.max(2, Math.floor(Math.min(panel, 384) / ctx));
  const p = Math.min(pos, ctx - 1);
  // The next position, or the one before at the end of the table.
  const beside = p + 1 < ctx ? p + 1 : p - 1;
  const near = sims ? sims[p * ctx + beside] : NaN;
  const far = sims ? sims[p * ctx + (p + 40 < ctx ? p + 40 : p - 40)] : NaN;
  const profile = useMemo(() => (sims ? Array.from({ length: ctx }, (_, j) => sims[p * ctx + j]) : []), [sims, p, ctx]);
  const halfWidth = useMemo(() => {
    let k = 0;
    while (p + k + 1 < ctx && profile[p + k + 1] > 0.5) k++;
    let j = 0;
    while (p - j - 1 >= 0 && profile[p - j - 1] > 0.5) j++;
    return Math.max(k, j);
  }, [profile, p, ctx]);

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <div ref={box}>
            <Panels>
              <div className="space-y-2">
                <Caption>Cosine similarity of every pair of position vectors, position 0 at the top left. Bright is alike; the yellow row is your position.</Caption>
                {sims && (
                  <Grid
                    rows={ctx}
                    columns={ctx}
                    cell={cell}
                    gap={0}
                    label={`Similarity of the ${ctx} position vectors. Position ${p} is most like its neighbours.`}
                    colour={(r, c) => (r === p && (c % 4 === 0) ? INK.picked : heat((sims[r * ctx + c] + 0.2) / 1.2, 265))}
                    onPick={(r) => setPos(r)}
                  />
                )}
              </div>
              <div className="space-y-2">
                <Caption>The 128 vectors flattened onto their two main directions, joined in order from position 0 (dark) to {ctx - 1} (bright).</Caption>
                {pca && (
                  <PixelSvg height={(ww) => Math.min(300, ww * 0.85)} label={`Position vectors in order trace a smooth curve; position ${p} is marked.`}>
                    {(ww, hh) => {
                      const [xs, ys] = pca.coords;
                      const ext = (a: Float64Array) => [Math.min(...a), Math.max(...a)];
                      const [x0, x1] = ext(xs);
                      const [y0, y1] = ext(ys);
                      const x = linear(x0, x1, 12, ww - 12);
                      const y = linear(y0, y1, hh - 12, 12);
                      return (
                        <>
                          <path d={pathThrough(Array.from(xs, (v, i) => [x(v), y(ys[i])]))} fill="none" stroke={INK.faint} strokeWidth={1} />
                          {Array.from(xs, (v, i) => (
                            <circle key={i} cx={x(v)} cy={y(ys[i])} r={i === p ? 6 : 2.5} fill={i === p ? INK.picked : heat(0.15 + (0.85 * i) / ctx, 265)} />
                          ))}
                        </>
                      );
                    }}
                  </PixelSvg>
                )}
              </div>
            </Panels>
          </div>
          <Key items={[[heat(1, 265), 'alike (cosine near 1)'], [heat(0.15, 265), 'unrelated or opposite'], [INK.picked, `position ${p}`]]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <LabeledSlider label="Position" value={p} min={0} max={ctx - 1} step={1} onValueChange={setPos} />
        <div className={STATS}>
          <DemoStat value={Number.isFinite(near) ? near.toFixed(2) : '–'} label={`similarity to position ${beside}`} tone="violet" />
          <DemoStat value={Number.isFinite(far) ? far.toFixed(2) : '–'} label={`similarity to position ${p + 40 < ctx ? p + 40 : p - 40}`} tone="violet" />
          <DemoStat value={sims ? `±${halfWidth}` : '–'} label="neighbours with similarity above 0.5" />
        </div>
        <DemoCallout>
          {!sims
            ? 'Reading the position table…'
            : `Nobody told the model that position ${p} is next to ${beside}: each of the ${ctx} vectors started as random numbers. Training made neighbours alike anyway (similarity ${near.toFixed(2)}), while position ${p + 40 < ctx ? p + 40 : p - 40}, forty places away, scores ${far.toFixed(2)}. ${p < 4 ? 'The first few positions stand apart from the rest: the start of a passage is special, because nothing comes before it.' : 'The bright band along the diagonal shows the same for every position.'}`}
        </DemoCallout>
        <DemoNote>
          Tap a row of the first picture to choose a position. This model learns one vector per position, as GPT-2 did, so it cannot read text longer than {ctx} tokens. Many newer models use rotary positions instead, shown in the last demo
          on this page.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
