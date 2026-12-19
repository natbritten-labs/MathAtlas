'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import type { Complex } from '@/lib/rh/complex';
import { IMPOSTOR, StripFunction, StripSearch, advanceStripSearch, genuineMod5, makeStripSearch } from '@/lib/rh/l-functions';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, domainColour, label, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress } from '../Explicit/shared';
import { formatComplex } from './shared';

/**
 * The Davenport–Heilbronn function beside one of the two L-functions it is
 * made from: a domain colouring of each on the critical strip, refined in
 * passes, with the zeros found by sign changes on the line and by the
 * argument principle off it.
 */

/** The search and the pictures stop at this height. */
const T_LIMIT = 200;
const SIGMA_MIN = -0.5;
const SIGMA_MAX = 1.5;
/** The finest grid of each picture, and the passes that lead up to it. */
const NX = 96;
const NY = 240;
const STRIDES = [8, 4, 2, 1];
const HEIGHTS = [15, 30, 60];

interface Painter {
  t0: number;
  height: number;
  images: ImageData[];
  pass: number;
  cursor: number;
  done: boolean;
}

/** Fewer terms than the default: about ten figures, which is more than a colour needs. */
const draftTerms = (s: Complex): number => Math.ceil(Math.hypot(s.re, s.im) / 2) + 8;

function stepPainter(painter: Painter, fns: StripFunction[], budgetMs: number): void {
  const start = performance.now();
  while (!painter.done && performance.now() - start < budgetMs) {
    const stride = STRIDES[painter.pass];
    const columns = Math.ceil(NX / stride);
    const rows = Math.ceil(NY / stride);
    for (let n = 0; n < 12 && painter.cursor < columns * rows; n++, painter.cursor++) {
      const i = (painter.cursor % columns) * stride;
      const j = Math.floor(painter.cursor / columns) * stride;
      // Already computed in the pass before.
      if (painter.pass > 0 && i % (2 * stride) === 0 && j % (2 * stride) === 0) continue;
      const s = {
        re: SIGMA_MIN + ((i + 0.5) / NX) * (SIGMA_MAX - SIGMA_MIN),
        im: painter.t0 + painter.height * (1 - (j + 0.5) / NY),
      };
      const terms = draftTerms(s);
      fns.forEach((fn, k) => {
        const value = fn.value(s, terms);
        const [r, g, b] = domainColour(value.re, value.im);
        const data = painter.images[k].data;
        for (let y = j; y < Math.min(NY, j + stride); y++) {
          for (let x = i; x < Math.min(NX, i + stride); x++) {
            const at = 4 * (y * NX + x);
            data[at] = r;
            data[at + 1] = g;
            data[at + 2] = b;
            data[at + 3] = 255;
          }
        }
      });
    }
    if (painter.cursor >= columns * rows) {
      painter.cursor = 0;
      painter.pass++;
      if (painter.pass === STRIDES.length) painter.done = true;
    }
  }
}

interface Searches {
  impostor: StripSearch;
  genuine: StripSearch;
  fns: StripFunction[];
}

let shared: Searches | null = null;
function searches(): Searches {
  if (!shared) {
    const genuine = genuineMod5();
    shared = { impostor: makeStripSearch(IMPOSTOR), genuine: makeStripSearch(genuine), fns: [IMPOSTOR, genuine] };
  }
  return shared;
}

const PANELS = ['f(s): the impostor', 'L(s, χ): genuine'];

export function TheImpostor() {
  const [t0, setT0] = useState(72);
  const [height, setHeight] = useState(30);
  const [probe, setProbe] = useState<Complex | null>(null);
  const [tick, setTick] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const offscreen = useRef<HTMLCanvasElement[]>([]);

  const start = Math.min(t0, T_LIMIT - height);
  const painter = useMemo<Painter | null>(() => {
    if (!mounted) return null;
    return { t0: start, height, images: [new ImageData(NX, NY), new ImageData(NX, NY)], pass: 0, cursor: 0, done: false };
  }, [mounted, start, height]);

  const found = mounted ? searches() : null;
  const searching = Boolean(found && (found.impostor.reached < T_LIMIT || found.genuine.reached < T_LIMIT));

  useChunkedLoop(
    (budgetMs) => {
      const began = performance.now();
      const all = searches();
      // One block of each search a frame, so that the zeros can be watched arriving.
      if (all.impostor.reached < T_LIMIT) advanceStripSearch(all.impostor);
      if (all.genuine.reached < T_LIMIT) advanceStripSearch(all.genuine);
      if (painter && !painter.done) {
        stepPainter(painter, all.fns, Math.max(3, budgetMs - (performance.now() - began)));
        if (offscreen.current.length === 0) {
          offscreen.current = [0, 1].map(() => {
            const canvas = document.createElement('canvas');
            canvas.width = NX;
            canvas.height = NY;
            return canvas;
          });
        }
        offscreen.current.forEach((canvas, k) => canvas.getContext('2d')?.putImageData(painter.images[k], 0, 0));
      }
      setTick((t) => t + 1);
    },
    mounted && (searching || Boolean(painter && !painter.done)),
    { budgetMs: 11 },
  );

  /** Where the two pictures sit on the canvas. */
  const layout = (width: number, heightPx: number) => {
    const left = 36;
    const gap = 12;
    const panelWidth = (width - left - gap - 8) / 2;
    const top = 24;
    const panelHeight = heightPx - top - 30;
    return { left, gap, panelWidth, top, panelHeight, x0: (k: number) => left + k * (panelWidth + gap) };
  };

  const canvasRef = useCanvas(
    (ctx, width, heightPx) => {
      const g = layout(width, heightPx);
      const sx = (k: number, sigma: number) => g.x0(k) + ((sigma - SIGMA_MIN) / (SIGMA_MAX - SIGMA_MIN)) * g.panelWidth;
      const ty = (t: number) => g.top + g.panelHeight * (1 - (t - start) / height);
      ctx.imageSmoothingEnabled = false;
      for (let k = 0; k < 2; k++) {
        const image = offscreen.current[k];
        if (image && painter) ctx.drawImage(image, g.x0(k), g.top, g.panelWidth, g.panelHeight);
        else {
          ctx.fillStyle = INK.panel;
          ctx.fillRect(g.x0(k), g.top, g.panelWidth, g.panelHeight);
        }
        // The edges of the critical strip, and the critical line.
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.setLineDash([3, 4]);
        for (const sigma of [0, 1]) {
          ctx.beginPath();
          ctx.moveTo(sx(k, sigma), g.top);
          ctx.lineTo(sx(k, sigma), g.top + g.panelHeight);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.strokeStyle = INK.line;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sx(k, 0.5), g.top);
        ctx.lineTo(sx(k, 0.5), g.top + g.panelHeight);
        ctx.stroke();
        ctx.strokeStyle = INK.axis;
        ctx.strokeRect(g.x0(k), g.top, g.panelWidth, g.panelHeight);
        label(ctx, PANELS[k], g.x0(k) + g.panelWidth / 2, 11, INK.text, 'center');
        for (const sigma of [0, 0.5, 1]) {
          label(ctx, sigma === 0.5 ? '½' : String(sigma), sx(k, sigma), g.top + g.panelHeight + 10, sigma === 0.5 ? INK.line : INK.dim, 'center');
        }
        // The zeros found so far inside the window.
        const search = found ? (k === 0 ? found.impostor : found.genuine) : null;
        if (!search) continue;
        ctx.save();
        ctx.beginPath();
        ctx.rect(g.x0(k), g.top, g.panelWidth, g.panelHeight);
        ctx.clip();
        for (const gamma of search.onLine) {
          if (gamma < start || gamma > start + height) continue;
          ctx.beginPath();
          ctx.arc(sx(k, 0.5), ty(gamma), 3, 0, 2 * Math.PI);
          ctx.fillStyle = INK.zero;
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = INK.background;
          ctx.stroke();
        }
        for (const zero of search.offLine) {
          if (zero.im < start || zero.im > start + height) continue;
          for (const sigma of [zero.re, 1 - zero.re]) {
            ctx.beginPath();
            ctx.arc(sx(k, sigma), ty(zero.im), 7, 0, 2 * Math.PI);
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = INK.error;
            ctx.stroke();
          }
        }
        if (search.reached < start + height && search.reached > start) {
          ctx.strokeStyle = INK.computed;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(g.x0(k), ty(search.reached));
          ctx.lineTo(g.x0(k) + g.panelWidth, ty(search.reached));
          ctx.stroke();
        }
        ctx.restore();
      }
      for (const t of niceTicks(start, start + height, 5)) {
        if (t < start || t > start + height) continue;
        label(ctx, fixed(t, 0), g.left - 6, ty(t), INK.dim, 'right');
      }
      label(ctx, 't', 8, g.top - 12, INK.dim);
      label(ctx, 'σ = Re s', g.left + g.panelWidth + g.gap / 2, heightPx - 6, INK.dim, 'center');
      if (probe && probe.im >= start && probe.im <= start + height) {
        for (let k = 0; k < 2; k++) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(sx(k, probe.re), ty(probe.im), 5, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
    },
    [tick, painter, start, height, probe, found?.impostor.reached],
  );

  const probeAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const g = layout(rect.width, rect.height);
    for (let k = 0; k < 2; k++) {
      const u = (px - g.x0(k)) / g.panelWidth;
      const v = (py - g.top) / g.panelHeight;
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
        setProbe({ re: SIGMA_MIN + u * (SIGMA_MAX - SIGMA_MIN), im: start + height * (1 - v) });
        return;
      }
    }
  };

  // --- Readouts ----------------------------------------------------------------------
  const top = start + height;
  const upTo = (search: StripSearch | undefined) => {
    const limit = Math.min(top, search?.reached ?? 0);
    const onLine = search ? search.onLine.filter((g) => g <= limit).length : 0;
    const offLine = search ? 2 * search.offLine.filter((z) => z.im <= limit).length : 0;
    return { limit, onLine, offLine };
  };
  const impostorNow = upTo(found?.impostor);
  const genuineNow = upTo(found?.genuine);
  const exceptions = found?.impostor.offLine ?? [];
  const probeValues = probe && found ? found.fns.map((fn) => fn.value(probe)) : null;
  const goTo = (zero: Complex) => {
    setHeight(15);
    setT0(Math.max(0, Math.round(zero.im - 7.5)));
  };

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[460px] w-full cursor-crosshair touch-pan-y touch-pinch-zoom sm:h-[520px]"
          onPointerDown={probeAt}
          onPointerMove={probeAt}
          role="img"
          aria-label={`Domain colourings of the Davenport–Heilbronn function and of a Dirichlet L-function modulo 5 on the strip from σ = −0.5 to 1.5, for t from ${start} to ${top}. Up to height ${fixed(impostorNow.limit, 0)} the first has ${impostorNow.onLine} zeros on the critical line and ${impostorNow.offLine} off it; the second has ${genuineNow.onLine} on the line and ${genuineNow.offLine} off it.`}
        />
      </div>
      <DemoControls>
        {searching && found && (
          <Progress fraction={(found.impostor.reached + found.genuine.reached) / (2 * T_LIMIT)} name="Searching the strip for zeros">
            searching for zeros: height {fixed(Math.min(found.impostor.reached, found.genuine.reached), 0)} of {T_LIMIT}
          </Progress>
        )}
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <LabeledSlider
            label={`Bottom of the window (the search stops at height ${T_LIMIT})`}
            value={start}
            displayValue={`t from ${start} to ${top}`}
            min={0}
            max={T_LIMIT - height}
            step={1}
            onValueChange={setT0}
          />
          <OptionGroup
            aria-label="Height of the window"
            options={HEIGHTS.map((h) => ({ value: h, label: `${h} tall` }))}
            value={height}
            onValueChange={setHeight}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={exceptions.length === 0} onClick={() => exceptions[0] && goTo(exceptions[0])}>
            Zoom to the first exception
          </ActionButton>
          {exceptions.slice(1).map((zero, i) => (
            <ActionButton key={i} onClick={() => goTo(zero)}>
              Exception near t = {fixed(zero.im, 0)}
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              setHeight(60);
              setT0(0);
            }}
          >
            Back to the bottom
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={impostorNow.onLine} label={`zeros of f on the line, up to t = ${fixed(impostorNow.limit, 0)}`} />
          <DemoStat value={impostorNow.offLine} label="zeros of f off the line, in mirror pairs" alarming={impostorNow.offLine > 0} />
          <DemoStat value={genuineNow.onLine} label={`zeros of L(s, χ) on the line, up to t = ${fixed(genuineNow.limit, 0)}`} />
          <DemoStat value={genuineNow.offLine} label="zeros of L(s, χ) off the line" tone="emerald" />
        </div>
        {found && !searching && (
          <DemoCallout tone={found.impostor.mismatches + found.genuine.mismatches === 0 ? undefined : 'rose'}>
            Up to height {T_LIMIT} the argument principle counts {found.impostor.boxCount} zeros of f in the strip
            0 &lt; σ &lt; 1: {found.impostor.onLine.length} sign changes on the line and {2 * found.impostor.offLine.length}{' '}
            zeros off it account for {found.impostor.onLine.length + 2 * found.impostor.offLine.length}. For L(s, χ) it
            counts {found.genuine.boxCount}, and {found.genuine.onLine.length} sign changes account for all of them. Both
            functions have the same mirror symmetry about Re s = ½. The symmetry says where the mirror stands; it does not
            hold the zeros to it. What L(s, χ) has and f lacks is an Euler product, so any proof of the hypothesis had to use
            the primes.
          </DemoCallout>
        )}
        {exceptions.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <caption className="mb-1 text-left text-muted-foreground">
                Zeros of f off the critical line found by this browser (each with its mirror image), to six decimal places
              </caption>
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-normal">zero ρ</th>
                  <th className="py-1 pr-3 font-normal">mirror image 1 − ρ̄</th>
                  <th className="py-1 font-normal">distance from the line</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {exceptions.map((zero, i) => (
                  <tr key={i} className="border-t">
                    <td className="py-1 pr-3">
                      {fixed(zero.re, 6)} + {fixed(zero.im, 6)}i
                    </td>
                    <td className="py-1 pr-3">
                      {fixed(1 - zero.re, 6)} + {fixed(zero.im, 6)}i
                    </td>
                    <td className="py-1">{fixed(zero.re - 0.5, 6)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="font-mono text-xs tabular-nums text-muted-foreground">
          {probe && probeValues
            ? `s = ${formatComplex(probe, 3)}:  f(s) = ${formatComplex(probeValues[0], 4)},  L(s, χ) = ${formatComplex(probeValues[1], 4)}`
            : 'Move over either picture, or tap it, to read off both functions at a point.'}
        </p>
        <Legend>
          <Key colour={INK.line}>the critical line Re s = ½</Key>
          <Key colour={INK.zero}>a zero on the line</Key>
          <Key colour={INK.error}>a zero off the line</Key>
        </Legend>
        <DemoNote>
          Colour is the direction of the complex value and brightness its size, so a zero is a dark point where all the
          colours meet. Each picture is computed coarsely first and then refined. Zeros on the line are sign changes of a
          real function; the total in each block of the strip comes from the winding of the function round the block’s
          edge, and any surplus is hunted down by halving boxes and polished by Newton’s method. Here f(s) = ½(1 − iκ)
          L(s, χ) + ½(1 + iκ) L(s, χ̄) with χ the character modulo 5 that has χ(2) = i, and κ = 0.284079…. All of it is
          double-precision arithmetic, not a rigorous enclosure.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
