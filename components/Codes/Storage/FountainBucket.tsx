'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MARS, MARS_HEIGHT, MARS_WIDTH } from '@/lib/codes/mars';
import { makeRng } from '@/lib/codes/random';
import { fillBucket, makeDrop, robustSoliton, type Drop } from '@/lib/codes/storage';
import { Axes, Board, Caption, Key, Panels, PixelSvg, linear, pathThrough, plural, useLoop } from '../shared/Kit';
import { PaintGrid } from '../shared/PaintGrid';
import { INK } from '../shared/palette';

/** The picture is cut into tiles, and each tile is one block. */
const TILE = 8;
const ACROSS = MARS_WIDTH / TILE;
const K = ACROSS * (MARS_HEIGHT / TILE);
const DEGREES = robustSoliton(K);
const MOST = 4 * K;
const pixel = (block: number, i: number) => (Math.floor(block / ACROSS) * TILE + Math.floor(i / TILE)) * MARS_WIDTH + (block % ACROSS) * TILE + (i % TILE);
const PLANES = Array.from({ length: TILE * TILE }, (_, i) => Array.from({ length: K }, (_, b) => MARS[pixel(b, i)]));
const GREYS = Array.from({ length: 64 }, (_, v) => `rgb(${v * 4},${v * 4},${v * 4})`);

/** Decode the picture from the drops caught so far. */
function develop(drops: readonly Drop[]): (number | null)[] {
  const out = new Array<number | null>(MARS.length).fill(null);
  PLANES.forEach((plane, i) => fillBucket(plane, drops).forEach((v, b) => (out[pixel(b, i)] = v)));
  return out;
}

/** An endless stream of random mixtures, of which any sufficiently large handful will do. */
export function FountainBucket() {
  const board = useRef<HTMLDivElement>(null);
  const [loss, setLoss] = useState(30);
  const [seed, setSeed] = useState(7);
  const [sent, setSent] = useState(160);
  const [playing, setPlaying] = useState(false);
  const wait = useRef(0);
  // A drop is sent whether or not it is caught, so changing the loss keeps the stream itself.
  const stream = useMemo(() => {
    const rng = makeRng(seed);
    return Array.from({ length: MOST }, () => ({ drop: makeDrop(K, DEGREES, rng), luck: rng() }));
  }, [seed]);
  const caughtBy = useCallback((s: number) => stream.slice(0, s).filter((d) => d.luck >= loss / 100).map((d) => d.drop), [loss, stream]);
  const caught = useMemo(() => caughtBy(sent), [caughtBy, sent]);
  const picture = useMemo(() => develop(caught), [caught]);
  const curve = useMemo(() => {
    const out: [number, number][] = [];
    for (let s = 0; s <= MOST; s += 4) {
      const c = caughtBy(s);
      const known = fillBucket(PLANES[0], c).filter((v) => v !== null).length;
      out.push([c.length, known]);
      if (known === K) break;
    }
    return out;
  }, [caughtBy]);
  const known = picture.filter((v) => v !== null).length / TILE ** 2;
  const done = known === K;
  useLoop(board, playing && !done && sent < MOST, (dt) => {
    wait.current += dt;
    if (wait.current < 0.08) return;
    wait.current = 0;
    setSent((s) => Math.min(MOST, s + 2));
  });
  const colour = useCallback((i: number) => (picture[i] === null ? 'rgba(167,139,250,0.28)' : GREYS[picture[i]]), [picture]);
  const restart = () => { setSent(0); setPlaying(false); };

  return (
    <DemoFrame>
      <Board boardRef={board}>
        <Panels>
          <div className="space-y-2">
            <Caption>First picture: the tiles recovered so far</Caption>
            <PaintGrid cols={MARS_WIDTH} rows={MARS_HEIGHT} max={440} smooth colour={colour} label={`${known} of ${K} tiles of a photograph of Mars recovered.`} />
          </div>
          <div className="space-y-2">
            <Caption>Second picture: tiles recovered against drops caught</Caption>
            <PixelSvg height={(w) => Math.min(300, w * 0.74)} label={`${known} tiles from ${caught.length} drops.`}>
              {(w, h) => {
                const box = { left: 34, right: w - 10, top: 10, bottom: h - 34 };
                const x = linear(0, 2 * K, box.left, box.right);
                const y = linear(0, K, box.bottom, box.top);
                return (
                  <>
                    <Axes box={box} x={x} y={y} xTicks={[0, 50, 100, 150, 200]} yTicks={[0, 25, 50, 75, 100]} xLabel="drops caught" />
                    <line x1={x(K)} x2={x(K)} y1={box.top} y2={box.bottom} stroke={INK.check} strokeDasharray="5 4" />
                    <path d={pathThrough(curve.filter(([c]) => c <= 2 * K).map(([a, b]) => [x(a), y(b)] as const))} fill="none" stroke={INK.fixed} strokeWidth={2} />
                    {caught.length <= 2 * K && <circle cx={x(caught.length)} cy={y(known)} r={6} fill={INK.picked} />}
                  </>
                );
              }}
            </PixelSvg>
          </div>
        </Panels>
        <Key items={[['rgba(167,139,250,0.6)', 'tile not known yet'], [INK.fixed, 'tiles recovered as this stream arrives'], [INK.picked, 'now'], [INK.check, `${K} drops: the fewest that could possibly be enough`]]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Drops sent" value={sent} min={0} max={MOST} onValueChange={(v) => { setPlaying(false); setSent(v); }} />
        <LabeledSlider label="Drops that miss the bucket" value={loss} displayValue={`${loss}%`} min={0} max={70} onValueChange={setLoss} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done || sent >= MOST} onClick={() => setPlaying((p) => !p)}>{playing && !done && sent < MOST ? 'Turn off the fountain' : 'Turn on the fountain'}</ActionButton>
          <ActionButton onClick={restart}>Empty the bucket</ActionButton>
          <ActionButton onClick={() => { setSeed((s) => s + 1); restart(); }}>Different drops</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={sent - caught.length} label="drops that missed" tone="rose" />
          <DemoStat value={caught.length} label="drops caught" />
          <DemoStat value={`${known} of ${K}`} label="tiles recovered" tone="emerald" />
        </div>
        <DemoCallout tone={done ? 'emerald' : undefined}>
          {done
            ? `Finished with ${caught.length} drops for ${K} tiles. The sender never needed to know which drops were missed, and never sent anything twice on purpose.`
            : caught.length === 0
              ? 'Each drop is a random mixture: a few tiles added together, with a note of which ones.'
              : sent >= MOST
                ? `The fountain has been turned off after ${MOST} drops and only ${caught.length} were caught, which was not enough.`
                : known < K / 2
                  ? `${plural(caught.length, 'drop')} caught and only ${known} tiles known. Most drops mix several unknown tiles and must wait.`
                  : 'Each new tile unlocks drops that were waiting for it, and those reveal more tiles. The rest will come in a rush.'}
        </DemoCallout>
        <DemoNote>These are Luby’s LT codes with a small number of blocks, so the overhead is large. With many thousands of blocks it falls to a few per cent. Photograph: Ascraeus Mons from Mariner 9, <a href="https://science.nasa.gov/photojournal/mariner-9-views-ascraeus-mons-standing-above-the-martian-dust-storm" className="text-module hover:underline">NASA/JPL PIA02999</a>.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
