'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { primesUpTo } from '@/lib/langlands/arith';
import { etaPartialProducts } from '@/lib/langlands/qseries';
import { ETA_SPEC, seriesTerms } from '@/lib/langlands/cubic-law';
import { INK, pointerPos, superscript, useAnimationLoop, useCanvas } from '../shared/canvas';
import { formatSigned } from './format';

/**
 * The product q(1 − q)(1 − q²³)(1 − q²)(1 − q⁴⁶)… multiplied out one pair of
 * brackets at a time. Each tile is the coefficient of one power of q. A tile
 * locks once no later bracket can reach it; the rest keep changing.
 */

const MAX_EXP = 60;
const CANVAS_HEIGHT = 300;
const FLASH_MS = 550;

type View = 'all' | 'primes';
type Speed = 1 | 3 | 8;

/** Tile colours in the automorphic sky palette, by coefficient. */
function tileColours(v: number): { fill: string; text: string } {
  if (v === 0) return { fill: 'rgba(148, 163, 184, 0.10)', text: 'rgba(226, 232, 240, 0.5)' };
  if (v === 1) return { fill: '#0ea5e9', text: '#04121f' };
  if (v >= 2) return { fill: '#e0f2fe', text: '#04121f' };
  if (v === -1) return { fill: '#0c4a6e', text: '#bae6fd' };
  return { fill: '#082f49', text: '#7dd3fc' };
}

interface Layout {
  cols: number;
  size: number;
  tileH: number;
  gap: number;
  ox: number;
  oy: number;
}

/** Choose the number of columns that makes the tiles as large as the canvas allows. */
function layoutTiles(count: number, width: number, height: number): Layout {
  const gap = 4;
  const padX = 10;
  const padY = 10;
  let best: Layout = { cols: 1, size: 0, tileH: 0, gap, ox: padX, oy: padY };
  for (let cols = 3; cols <= Math.min(count, 30); cols++) {
    const rows = Math.ceil(count / cols);
    const byWidth = (width - 2 * padX - gap * (cols - 1)) / cols;
    const byHeight = (height - 2 * padY - gap * (rows - 1)) / rows / 1.15;
    const size = Math.min(byWidth, byHeight, 64);
    if (size > best.size + 0.01) {
      const tileH = size * 1.15;
      best = {
        cols,
        size,
        tileH,
        gap,
        ox: (width - (cols * size + (cols - 1) * gap)) / 2,
        oy: (height - (rows * tileH + (rows - 1) * gap)) / 2,
      };
    }
  }
  return best;
}

/** One bracket pair as text: (1 − q⁷)(1 − q¹⁶¹). */
function bracketPair(n: number): string {
  const pow = (e: number) => (e === 1 ? 'q' : `q${superscript(e)}`);
  return `(1 − ${pow(n)})(1 − ${pow(23 * n)})`;
}

/** After `step` bracket pairs, the coefficient of q^k can no longer change once k ≤ step + 1. */
function isFinal(k: number, step: number): boolean {
  return k <= step + 1;
}

export function ExpandTheProduct() {
  const [n, setN] = useState(8);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(3);
  const [view, setView] = useState<View>('all');
  const [selected, setSelected] = useState<number | null>(null);
  const [frameTick, setFrameTick] = useState(0);

  const frames = useMemo(() => etaPartialProducts(ETA_SPEC, MAX_EXP, MAX_EXP), []);
  const primes = useMemo(() => primesUpTo(MAX_EXP), []);
  const primeSet = useMemo(() => new Set(primes), [primes]);
  const current = frames[n];

  // when each tile last locked or changed, for the settle animation
  const lockedAt = useRef(new Float64Array(MAX_EXP + 1));
  const changedAt = useRef(new Float64Array(MAX_EXP + 1));
  const prevN = useRef(n);
  const flashUntil = useRef(0);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    const before = prevN.current;
    prevN.current = n;
    if (n === before) return;
    const now = performance.now();
    if (n < before) {
      lockedAt.current.fill(0);
      changedAt.current.fill(0);
      return;
    }
    for (let k = 1; k <= MAX_EXP; k++) {
      if (isFinal(k, n) && !isFinal(k, before)) lockedAt.current[k] = now;
      else if (frames[n][k] !== frames[before][k]) changedAt.current[k] = now;
    }
    flashUntil.current = now + FLASH_MS;
    setAnimating(true);
  }, [n, frames]);

  const clock = useRef(0);
  useAnimationLoop((dt) => {
    if (playing) {
      clock.current += dt * speed;
      if (clock.current >= 1) {
        clock.current = 0;
        setN((v) => Math.min(MAX_EXP, v + 1));
      }
    }
    if (performance.now() > flashUntil.current) setAnimating(false);
    setFrameTick((t) => (t + 1) % 1000000);
  }, playing || animating);

  useEffect(() => {
    if (n >= MAX_EXP) setPlaying(false);
  }, [n]);

  const items = useMemo(
    () => (view === 'all' ? Array.from({ length: MAX_EXP }, (_, i) => i + 1) : primes),
    [view, primes],
  );

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const lay = layoutTiles(items.length, width, height);
      const now = performance.now();
      items.forEach((k, i) => {
        const col = i % lay.cols;
        const row = Math.floor(i / lay.cols);
        const x = lay.ox + col * (lay.size + lay.gap);
        const y = lay.oy + row * (lay.tileH + lay.gap);
        const v = current[k];
        const final = isFinal(k, n);
        const { fill, text } = tileColours(v);
        const lockT = Math.min(1, (now - lockedAt.current[k]) / FLASH_MS);
        const changeT = Math.min(1, (now - changedAt.current[k]) / FLASH_MS);
        const bump = final ? 1 + 0.14 * (1 - lockT) * (1 - lockT) : 1 - 0.06 * (1 - changeT);
        const w = lay.size * bump;
        const h = lay.tileH * bump;
        const tx = x + (lay.size - w) / 2;
        const ty = y + (lay.tileH - h) / 2;

        ctx.save();
        ctx.globalAlpha = final ? 1 : 0.42 + 0.4 * (1 - changeT);
        ctx.fillStyle = fill;
        if (final && v === 2) {
          ctx.shadowColor = INK.automorphic;
          ctx.shadowBlur = 10;
        }
        ctx.beginPath();
        ctx.roundRect(tx, ty, w, h, 4);
        ctx.fill();
        ctx.shadowBlur = 0;

        // outline: amber at prime exponents, dashed while the value can still change
        const prime = primeSet.has(k);
        ctx.lineWidth = prime ? 2 : 1;
        ctx.strokeStyle = prime ? INK.galois : 'rgba(148, 163, 184, 0.35)';
        ctx.setLineDash(final ? [] : [3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        // the exponent, small, and the coefficient, large
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = text;
        const big = Math.max(11, Math.min(24, lay.size * 0.46));
        const small = Math.max(8, Math.min(12, lay.size * 0.26));
        ctx.font = `${small}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.globalAlpha *= 0.8;
        ctx.fillText(view === 'primes' ? `p = ${k}` : `q${superscript(k)}`, x + lay.size / 2, ty + small * 0.95);
        ctx.globalAlpha = final ? 1 : 0.55 + 0.4 * (1 - changeT);
        ctx.font = `600 ${big}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillText(formatSigned(v), x + lay.size / 2, ty + h * 0.62);
        ctx.restore();

        if (final && lockT < 1) {
          ctx.save();
          ctx.globalAlpha = 1 - lockT;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(tx - 2, ty - 2, w + 4, h + 4, 6);
          ctx.stroke();
          ctx.restore();
        }
        if (selected === k) {
          ctx.save();
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(tx - 3, ty - 3, w + 6, h + 6, 6);
          ctx.stroke();
          ctx.restore();
        }
      });
    },
    // frameTick advances on every animation frame while tiles are settling
    [n, view, selected, items, current, frameTick],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const lay = layoutTiles(items.length, e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const col = Math.floor((px - lay.ox + lay.gap / 2) / (lay.size + lay.gap));
    const row = Math.floor((py - lay.oy + lay.gap / 2) / (lay.tileH + lay.gap));
    const i = row * lay.cols + col;
    if (col < 0 || col >= lay.cols || row < 0 || i >= items.length) {
      setSelected(null);
      return;
    }
    setSelected((s) => (s === items[i] ? null : items[i]));
  };

  const locked = Math.min(MAX_EXP, n + 1);
  const lockedPrimes = primes.filter((p) => isFinal(p, n));
  const primeValues = [...new Set(lockedPrimes.map((p) => current[p]))].sort((a, b) => a - b);
  const changed = n > 0 ? items.filter((k) => frames[n][k] !== frames[n - 1][k]).length : 0;
  const terms = seriesTerms(current, MAX_EXP);
  const byValue = (v: number) => lockedPrimes.filter((p) => current[p] === v);

  const step = (delta: number) => {
    setPlaying(false);
    setN((v) => Math.max(0, Math.min(MAX_EXP, v + delta)));
  };

  return (
    <DemoFrame>
      <div
        className="overflow-x-auto whitespace-nowrap px-4 pt-3 pb-1 font-mono text-xs sm:text-sm"
        style={{ background: INK.background, color: INK.dim }}
      >
        <span style={{ color: INK.automorphic }}>q</span>
        {n === 0 && <span> — no brackets multiplied in yet</span>}
        {n >= 1 && n <= 3 &&
          Array.from({ length: n }, (_, i) => i + 1).map((m) => (
            <span key={m} style={m === n ? { color: INK.text } : undefined}>
              {' · '}
              {bracketPair(m)}
            </span>
          ))}
        {n > 3 && (
          <>
            {' · '}
            {bracketPair(1)}
            {' · … · '}
            {bracketPair(n - 1)}
            {' · '}
            <span style={{ color: INK.text }}>{bracketPair(n)}</span>
          </>
        )}
      </div>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer"
        style={{ height: CANVAS_HEIGHT }}
        aria-label={`Coefficients of the product after ${n} bracket pairs; ${locked} of ${MAX_EXP} are final`}
        onPointerDown={onPointer}
      />
      <DemoControls>
        <div
          className="max-h-24 overflow-y-auto rounded-md border bg-muted/30 px-3 py-2 font-mono text-xs leading-relaxed sm:text-sm"
          aria-label="The series so far"
        >
          {terms.length === 0 && '0'}
          {terms.map((t, i) => {
            const abs = Math.abs(t.coeff);
            const sign = t.coeff < 0 ? '−' : '+';
            return (
              <span key={t.exp} className={isFinal(t.exp, n) ? 'text-foreground' : 'text-muted-foreground/60'}>
                {i === 0 ? (t.coeff < 0 ? '−' : '') : ` ${sign} `}
                {abs !== 1 && abs}q{t.exp !== 1 && <sup>{t.exp}</sup>}
              </span>
            );
          })}
          <span className="text-muted-foreground/60"> + …</span>
        </div>

        <LabeledSlider
          label="Bracket pairs multiplied in"
          value={n}
          min={0}
          max={MAX_EXP}
          onValueChange={(v) => {
            setPlaying(false);
            setN(v);
          }}
          displayValue={`n = ${n}`}
        />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            primary
            onClick={() => {
              if (n >= MAX_EXP) setN(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : n >= MAX_EXP ? 'Play again' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => step(1)} disabled={n >= MAX_EXP}>
            Step
          </ActionButton>
          <ActionButton onClick={() => step(-1)} disabled={n <= 0}>
            Back
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setN(0);
              setSelected(null);
            }}
          >
            Reset
          </ActionButton>
          <OptionGroup<Speed>
            aria-label="Speed"
            value={speed}
            onValueChange={setSpeed}
            options={[
              { value: 1, label: 'Slow' },
              { value: 3, label: 'Medium' },
              { value: 8, label: 'Fast' },
            ]}
          />
          <OptionGroup<View>
            aria-label="Which coefficients to show"
            value={view}
            onValueChange={(v) => {
              setView(v);
              setSelected(null);
            }}
            options={[
              { value: 'all', label: 'Every power of q' },
              { value: 'primes', label: 'Only the primes' },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n} label="bracket pairs multiplied in" />
          <DemoStat value={`${locked} of ${MAX_EXP}`} label="coefficients final" />
          <DemoStat value={changed} label="tiles changed by the last pair" />
          <DemoStat
            value={primeValues.length ? primeValues.map(formatSigned).join(', ') : '—'}
            label="values seen at primes so far"
            tone="cyan"
          />
        </div>

        <DemoCallout tone={n >= MAX_EXP ? 'cyan' : undefined}>
          {selected !== null ? (
            <>
              The coefficient of q<sup>{selected}</sup> is {isFinal(selected, n) ? '' : 'currently '}
              <strong>{formatSigned(current[selected])}</strong>
              {isFinal(selected, n)
                ? `, and it is final: every bracket still to come is 1 minus a power of q higher than ${n}, so it cannot touch this term.`
                : `. It can still change until ${selected - 1} bracket pairs have been multiplied in.`}
              {primeSet.has(selected) ? ` ${selected} is prime.` : ''}
            </>
          ) : n === 0 ? (
            <>Nothing multiplied in yet: the product is just q. Press Step or Play.</>
          ) : n < MAX_EXP ? (
            <>
              Multiplying by (1 − q<sup>{n}</sup>) takes a copy of everything so far, shifts it {n}{' '}
              {n === 1 ? 'place' : 'places'} along, and subtracts it. The next bracket will shift by {n + 1}, which
              cannot reach below q<sup>{n + 2}</sup>, so the first {locked} tiles are settled.
              {n <= 2 && (
                <>
                  {' '}The partner bracket (1 − q<sup>{23 * n}</sup>) does the same with a shift of {23 * n}.
                </>
              )}
            </>
          ) : (
            <>
              All {MAX_EXP} coefficients are final. At the {primes.length} primes up to {MAX_EXP} only three values
              occur: 2 at {byValue(2).join(', ')}; 0 at {byValue(0).join(', ')}; −1 at {byValue(-1).join(', ')} —
              and 1 at the one exceptional prime, {byValue(1).join(', ')}.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each tile is the coefficient of one power of q in the product so far: dark blue for −1, faint for 0, sky
          blue for 1, near-white for 2. Solid tiles are final; dashed, dimmed tiles can still change. Amber outlines
          mark prime exponents. Tap a tile to ask about it. Nothing here but multiplying brackets — no primes, no
          cubic, no number theory went in.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
