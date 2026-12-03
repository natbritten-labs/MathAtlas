'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import { formatCount, formatDuration, YEAR } from '@/lib/complexity/growth';
import {
  BruteForceSearch,
  MeetInTheMiddle,
  type SubsetSumInstance,
  generateInstance,
  subsetSum,
} from '@/lib/complexity/subset-sum';
import { FONT, INK, MONO, label, pointerPos, superscript, useCanvas } from '../shared/canvas';

/**
 * Find versus check, on Subset Sum. The reader toggles number tiles and the
 * running sum is checked instantly (one addition per tile). Brute force then
 * searches all 2ⁿ subsets in Gray-code order, its bitmask flickering across
 * the tiles; meet in the middle lists 2^(n/2) sums per half and scans them
 * with two pointers.
 */

type Mode = 'idle' | 'brute' | 'mitm';
type Speed = 'slow' | 'fast';

/** Brute force runs to the end only up to here; above it samples and extrapolates. */
const FULL_RUN_MAX_N = 26;
const SAMPLE_LIMIT = 2 ** 24;
const SLICE_MS = 10;
const SLOW_RATE = 14; // subsets (or comparisons) per second in slow motion
const HISTORY = 40;
const TILE_HEIGHT = 250;
const PANEL_HEIGHT = 210;

function makeInstance(n: number, seed: number): SubsetSumInstance {
  return generateInstance(n, mulberry32(seed * 7919 + n * 104729));
}

interface Layout {
  cols: number;
  rows: number;
  w: number;
  h: number;
  gap: number;
  ox: number;
  oy: number;
}

/** Fit n tiles of aspect ≈ 2.4 : 1 into the box, choosing the column count that makes them biggest. */
function tileLayout(n: number, width: number, height: number, top: number): Layout {
  const gap = 6;
  let best: Layout = { cols: n, rows: 1, w: 0, h: 0, gap, ox: 0, oy: top };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const wMax = (width - 24 - gap * (cols - 1)) / cols;
    const hMax = (height - gap * (rows - 1)) / rows;
    const h = Math.min(hMax, wMax / 2.4, 44);
    if (h > best.h) best = { cols, rows, w: Math.min(wMax, h * 3.2), h, gap, ox: 0, oy: top };
  }
  const rowW = best.cols * best.w + (best.cols - 1) * gap;
  best.ox = (width - rowW) / 2;
  best.oy = top + (height - (best.rows * best.h + (best.rows - 1) * gap)) / 2;
  return best;
}

function tileRect(l: Layout, i: number): [number, number] {
  return [l.ox + (i % l.cols) * (l.w + l.gap), l.oy + Math.floor(i / l.cols) * (l.h + l.gap)];
}

export function FindVersusCheck() {
  const [n, setN] = useState(14);
  const [seed, setSeed] = useState(1);
  const [speed, setSpeed] = useState<Speed>('fast');
  const [mode, setMode] = useState<Mode>('idle');
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);

  const instance = useMemo(() => makeInstance(n, seed), [n, seed]);
  const [selected, setSelected] = useState<boolean[]>(() => instance.values.map(() => false));

  const bfRef = useRef<BruteForceSearch | null>(null);
  const mitmRef = useRef<MeetInTheMiddle | null>(null);
  const elapsedRef = useRef(0);
  const historyRef = useRef<Uint8Array[]>([]);

  // a new instance clears everything
  useEffect(() => {
    setSelected(instance.values.map(() => false));
    setMode('idle');
    setRunning(false);
    bfRef.current = null;
    mitmRef.current = null;
    historyRef.current = [];
    elapsedRef.current = 0;
  }, [instance]);

  const pushHistory = (bits: Uint8Array) => {
    const h = historyRef.current;
    h.push(bits.slice());
    if (h.length > HISTORY) h.shift();
  };

  const mitmBits = (m: MeetInTheMiddle): Uint8Array => {
    const bits = new Uint8Array(m.n);
    const L = m.left[Math.min(m.i, m.left.length - 1)];
    const R = m.right[Math.min(m.j, m.right.length - 1)];
    for (let t = 0; t < m.n; t++) bits[t] = t < m.half ? (L.bits >> t) & 1 : (R.bits >> (t - m.half)) & 1;
    return bits;
  };

  // the search loop: slow motion steps a few per second, fast runs 10 ms slices per frame
  useEffect(() => {
    if (!running) return;
    let id = 0;
    let carry = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const bf = bfRef.current;
      const mitm = mitmRef.current;
      if (mode === 'brute' && bf) {
        if (speed === 'slow') {
          carry += dt * SLOW_RATE;
          while (carry >= 1 && !bf.done) {
            bf.step(1);
            pushHistory(bf.mask);
            carry -= 1;
          }
          elapsedRef.current += dt * 1000;
        } else {
          const t0 = performance.now();
          while (!bf.done && performance.now() - t0 < SLICE_MS) bf.step(8192);
          elapsedRef.current += performance.now() - t0;
          pushHistory(bf.mask);
        }
        if (bf.done) {
          setRunning(false);
          if (bf.found) setSelected(bf.found);
        }
      } else if (mode === 'mitm' && mitm) {
        if (speed === 'slow') {
          carry += dt * SLOW_RATE;
          const k = Math.floor(carry);
          carry -= k;
          mitm.step(k);
        } else {
          // spread the scan over about two seconds so the pointers can be seen moving
          mitm.step(Math.max(1, Math.ceil(mitm.listed / 120)));
        }
        pushHistory(mitmBits(mitm));
        if (mitm.done) {
          setRunning(false);
          if (mitm.found) setSelected(mitm.found);
        }
      } else {
        setRunning(false);
      }
      setTick((t) => t + 1);
      const finished = mode === 'brute' ? !bf || bf.done : mode === 'mitm' ? !mitm || mitm.done : true;
      if (!finished) id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [running, mode, speed]);

  const startBrute = useCallback(() => {
    bfRef.current = new BruteForceSearch(instance, n <= FULL_RUN_MAX_N ? Infinity : SAMPLE_LIMIT);
    mitmRef.current = null;
    elapsedRef.current = 0;
    historyRef.current = [];
    setMode('brute');
    setRunning(true);
  }, [instance, n]);

  const startMitm = useCallback(() => {
    const t0 = performance.now();
    mitmRef.current = new MeetInTheMiddle(instance);
    elapsedRef.current = performance.now() - t0;
    bfRef.current = null;
    historyRef.current = [];
    setMode('mitm');
    setRunning(true);
  }, [instance]);

  const stop = useCallback(() => {
    setRunning(false);
    setMode('idle');
  }, []);

  const bf = bfRef.current;
  const mitm = mitmRef.current;

  // what the tiles show: the reader’s subset, or the search’s current one
  const shown: boolean[] = useMemo(() => {
    if (mode === 'brute' && bf && !bf.found) return Array.from(bf.mask, (x) => x === 1);
    if (mode === 'mitm' && mitm && !mitm.found && !mitm.done) return Array.from(mitmBits(mitm), (x) => x === 1);
    return selected;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, bf, mitm, selected, bf?.examined, mitm?.comparisons]);

  const sum = subsetSum(instance.values, shown);
  const total = instance.values.reduce((s, v) => s + v, 0);
  const hit = sum === instance.target;
  const chosenCount = shown.filter(Boolean).length;
  const searching = mode !== 'idle' && running;

  const maxDigits = String(Math.max(...instance.values)).length;

  const tilesRef = useCanvas(
    (ctx, width, height) => {
      const gaugeH = 62;
      const l = tileLayout(n, width, height - gaugeH - 8, 8);
      const font = Math.max(9, Math.min(15, (l.w - 8) / (maxDigits * 0.62)));
      for (let i = 0; i < n; i++) {
        const [x, y] = tileRect(l, i);
        const on = shown[i];
        const live = searching;
        let fill = 'rgba(148, 163, 184, 0.10)';
        let stroke = 'rgba(148, 163, 184, 0.35)';
        let text = INK.dim;
        if (on) {
          const c = hit ? INK.yes : live ? INK.brute : INK.accent;
          fill = hit ? INK.yesSoft : live ? 'rgba(226, 232, 240, 0.22)' : INK.accentSoft;
          stroke = c;
          text = INK.text;
          ctx.shadowColor = c;
          ctx.shadowBlur = hit ? 12 : 6;
        }
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.roundRect(x, y, l.w, l.h, 6);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = on ? 2 : 1;
        ctx.stroke();
        ctx.fillStyle = text;
        ctx.font = `${font.toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(instance.values[i]), x + l.w / 2, y + l.h / 2 + 1);
      }

      // the gauge: running sum against the target
      const gx = 16;
      const gw = width - 32;
      const gy = height - 30;
      const scale = (v: number) => gx + (gw * v) / Math.max(1, total);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(gx, gy, gw, 12);
      const over = sum > instance.target;
      ctx.fillStyle = hit ? INK.yes : over ? INK.no : searching ? INK.brute : INK.accent;
      ctx.fillRect(gx, gy, Math.max(sum > 0 ? 1 : 0, scale(sum) - gx), 12);
      const tx = scale(instance.target);
      ctx.strokeStyle = INK.warm;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, gy - 6);
      ctx.lineTo(tx, gy + 18);
      ctx.stroke();
      const diff = sum - instance.target;
      const status = hit ? '= target  ✓' : diff > 0 ? `${diff.toLocaleString('en-US')} too much` : `${(-diff).toLocaleString('en-US')} short`;
      label(ctx, `sum ${sum.toLocaleString('en-US')}`, gx, gy - 12, hit ? INK.yes : over ? INK.no : INK.text, 'left', MONO);
      label(ctx, status, gx + gw, gy - 12, hit ? INK.yes : over ? INK.no : INK.dim, 'right', MONO);
      const tAlign: CanvasTextAlign = tx > width - 140 ? 'right' : tx < 140 ? 'left' : 'center';
      label(ctx, `target ${instance.target.toLocaleString('en-US')}`, tx, gy + 25, INK.warm, tAlign, FONT);
    },
    [n, shown, sum, hit, searching, instance, total, maxDigits]
  );

  const onTiles = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const el = e.currentTarget;
    const l = tileLayout(n, el.clientWidth, el.clientHeight - 62 - 8, 8);
    for (let i = 0; i < n; i++) {
      const [x, y] = tileRect(l, i);
      if (px >= x && px <= x + l.w && py >= y && py <= y + l.h) {
        const base = mode !== 'idle' ? shown : selected;
        setRunning(false);
        setMode('idle');
        setSelected(base.map((b, k) => (k === i ? !b : b)));
        return;
      }
    }
  };

  // costs, as log₂ of operation counts
  const checkCost = n;
  const mitmCost = 2 ** Math.floor(n / 2) + 2 ** Math.ceil(n / 2);
  const bruteCost = 2 ** n;

  const panelRef = useCanvas(
    (ctx, width, height) => {
      const narrow = width < 560;
      const barsW = narrow ? width : Math.min(320, width * 0.42);
      const actW = narrow ? width : width - barsW;
      const actH = narrow ? height - 88 : height;
      const bx = narrow ? 0 : actW;
      const by = narrow ? actH : 0;
      const bh = narrow ? 88 : height;

      // activity: a waterfall of recent subsets (brute force) or the two sorted lists (meet in the middle)
      if (mode === 'mitm' && mitm) {
        const pad = 14;
        const rowH = (actH - 3 * pad) / 2;
        const lists: [string, { sum: number }[], number, string][] = [
          ['left half, sorted ↑', mitm.left, mitm.i, INK.cool],
          ['right half, sorted ↓', mitm.right, mitm.j, INK.warm],
        ];
        const maxSum = Math.max(1, mitm.left[mitm.left.length - 1].sum, mitm.right[0].sum);
        lists.forEach(([name, list, ptr, colour], r) => {
          const top = pad + r * (rowH + pad);
          const left = 16;
          const w = actW - 32;
          ctx.strokeStyle = INK.grid;
          ctx.strokeRect(left, top, w, rowH);
          ctx.beginPath();
          const stepPx = Math.max(1, Math.floor(list.length / w));
          for (let k = 0; k < list.length; k += stepPx) {
            const x = left + (k / (list.length - 1 || 1)) * w;
            const y = top + rowH - (list[k].sum / maxSum) * (rowH - 4);
            if (k === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = colour;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          const p = Math.min(ptr, list.length - 1);
          const px = left + (p / (list.length - 1 || 1)) * w;
          ctx.fillStyle = INK.accentSoft;
          ctx.fillRect(left, top, px - left, rowH);
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px, top);
          ctx.lineTo(px, top + rowH);
          ctx.stroke();
          label(ctx, `${name} · ${list.length.toLocaleString('en-US')} sums`, left + 6, top + 10, colour);
          label(ctx, list[p].sum.toLocaleString('en-US'), Math.min(px + 6, left + w - 4), top + rowH - 10, INK.text, px > left + w - 90 ? 'right' : 'left', MONO);
        });
      } else {
        const rows = historyRef.current;
        const left = 16;
        const top = 30;
        const w = actW - 32;
        const h = actH - top - 12;
        const cw = w / n;
        const rh = h / HISTORY;
        ctx.strokeStyle = INK.grid;
        ctx.strokeRect(left, top, w, h);
        rows.forEach((bits, r) => {
          const age = rows.length - 1 - r;
          const y = top + h - (age + 1) * rh;
          const alpha = 0.15 + 0.85 * (1 - age / HISTORY);
          for (let t = 0; t < n; t++) {
            if (!bits[t]) continue;
            ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(3)})`;
            ctx.fillRect(left + t * cw + 0.5, y + 0.5, Math.max(1, cw - 1), Math.max(1, rh - 1));
          }
        });
        if (bf?.found) {
          ctx.fillStyle = INK.yes;
          for (let t = 0; t < n; t++) if (bf.found[t]) ctx.fillRect(left + t * cw + 0.5, top + h - rh, Math.max(1, cw - 1), rh);
        }
        const caption =
          mode === 'brute'
            ? speed === 'slow'
              ? 'every subset tried, newest at the bottom (Gray-code order: one tile changes per step)'
              : 'one snapshot per frame — millions of subsets tried between rows'
            : 'press Search to watch brute force try subsets here';
        label(ctx, caption, left, 15, INK.dim);
      }

      // the cost bars, log scale: check n, meet in the middle ~2·2^(n/2), brute force 2ⁿ
      const lx = bx + (narrow ? 16 : 12);
      const lw = bx + barsW - 16 - lx;
      const labelW = 104;
      const scaleMax = Math.log2(2 ** 30);
      const items: [string, number, string, number | null][] = [
        ['check', checkCost, INK.cool, null],
        ['meet in middle', mitmCost, INK.warm, mitm ? mitm.work : null],
        ['brute force', bruteCost, INK.brute, bf ? bf.examined : null],
      ];
      const rowH = (bh - 30) / items.length;
      label(ctx, 'operations, log scale (worst case)', lx, by + 14, INK.dim);
      items.forEach(([name, cost, colour, done], k) => {
        const y = by + 26 + k * rowH + rowH / 2;
        const x0 = lx + labelW;
        const w = lw - labelW;
        const len = (Math.log2(Math.max(1, cost)) / scaleMax) * w;
        label(ctx, name, lx, y, colour);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.fillRect(x0, y - 6, w, 12);
        ctx.fillStyle = colour;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x0, y - 6, Math.max(2, len), 12);
        ctx.globalAlpha = 1;
        if (done !== null && done > 0) {
          const dl = (Math.log2(Math.max(1, done)) / scaleMax) * w;
          ctx.fillRect(x0, y - 6, Math.max(2, Math.min(w, dl)), 12);
        }
        label(ctx, formatCount(cost), Math.min(x0 + len + 6, x0 + w - 2), y, INK.text, x0 + len + 60 > x0 + w ? 'right' : 'left', MONO);
      });
    },
    [mode, n, speed, bf?.examined, bf?.found, mitm?.comparisons, mitm, bf, checkCost, mitmCost, bruteCost]
  );

  // readouts
  const elapsedMs = elapsedRef.current;
  const rate = bf && elapsedMs > 5 && speed === 'fast' ? (bf.examined / elapsedMs) * 1000 : null;
  const sampled = bf && n > FULL_RUN_MAX_N && bf.done && !bf.found;
  const searchOps = bf ? bf.examined : mitm ? mitm.work : null;

  let status: string;
  if (mode === 'brute' && bf) {
    if (bf.found) {
      status = `Brute force found a subset after examining ${bf.examined.toLocaleString('en-US')} of ${formatCount(bruteCost)} subsets. Checking its answer took ${n} additions.`;
    } else if (sampled && rate) {
      status = `Above n = ${FULL_RUN_MAX_N} the demo stops after a sample of ${SAMPLE_LIMIT.toLocaleString('en-US')} subsets and extrapolates from the measured rate (${(rate / 1e6).toFixed(0)} million per second): all 2${superscript(n)} subsets would take ${formatDuration(bruteCost / rate)}.`;
    } else if (bf.done) {
      status = `All ${formatCount(bruteCost)} subsets examined and none hits the target.`;
    } else {
      status = `Searching… ${bf.examined.toLocaleString('en-US')} subsets examined so far, no hit yet.`;
    }
  } else if (mode === 'mitm' && mitm) {
    status = mitm.found
      ? `Meet in the middle listed ${mitm.listed.toLocaleString('en-US')} half-sums and made ${mitm.comparisons.toLocaleString('en-US')} comparisons: about 2·2${superscript(Math.round(n / 2))} instead of 2${superscript(n)}. Still exponential — each extra tile multiplies the work by about √2.`
      : mitm.done
        ? 'The pointers crossed without a match: no subset hits the target.'
        : `Scanning: if left + right is too small, the left pointer moves right; too big, the right pointer moves. ${mitm.comparisons.toLocaleString('en-US')} comparisons so far.`;
  } else if (hit) {
    status = `Your subset of ${chosenCount} tiles hits the target exactly. Verifying that took ${chosenCount} additions — finding it is the hard part.`;
  } else {
    status = `Tap tiles to build a subset. Each tap is one addition, so checking any proposed answer costs at most ${n} additions; there are ${formatCount(bruteCost)} subsets to choose from.`;
  }

  const ratio = searchOps !== null ? searchOps / checkCost : bruteCost / checkCost;

  return (
    <DemoFrame>
      <canvas
        ref={tilesRef}
        className="block w-full cursor-pointer touch-none"
        style={{ height: TILE_HEIGHT }}
        aria-label={`${n} number tiles; tap to add or remove a tile from the subset. Target ${instance.target}.`}
        onPointerDown={onTiles}
      />
      <canvas
        ref={panelRef}
        className="block w-full border-t border-border"
        style={{ height: PANEL_HEIGHT }}
        aria-label="Search activity and operation counts on a log scale"
      />
      <DemoControls>
        <LabeledSlider label="Tiles n" value={n} min={8} max={30} onValueChange={setN} displayValue={`n = ${n}`} />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={searching && mode === 'brute' ? stop : startBrute}>
            {searching && mode === 'brute' ? 'Stop' : 'Search (brute force)'}
          </ActionButton>
          <ActionButton onClick={searching && mode === 'mitm' ? stop : startMitm} tone="amber">
            {searching && mode === 'mitm' ? 'Stop' : 'Meet in the middle'}
          </ActionButton>
          <OptionGroup<Speed>
            aria-label="Search speed"
            value={speed}
            onValueChange={setSpeed}
            options={[
              { value: 'slow', label: 'Slow motion' },
              { value: 'fast', label: 'Full speed' },
            ]}
          />
          <ActionButton onClick={() => setSelected(instance.values.map(() => false))} disabled={searching}>
            Clear
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New numbers</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${n} additions`} label="cost of checking a subset" tone="cyan" />
          <DemoStat
            value={searchOps !== null ? formatCount(searchOps) : formatCount(bruteCost)}
            label={bf ? 'subsets examined' : mitm ? 'sums listed + comparisons' : `subsets in all, 2${superscript(n)}`}
          />
          <DemoStat
            value={bf || mitm ? formatDuration(elapsedMs / 1000) : '—'}
            label={speed === 'slow' && bf ? 'time (slowed down)' : 'search time in your browser'}
            alarming={sampled ? bruteCost / (rate ?? 1e8) > YEAR : false}
          />
          <DemoStat value={`×${formatCount(ratio)}`} label="search ÷ check" />
        </div>
        <DemoCallout tone={hit ? 'emerald' : undefined}>{status}</DemoCallout>
        <DemoNote>
          Values are random up to about 2ⁿ, and a hidden subset fixes the target (orange line), so a solution
          always exists and usually only a few do. Pink tiles are yours, white tiles are the search’s current
          guess, green means the sum hits the target. Brute force walks the 2ⁿ subsets in Gray-code order, one
          addition or subtraction per step; up to n = {FULL_RUN_MAX_N} it really runs to the end, above that it
          samples and extrapolates. The cost bars share one log scale.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
