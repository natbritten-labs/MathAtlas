'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { parseInteger, groupDigits } from '@/lib/collatz/input';
import { PUBLISHED_DELAY_RECORDS, advanceRecordScan, scanRunning, startRecordScan, type RecordScan } from '@/lib/collatz/records';
import { FONT, niceTicks, tickText, useWidth } from '../shared/chart';
import { NumberField } from '../shared/NumberField';
import { INK } from '../shared/palette';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * Total stopping time against n for every start up to a few million, drawn as a density on a
 * canvas while a chunked scan fills it in. The points do not scatter evenly: they sit on curved
 * bands, and runs of consecutive starts share exactly the same step count.
 */

const LIMITS = [10_000, 100_000, 1_000_000, 3_000_000] as const;
const advance = (s: RecordScan) => advanceRecordScan(s, 200_000);
const PAD = { left: 46, right: 22, top: 10, bottom: 34 };

type Scale = 'linear' | 'log';

/** Steps of the longest flight up to N, from the published delay records (confirmed live in the record demo). */
function maxStepsUpTo(N: number): number {
  let best = 1;
  for (const r of PUBLISHED_DELAY_RECORDS) if (r.n <= BigInt(N)) best = r.steps;
  return best;
}

export function BandedScatter({ limits = LIMITS }: { limits?: readonly number[] }) {
  const [limit, setLimit] = useState<number>(limits[1] ?? limits[0]);
  const [scale, setScale] = useState<Scale>('linear');
  const [text, setText] = useState('27');
  const frame = useRef<HTMLDivElement>(null);
  const [wrap, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useMemo(() => startRecordScan(limit), [limit]);
  const scan = usePausableRun(frame, start, advance, scanRunning);
  const done = scan.next - 1;
  const w = Math.max(240, width);
  const h = Math.round(Math.min(340, Math.max(230, w * 0.62)));
  const yMax = Math.ceil(maxStepsUpTo(limit) * 1.05);

  const pick = useMemo(() => parseInteger(text, { min: 1, max: limit, maxDigits: 9 }), [text, limit]);
  const picked = pick.ok && Number(pick.value) <= done ? Number(pick.value) : null;

  // Density grid, filled incrementally as the scan advances.
  const density = useRef<{ key: string; grid: Float32Array; upTo: number; gw: number; gh: number; same: number } | null>(null);

  const xOf = useMemo(() => {
    const plotW = w - PAD.left - PAD.right;
    if (scale === 'log') {
      const top = Math.log10(limit);
      return (n: number) => PAD.left + (Math.log10(n) / top) * plotW;
    }
    return (n: number) => PAD.left + (n / limit) * plotW;
  }, [w, scale, limit]);
  const yOf = (t: number) => PAD.top + (1 - t / yMax) * (h - PAD.top - PAD.bottom);

  const key = `${limit}|${scale}|${w}|${h}`;
  if (!density.current || density.current.key !== key) {
    density.current = { key, grid: new Float32Array(w * h), upTo: 0, gw: w, gh: h, same: 0 };
  }
  const d = density.current;
  if (d.upTo > done) {
    d.grid.fill(0);
    d.upTo = 0;
    d.same = 0;
  }
  for (let n = d.upTo + 1; n <= done; n++) {
    const px = Math.floor(xOf(n));
    const py = Math.floor(yOf(scan.times[n]));
    if (px >= 0 && px < d.gw && py >= 0 && py < d.gh) d.grid[py * d.gw + px] += 1;
    if (n > 1 && scan.times[n] === scan.times[n - 1]) d.same++;
  }
  d.upTo = done;
  const sameShare = done > 1 ? d.same / (done - 1) : 0;

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = typeof c.getContext === 'function' ? c.getContext('2d') : null;
    if (!ctx) return;
    const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
    c.width = w * dpr;
    c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, w, h);
    // Density as pixels: brightness grows with the log of the count.
    const grid = density.current;
    if (grid && grid.gw === w && grid.gh === h) {
      let max = 1;
      for (let i = 0; i < grid.grid.length; i++) if (grid.grid[i] > max) max = grid.grid[i];
      const img = ctx.createImageData(w, h);
      const lm = Math.log1p(max);
      for (let i = 0; i < grid.grid.length; i++) {
        const v = grid.grid[i];
        if (!v) continue;
        const a = 0.35 + 0.65 * (Math.log1p(v) / lm);
        img.data[4 * i] = 96;
        img.data[4 * i + 1] = 165;
        img.data[4 * i + 2] = 250;
        img.data[4 * i + 3] = Math.round(255 * a);
      }
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (octx) {
        octx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, w, h);
      }
    }
    // Axes.
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD.left, PAD.top);
    ctx.lineTo(PAD.left, h - PAD.bottom);
    ctx.lineTo(w - PAD.right, h - PAD.bottom);
    ctx.stroke();
    ctx.font = `${FONT.tick}px system-ui, sans-serif`;
    ctx.fillStyle = INK.dim;
    ctx.textAlign = 'right';
    for (const t of niceTicks(0, yMax, 4)) ctx.fillText(String(t), PAD.left - 4, yOf(t) + 4);
    ctx.textAlign = 'center';
    const xt =
      scale === 'log'
        ? Array.from({ length: Math.floor(Math.log10(limit)) + 1 }, (_, k) => 10 ** k)
        : niceTicks(0, limit, w < 420 ? 3 : 5).filter((t) => t > 0);
    for (const t of xt) ctx.fillText(tickText(t), xOf(Math.max(1, t)), h - PAD.bottom + 14);
    ctx.font = `${FONT.label}px system-ui, sans-serif`;
    ctx.fillStyle = INK.text;
    ctx.fillText(scale === 'log' ? 'start n (log scale)' : 'start n', (PAD.left + w - PAD.right) / 2, h - 4);
    ctx.textAlign = 'left';
    ctx.fillText('steps to reach 1', PAD.left + 4, PAD.top + 12);
    if (picked !== null) {
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(xOf(picked), yOf(scan.times[picked]), 6, 0, 2 * Math.PI);
      ctx.stroke();
    }
    // `done` drives redraws as the scan fills the grid in place.
  }, [w, h, done, scale, limit, picked, xOf, yMax, scan.times]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickedSteps = picked !== null ? scan.times[picked] : null;
  const finished = !scanRunning(scan);
  const callout = !pick.ok
    ? `Pick a start from 1 to ${groupDigits(limit)} to mark it in yellow.`
    : picked === null
      ? `The scan has not reached ${groupDigits(pick.value)} yet; it will be marked when it does.`
      : `${finished ? 'All' : 'So far'} ${groupDigits(done)} starts drawn. The points are not a cloud: they lie on curved bands, and ${(100 * sameShare).toFixed(
          0,
        )}% of starts take exactly as many steps as the start just before them. Your start ${groupDigits(picked)} takes ${pickedSteps} steps${
          picked > 1 && scan.times[picked - 1] === pickedSteps ? `, the same as ${groupDigits(picked - 1)}` : ''
        }.${scale === 'log' ? ' On the log scale the bands straighten and rise steadily: a typical flight grows like a constant times ln n.' : ' Switch to the log scale to see the bands straighten.'}`;

  return (
    <DemoFrame>
      <div ref={frame} className="p-3" style={{ background: INK.background }}>
        <div ref={wrap} style={{ width: '100%' }}>
          <canvas
            ref={canvas}
            style={{ width: '100%', height: h, display: 'block' }}
            role="img"
            aria-label={`Steps to reach 1 against the start, for every start up to ${groupDigits(done)}.`}
          />
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-white/10" aria-hidden>
          <div className="h-full" style={{ width: `${(100 * done) / limit}%`, background: INK.orbit }} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Starts up to" options={limits.map((l) => ({ value: l, label: `up to ${groupDigits(l)}` }))} value={limit} onValueChange={setLimit} />
        <OptionGroup
          aria-label="Horizontal scale"
          options={[
            { value: 'linear', label: 'Linear n' },
            { value: 'log', label: 'Log n' },
          ]}
          value={scale}
          onValueChange={setScale}
        />
        <NumberField label="Mark a start" value={text} onChange={setText} error={pick.ok ? null : pick.error} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={groupDigits(done)} label="Starts drawn" />
          <DemoStat value={`${(100 * sameShare).toFixed(1)}%`} label="Same steps as the start before" />
          <DemoStat value={pickedSteps ?? '—'} label="Steps for your start" tone="amber" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Each pixel is brighter the more starts land on it. The scan runs in chunks between frames and pauses while the demo is off screen.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
