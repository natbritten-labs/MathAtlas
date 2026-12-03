'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { utf8 } from '@/lib/crypto/bytes';
import {
  birthdayCollision,
  expectedFirstRepeat,
  preimageSearch,
  truncatedHash,
  truncatedHex,
  type CollisionSearch,
  type PreimageSearch,
} from '@/lib/crypto/hashing';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { big, count, duration } from './shared';

/**
 * Birthday attack against preimage search on b-bit truncated SHA-256. Every hash tried lights its
 * place in a 256 × 256 map of all 2ᵇ fingerprints; a collision appears long before the map is
 * anywhere near full. Repeated runs build a histogram of the work needed, against the theory.
 */

type Mode = 'collision' | 'preimage';

const SIDE = 256;
const MAX_PREIMAGE_BITS = 24;
const TARGET_TEXT = 'I owe Alice £10.';
const BATCH = 20;
const FAST_RATE = 1e18;

interface Run {
  count: number;
}

/** Where a b-bit value lands in the 256 × 256 map. */
const pixelOf = (v: number, bits: number) => Math.floor(v / 2 ** (bits - 16));

function SpaceMap({
  pixels,
  bits,
  mode,
  mark,
  version,
}: {
  pixels: Uint8Array;
  bits: number;
  mode: Mode;
  mark: { value: number; found: boolean } | null;
  version: number;
}) {
  const offscreen = useRef<HTMLCanvasElement | null>(null);
  const ref = useCanvas(
    (ctx, width, height) => {
      const side = Math.max(120, Math.min(width - 24, height - 34));
      const x0 = Math.floor((width - side) / 2);
      const y0 = 26;
      const perPixel = 2 ** (bits - 16);
      label(
        ctx,
        perPixel === 1 ? `all 2^${bits} fingerprints, one per pixel` : `all 2^${bits} fingerprints, ${big(perPixel)} per pixel`,
        width / 2,
        12,
        INK.text,
        'center',
      );
      if (!offscreen.current) {
        offscreen.current = document.createElement('canvas');
        offscreen.current.width = SIDE;
        offscreen.current.height = SIDE;
      }
      const octx = offscreen.current.getContext('2d');
      if (!octx) return;
      const img = octx.createImageData(SIDE, SIDE);
      for (let i = 0; i < SIDE * SIDE; i++) {
        const v = pixels[i];
        const o = 4 * i;
        const [r, g, b] = v === 0 ? [22, 30, 46] : v === 1 ? [167, 139, 250] : [221, 214, 254];
        img.data[o] = r;
        img.data[o + 1] = g;
        img.data[o + 2] = b;
        img.data[o + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(offscreen.current, x0, y0, side, side);
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, side - 1, side - 1);
      if (mark) {
        const p = pixelOf(mark.value, bits);
        const px = x0 + ((p % SIDE) + 0.5) * (side / SIDE);
        const py = y0 + (Math.floor(p / SIDE) + 0.5) * (side / SIDE);
        ctx.strokeStyle = mark.found ? INK.attack : INK.hash;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, 2 * Math.PI);
        ctx.stroke();
        const text = mode === 'collision' ? 'two messages, one fingerprint' : mark.found ? 'target hit' : 'the target';
        const below = py < y0 + side - 30;
        label(ctx, text, px, below ? py + 22 : py - 22, mark.found ? INK.attack : INK.hash, 'center');
      }
    },
    [version, bits, mode, mark?.value, mark?.found],
  );
  return <canvas ref={ref} className="h-[300px] w-full" aria-label="A map of every possible fingerprint, lit where a hash has landed" />;
}

function WorkHistogram({ runs, bits, mode }: { runs: Run[]; bits: number; mode: Mode }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const unit = mode === 'collision' ? 2 ** (bits / 2) : 2 ** bits;
      const unitText = mode === 'collision' ? `2^${bits / 2}` : `2^${bits}`;
      const xMax = mode === 'collision' ? 4 : 5;
      const bins = 20;
      const bw = xMax / bins;
      const counts = new Array(bins).fill(0);
      for (const r of runs) counts[Math.min(bins - 1, Math.floor(r.count / unit / bw))]++;
      // Theory: Rayleigh x e^(−x²/2) for the first repeat, exponential e^(−x) for a preimage.
      const density = (x: number) => (mode === 'collision' ? x * Math.exp((-x * x) / 2) : Math.exp(-x));
      const dens = runs.length ? counts.map((c) => c / runs.length / bw) : [];
      const yMax = Math.max(mode === 'collision' ? 0.7 : 1.05, ...dens) * 1.1;
      const plot = makePlot(width, height, [0, xMax], [0, yMax], { left: 40, right: 12, top: 12, bottom: 36 });
      drawAxes(ctx, plot, Array.from({ length: xMax + 1 }, (_, i) => i), [], {
        xLabel: `hashes needed, in units of ${unitText}`,
      });
      dens.forEach((d, i) => {
        if (!d) return;
        const x = plot.x(i * bw);
        const w = plot.x((i + 1) * bw) - x;
        const y = plot.y(d);
        ctx.fillStyle = INK.hashSoft;
        ctx.fillRect(x + 0.5, y, w - 1, plot.y(0) - y);
        ctx.fillStyle = INK.hash;
        ctx.fillRect(x + 0.5, y, w - 1, 2);
      });
      const pts: [number, number][] = [];
      for (let i = 0; i <= 200; i++) pts.push([(i / 200) * xMax, density((i / 200) * xMax)]);
      drawCurve(ctx, plot, pts, INK.measured, 1.5);
      const expected = mode === 'collision' ? (expectedFirstRepeat(2 ** bits) ?? 0) / unit : 1;
      ctx.strokeStyle = INK.measured;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(expected), plot.top);
      ctx.lineTo(plot.x(expected), plot.y(0));
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `expected ${expected.toFixed(2)}`, plot.x(expected) + 6, plot.top + 8, INK.measured);
      if (runs.length) {
        const mean = runs.reduce((a, r) => a + r.count, 0) / runs.length / unit;
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        ctx.moveTo(plot.x(Math.min(mean, xMax)), plot.top);
        ctx.lineTo(plot.x(Math.min(mean, xMax)), plot.y(0));
        ctx.stroke();
        label(ctx, `mean of ${runs.length}: ${mean.toFixed(2)}`, plot.x(Math.min(mean, xMax)) + 6, plot.top + 24, INK.accent);
      } else label(ctx, 'finished searches build a histogram here', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [runs, bits, mode],
  );
  return <canvas ref={ref} className="h-[200px] w-full" aria-label="Histogram of the number of hashes each search needed" />;
}

function CostTable({ rate }: { rate: number | null }) {
  const rows = [64, 128, 256];
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[30rem] text-left text-xs">
        <thead className="text-muted-foreground">
          <tr>
            <th className="py-1 pr-2 font-normal">hash length</th>
            <th className="py-1 pr-2 font-normal">collision ≈ 2<sup>b/2</sup></th>
            <th className="py-1 pr-2 font-normal">at this browser’s rate</th>
            <th className="py-1 pr-2 font-normal">
              at 10<sup>18</sup> hashes a second
            </th>
            <th className="py-1 font-normal">preimage ≈ 2<sup>b</sup></th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {rows.map((b) => {
            const work = 1.2533 * 2 ** (b / 2);
            return (
              <tr key={b} className="border-t border-slate-700/50">
                <td className="py-1 pr-2">{b} bits</td>
                <td className="py-1 pr-2">
                  2<sup>{b / 2}</sup>
                </td>
                <td className="py-1 pr-2">{rate ? duration(work / rate) : '—'}</td>
                <td className="py-1 pr-2">{duration(work / FAST_RATE)}</td>
                <td className="py-1">
                  2<sup>{b}</sup>: {duration(2 ** b / FAST_RATE)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function CollisionSearchPanel() {
  const [bits, setBits] = useState(24);
  const [mode, setMode] = useState<Mode>('collision');
  const [running, setRunning] = useState(false);
  const [version, setVersion] = useState(0);
  const [runsByKey, setRunsByKey] = useState<Record<string, Run[]>>({});
  const [rate, setRate] = useState<number | null>(null);
  const search = useRef<CollisionSearch | PreimageSearch | null>(null);
  const pixels = useRef(new Uint8Array(SIDE * SIDE));
  const seed = useRef(1);
  const batchLeft = useRef(0);
  const work = useRef({ hashes: 0, ms: 0 });

  const key = `${mode}-${bits}`;
  const runs = runsByKey[key] ?? [];
  const target = truncatedHash(utf8(TARGET_TEXT), bits) ?? 0;
  const preimageTooBig = mode === 'preimage' && bits > MAX_PREIMAGE_BITS;
  const s = search.current;
  const finished = s ? ('pair' in s ? s.pair !== null : s.found !== null) : false;

  const fresh = (b = bits, m = mode) => {
    seed.current++;
    pixels.current = new Uint8Array(SIDE * SIDE);
    search.current = m === 'collision' ? birthdayCollision(b, seed.current) : preimageSearch(b, truncatedHash(utf8(TARGET_TEXT), b) ?? 0, seed.current);
    return search.current;
  };

  const stepOne = (srch: CollisionSearch | PreimageSearch): boolean => {
    const done = srch.step(1);
    if (srch.lastHash !== null) {
      const p = pixelOf(srch.lastHash, srch.bits);
      if (pixels.current[p] < 2) pixels.current[p]++;
    }
    return done;
  };

  const record = (srch: CollisionSearch | PreimageSearch) => {
    const k = `${'pair' in srch ? 'collision' : 'preimage'}-${srch.bits}`;
    setRunsByKey((r) => ({ ...r, [k]: [...(r[k] ?? []), { count: srch.count }] }));
  };

  useChunkedLoop(
    (budgetMs) => {
      let srch = search.current;
      if (!srch || finished) srch = fresh();
      if (!srch) return false;
      const start = performance.now();
      let done = false;
      let n = 0;
      while (!done && performance.now() - start < budgetMs) {
        for (let j = 0; j < 128 && !done; j++, n++) done = stepOne(srch);
      }
      const ms = performance.now() - start;
      work.current.hashes += n;
      work.current.ms += ms;
      if (work.current.ms > 50) setRate((work.current.hashes / work.current.ms) * 1000);
      setVersion((v) => (v + 1) % 1_000_000);
      if (done) {
        record(srch);
        if (batchLeft.current > 0) {
          batchLeft.current--;
          if (batchLeft.current > 0) fresh();
          else {
            setRunning(false);
            return false;
          }
          return true;
        }
        setRunning(false);
        return false;
      }
      return true;
    },
    running && !preimageTooBig,
    { budgetMs: 12 },
  );

  const reset = () => {
    setRunning(false);
    batchLeft.current = 0;
    search.current = null;
    pixels.current = new Uint8Array(SIDE * SIDE);
    setVersion((v) => (v + 1) % 1_000_000);
  };

  const toggle = () => {
    if (running) {
      setRunning(false);
      batchLeft.current = 0;
      return;
    }
    if (!search.current || finished) fresh();
    setRunning(true);
  };

  const step = () => {
    let srch = search.current;
    if (!srch || finished) srch = fresh();
    if (!srch) return;
    if (stepOne(srch)) record(srch);
    setVersion((v) => (v + 1) % 1_000_000);
  };

  const runBatch = () => {
    batchLeft.current = BATCH;
    fresh();
    setRunning(true);
  };

  const expected = mode === 'collision' ? expectedFirstRepeat(2 ** bits) : 2 ** bits;
  const half = 2 ** (bits / 2);
  const tried = s?.count ?? 0;
  const pair = s && 'pair' in s ? s.pair : null;
  const foundPre = s && 'found' in s ? s.found : null;
  const mark =
    mode === 'collision'
      ? pair
        ? { value: pair.hash, found: true }
        : null
      : { value: target, found: foundPre !== null };
  const last = s && s.count > 0 ? s.message(s.count - 1) : null;

  let callout: string;
  if (preimageTooBig)
    callout = `A preimage at ${bits} bits needs about 2^${bits} = ${big(2 ** bits)} tries${
      rate ? `, about ${duration(2 ** bits / rate)} at this browser’s rate` : ''
    }: too slow to wait for here. A collision at the same size takes about ${big(expected ?? null)} hashes.`;
  else if (pair)
    callout = `Collision after ${count(tried)} hashes (${(tried / half).toFixed(2)} × 2^${bits / 2}): “${pair.first}” and “${pair.second}” both have fingerprint ${truncatedHex(pair.hash, bits)}. Only ${((tried / 2 ** bits) * 100).toPrecision(2)}% of the ${bits}-bit space was used.`;
  else if (foundPre)
    callout = `Preimage after ${count(tried)} tries: “${foundPre}” has the same ${bits}-bit fingerprint, ${truncatedHex(target, bits)}, as “${TARGET_TEXT}”. Expected 2^${bits} = ${count(2 ** bits)}; a collision at this size takes about ${count(expectedFirstRepeat(2 ** bits))}.`;
  else if (mode === 'preimage')
    callout = `Eve wants any message with the fingerprint of “${TARGET_TEXT}”, ${truncatedHex(target, bits)}. Every try is a fresh 1-in-2^${bits} chance, and remembering earlier tries does not help.`;
  else
    callout = `Press Play: each message is hashed and its first ${bits} bits stored, until two match. Expect about ${count(expected)} hashes, the square root of the ${big(2 ** bits)} possible fingerprints.`;

  return (
    <>
      <div className="grid gap-2 p-4 md:grid-cols-2">
        <SpaceMap pixels={pixels.current} bits={bits} mode={mode} mark={mark} version={version} />
        <div className="space-y-2">
          <WorkHistogram runs={runs} bits={bits} mode={mode} />
          <div className="min-h-[3rem] space-y-0.5 text-xs">
            <div className="text-muted-foreground">Latest message hashed</div>
            {last && s?.lastHash != null ? (
              <div className="break-all font-mono">
                <span style={{ color: INK.plain }}>“{last}”</span> →{' '}
                <span style={{ color: INK.hash }}>{truncatedHex(s.lastHash, bits)}</span>
              </div>
            ) : (
              <div className="font-mono text-muted-foreground">—</div>
            )}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Mode>
            aria-label="Search"
            options={[
              { value: 'collision', label: 'Find any collision' },
              { value: 'preimage', label: 'Hit a given fingerprint' },
            ]}
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              reset();
            }}
          />
        </div>
        <LabeledSlider
          label="Fingerprint length (first bits of SHA-256)"
          value={bits}
          displayValue={`${bits} bits`}
          min={16}
          max={40}
          step={2}
          onValueChange={(b) => {
            setBits(b);
            reset();
          }}
        />
        <SimButtons running={running} onToggle={toggle} onStep={step} onReset={() => reset()} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={runBatch} disabled={running || preimageTooBig}>
            Run {BATCH} searches
          </ActionButton>
          <ActionButton onClick={() => setRunsByKey((r) => ({ ...r, [key]: [] }))} disabled={runs.length === 0}>
            Clear the histogram
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(tried)} label={mode === 'collision' ? 'messages hashed' : 'tries'} />
          <DemoStat value={rate ? big(rate) : '—'} label="hashes a second, measured here" tone="amber" />
          <DemoStat value={big(expected ?? null)} label={mode === 'collision' ? 'expected: ≈ 1.25 · 2^(b/2)' : 'expected: 2^b'} />
          <DemoStat value={count(runs.length)} label="searches finished at this length" tone="purple" />
        </div>
        <DemoCallout tone={pair || foundPre ? 'rose' : undefined}>{callout}</DemoCallout>
        <CostTable rate={rate} />
        <Legend>
          <Key colour={INK.hash}>a fingerprint seen once</Key>
          <Key colour="#ddd6fe">a pixel hit twice</Key>
          <Key colour={INK.attack}>the collision or hit</Key>
          <Key colour={INK.measured}>theory</Key>
        </Legend>
        <DemoNote>
          {`The real SHA-256, cut to its first b bits. The birthday search stores every fingerprint it has seen; the preimage search stores nothing and compares each try with one target. Above 16 bits each pixel holds many fingerprints, so a pixel hit twice is not yet a collision. Preimage searches stop at ${MAX_PREIMAGE_BITS} bits (about 17 million tries).`}
        </DemoNote>
      </DemoControls>
    </>
  );
}
