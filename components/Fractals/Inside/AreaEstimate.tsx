'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { AREA_ESTIMATE } from '@/lib/fractals/bulbs';
import { escapeDouble } from '@/lib/fractals/escape';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { cloudPicture } from '../shared/cloud';
import { CanvasBox, DemoCallout, INK, Key, Legend, PlayButtons, count, useCanvas, useSimLoop } from '../shared/kit';

/** The upper half of a box round the set; the lower half is its mirror image. */
const BOX = { x0: -2, x1: 0.5, y1: 1.2 };
const BOX_AREA = 2 * (BOX.x1 - BOX.x0) * BOX.y1;
/** The body and the largest disc, whose areas are known exactly: 3π/8 and π/16. */
export const KNOWN = (7 * Math.PI) / 16;
const MOST = 60000;
const COLOURS = ['#26324a', '#2dd4bf', '#fbbf24'];

/** 1 for a point proved inside, 2 for one that has not escaped within the cap, 0 for one that has. */
export function classify(x: number, y: number, cap: number): 0 | 1 | 2 {
  const q = (x - 0.25) ** 2 + y * y;
  if (q * (q + x - 0.25) <= y * y / 4 || (x + 1) ** 2 + y * y <= 1 / 16) return 1;
  return escapeDouble(0, 0, x, y, cap) < 0 ? 2 : 0;
}

/** Throw points at the set and count: how large is it? */
export function AreaEstimate() {
  const [log, setLog] = useState(200);
  const [n, setN] = useState(3000);
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const cap = Math.round(10 ** (log / 100));
  useSimLoop((dt) => {
    setN((v) => Math.min(MOST, v + Math.ceil(9000 * dt)));
    if (n >= MOST) setRunning(false);
  }, running, box);

  const points = useMemo(() => {
    const rand = makeRandom(seed);
    const out = new Float64Array(2 * MOST);
    for (let k = 0; k < MOST; k++) {
      out[2 * k] = BOX.x0 + rand() * (BOX.x1 - BOX.x0);
      // The sign only decides on which side of the axis the dot is drawn.
      out[2 * k + 1] = (rand() < 0.5 ? -1 : 1) * rand() * BOX.y1;
    }
    return out;
  }, [seed]);
  // The kinds already worked out are kept, so that adding points costs only the new ones.
  const store = useRef<{ points: Float64Array; cap: number; kinds: Uint8Array; done: number } | null>(null);
  const kinds = useMemo(() => {
    let s = store.current;
    if (!s || s.points !== points || s.cap !== cap) s = store.current = { points, cap, kinds: new Uint8Array(MOST), done: 0 };
    for (; s.done < n; s.done++) s.kinds[s.done] = classify(points[2 * s.done], points[2 * s.done + 1], cap);
    return s.kinds.slice(0, n);
  }, [points, cap, n]);
  const open = useMemo(() => kinds.reduce((s, k) => s + (k === 2 ? 1 : 0), 0), [kinds]);
  const share = open / n;
  const area = KNOWN + BOX_AREA * share;
  const error = BOX_AREA * Math.sqrt((share * (1 - share)) / n);

  const ref = useCanvas((ctx, w, h) => {
    const unit = Math.min(w / 2.6, h / 2.5);
    const r = ctx.canvas.width / w;
    const picture = cloudPicture(ctx.canvas.width, ctx.canvas.height, points, kinds, COLOURS, (x) => (w / 2 + (x + 0.75) * unit) * r, (y) => (h / 2 - y * unit) * r, Math.max(1, Math.round((n < 8000 ? 1.6 : 1) * r)));
    if (picture) ctx.drawImage(picture, 0, 0, w, h);
  }, [points, kinds, n]);

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="block h-80 w-full sm:h-[26rem]" role="img" aria-label={`${count(n)} random points sorted by what is known of them`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={COLOURS[1]} dot>proved inside, by a formula</Key>
          <Key colour={COLOURS[2]} dot>not escaped after {count(cap)} steps</Key>
          <Key colour={COLOURS[0]} dot>escaped, so outside</Key>
        </Legend>
        <PlayButtons running={running} onToggle={() => (n >= MOST && setN(1000), setRunning(!running))} onReset={() => (setRunning(false), setN(3000), setSeed((s) => s + 1))} resetLabel="New points" />
        <LabeledSlider label="Most steps tried for each point" displayValue={count(cap)} value={log} min={100} max={350} step={5} onValueChange={setLog} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${area.toFixed(3)} ± ${error.toFixed(3)}`} label="this estimate of the area" tone="amber" />
          <DemoStat value={count(n)} label="points thrown" />
          <DemoStat value={AREA_ESTIMATE.toFixed(4)} label="best published pixel count" />
        </div>
        <DemoCallout>
          {area - AREA_ESTIMATE > 3 * error
            ? `With only ${count(cap)} steps, too many outside points have not had time to escape and are counted in. More points will not help. More steps will. The ± covers the luck of the throw and knows nothing of this error.`
            : n < 20000
              ? 'The answer is as good as chance allows. To halve the ± you need four times as many points.'
              : 'Two errors remain. The luck of the throw shrinks with more points, and the error from stopping early shrinks with more steps. Neither ever reaches zero.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
