'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { LANDSCAPE_LIMIT, cellNumber, inSieve, oddSieve, paintLandscape, parseQuadratic, polynomialRun, viewReach, type LandscapeView, type Layout, type Quadratic } from '@/lib/number-theory/landscape';
import { factorG, normG, showG, type G } from '@/lib/number-theory/gaussian';
import { isPrime, primeFactorization } from '@/lib/number-theory/primes';
import type { LandscapeJob, LandscapePicture } from './landscape.worker';
import { Board, Factors, Key, Reading, Readings, Stage, TextField, ZoomButtons, clamp, count, plural, text } from './Kit';
import { INK } from './palette';

const POLYNOMIALS = [
  { value: 'n^2 + n + 41', label: 'Euler’s n² + n + 41' },
  { value: '4n^2 + 4n + 59', label: '4n² + 4n + 59' },
  { value: 'n^2 + n', label: 'n² + n, never prime past 2' },
] as const;
const START: Record<Layout, LandscapeView> = { ulam: { cx: 0, cy: 0, zoom: 3 }, sacks: { cx: 0, cy: 0, zoom: 6 }, gauss: { cx: 0, cy: 0, zoom: 6 } };

let bits: Uint8Array | null = null;
/** Primes up to two million, sieved when first asked for. */
const small = (n: number) => inSieve((bits ??= oddSieve(2_000_000)), n);

/** Asks a worker for pictures of the landscape; without one, paints a coarser picture here. */
function usePainter() {
  const [picture, setPicture] = useState<{ canvas: HTMLCanvasElement; view: LandscapeView; layout: Layout; scale: number } | null>(null);
  const worker = useRef<Worker | null | undefined>(undefined);
  const latest = useRef<{ id: number; view: LandscapeView; layout: Layout; scale: number }>({ id: 0, view: START.ulam, layout: 'ulam', scale: 1 });
  const again = useRef<() => void>(() => {});
  useEffect(() => () => { worker.current?.terminate(); worker.current = undefined; }, []);

  const show = (pixels: Uint8ClampedArray, w: number, h: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(w, h);
    image.data.set(pixels);
    ctx.putImageData(image, 0, 0);
    const { view, layout, scale } = latest.current;
    setPicture({ canvas, view, layout, scale });
  };

  const request = (layout: Layout, view: LandscapeView, width: number, height: number, poly: Quadratic | null) => {
    const paint = () => {
      if (worker.current === undefined) {
        try {
          const w = new Worker(new URL('./landscape.worker.ts', import.meta.url), { type: 'module' });
          w.onmessage = (e: MessageEvent<LandscapePicture>) => { if (e.data.id === latest.current.id) show(new Uint8ClampedArray(e.data.pixels), e.data.w, e.data.h); };
          w.onerror = () => { worker.current = null; again.current(); };
          worker.current = w;
        } catch {
          worker.current = null;
        }
      }
      const scale = worker.current ? Math.min(2, window.devicePixelRatio || 1) : 0.5;
      const [w, h] = [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
      const id = latest.current.id + 1;
      latest.current = { id, view, layout, scale };
      const sharp = { ...view, zoom: view.zoom * scale };
      if (worker.current) worker.current.postMessage({ id, layout, view: sharp, w, h, poly } satisfies LandscapeJob);
      else {
        const limit = Math.min(4_000_000, Math.ceil(viewReach(layout, sharp, w, h)));
        const pixels = new Uint8ClampedArray(4 * w * h);
        paintLandscape(pixels, w, h, { layout, view: sharp, bits: oddSieve(Math.max(9, limit)), limit, poly });
        show(pixels, w, h);
      }
    };
    again.current = paint;
    paint();
  };
  return { picture, request };
}

/** Whole numbers on the plane with the primes lit, to drag and zoom. */
export function NumberLandscape({ layouts, start }: { layouts: readonly { value: Layout; label: string }[]; start: Layout }) {
  const [layout, setLayout] = useState<Layout>(start);
  const [view, setView] = useState<LandscapeView>(START[start]);
  const [typed, setTyped] = useState('n^2 + n + 41');
  const [spot, setSpot] = useState<[number, number] | null>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const { picture, request } = usePainter();
  const parsed = parseQuadratic(typed);
  const bad = 'error' in parsed;
  const poly = layout === 'gauss' || bad ? null : parsed;
  const polyKey = poly ? `${poly.a},${poly.b},${poly.c}` : '';
  const ask = useRef(request);
  ask.current = request;
  const now = useRef(poly);
  now.current = poly;
  useEffect(() => {
    if (size[0]) ask.current(layout, view, size[0], size[1], now.current);
  }, [layout, view, polyKey, size]);

  const run = useMemo(() => (poly ? polynomialRun(poly, small, 2_000_000) : null), [polyKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const zoomBy = (factor: number, x: number, y: number, w: number, h: number) => {
    const zoom = clamp(view.zoom * factor, 0.08, 60);
    if (zoom === view.zoom) return false;
    const [ax, ay] = [view.cx + (x - w / 2) / view.zoom, view.cy - (y - h / 2) / view.zoom];
    setView({ zoom, cx: ax - (x - w / 2) / zoom, cy: ay + (y - h / 2) / zoom });
    return true;
  };
  const pan = (dx: number, dy: number) => setView((v) => ({ ...v, cx: clamp(v.cx - dx / v.zoom, -6000, 6000), cy: clamp(v.cy + dy / v.zoom, -6000, 6000) }));

  const reach = Math.min(LANDSCAPE_LIMIT, Math.floor(viewReach(layout, view, size[0] || 600, size[1] || 400)));
  const cell: G | null = spot && layout !== 'sacks' ? [Math.round(spot[0]), Math.round(spot[1])] : null;
  const n = spot ? cellNumber(layout, spot[0], spot[1]) : -1;
  const factors = n > 1 && n <= LANDSCAPE_LIMIT ? primeFactorization(n).factors.map((f) => ({ p: f.prime, e: f.exponent })) : null;
  const primeHere = layout === 'gauss' ? !!cell && normG(cell) > 1 && factorG(cell).primes.length === 1 : n > 1 && factors?.length === 1 && factors[0].e === 1;
  const ratio = run && run.expected > 0 ? run.primes / run.expected : 0;

  return (
    <DemoFrame>
      <Board className="!p-0">
        <Stage
          height="clamp(340px, 62vw, 560px)"
          label={`Primes on the ${layout === 'ulam' ? 'Ulam spiral' : layout === 'sacks' ? 'Sacks spiral' : 'plane of Gaussian integers'}, as far as ${count(reach)}.`}
          cursor="grab"
          deps={[picture, view, layout, spot, size]}
          onDrag={(p, first) => {
            if (first) setSpot([view.cx + (p.x - p.w / 2) / view.zoom, view.cy - (p.y - p.h / 2) / view.zoom]);
            else pan(p.dx, p.dy);
          }}
          onNudge={(r, u) => pan(-40 * r, 40 * u)}
          onZoom={zoomBy}
          draw={(ctx, w, h) => {
            if (w !== size[0] || h !== size[1]) queueMicrotask(() => setSize([w, h]));
            if (picture && picture.layout === layout) {
              // The last picture is shifted and stretched to the new view until a sharp one arrives.
              const k = view.zoom / picture.view.zoom;
              const [pw, ph] = [(picture.canvas.width / picture.scale) * k, (picture.canvas.height / picture.scale) * k];
              ctx.imageSmoothingEnabled = k < 1;
              ctx.drawImage(picture.canvas, w / 2 + (picture.view.cx - view.cx) * view.zoom - pw / 2, h / 2 - (picture.view.cy - view.cy) * view.zoom - ph / 2, pw, ph);
            }
            const px = (x: number) => w / 2 + (x - view.cx) * view.zoom;
            const py = (y: number) => h / 2 - (y - view.cy) * view.zoom;
            if (view.zoom >= 26 && layout !== 'sacks') {
              for (let x = Math.ceil(view.cx - w / 2 / view.zoom - 1); x <= view.cx + w / 2 / view.zoom + 1; x++) for (let y = Math.ceil(view.cy - h / 2 / view.zoom - 1); y <= view.cy + h / 2 / view.zoom + 1; y++) {
                const v = cellNumber(layout, x, y);
                const s = layout === 'gauss' ? showG([x, y]).replace(/ /g, '') : String(v);
                const lit = layout === 'gauss' ? (x && y ? isPrime(v) : isPrime(Math.abs(x + y)) && Math.abs(x + y) % 4 === 3) : isPrime(v);
                text(ctx, s, px(x), py(y), { size: clamp((view.zoom * 1.35) / s.length, 7, 15), colour: lit ? INK.background : INK.dim, mono: true });
              }
            }
            if (cell) {
              const s = Math.max(8, view.zoom);
              ctx.strokeStyle = INK.white;
              ctx.lineWidth = 2;
              ctx.strokeRect(px(cell[0]) - s / 2, py(cell[1]) - s / 2, s, s);
            } else if (n > 0) {
              const r = Math.sqrt(n);
              ctx.strokeStyle = INK.white;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(px(r * Math.cos(2 * Math.PI * r)), py(r * Math.sin(2 * Math.PI * r)), Math.max(6, view.zoom * 0.6), 0, 7);
              ctx.stroke();
            }
          }}
        />
        <div className="space-y-3 px-3 pb-3">
          <Key items={layout === 'gauss' ? [[INK.prime, 'Gaussian primes']] : [[INK.prime, 'primes'], ['#7debff', 'primes on your polynomial'], ['#1e5c82', 'its other values']]} />
          <Readings>
            <Reading name="Numbers in view run to">{count(reach)}</Reading>
            <Reading name="You touched" colour={primeHere ? INK.prime : undefined}>{layout === 'gauss' ? (cell ? showG(cell) : 'nothing yet') : n > 0 ? count(n) : 'nothing yet'}</Reading>
            <Reading name={layout === 'gauss' ? 'Its Gaussian factors' : 'Its factors'}>
              {layout === 'gauss' ? (cell && normG(cell) > 1 ? (primeHere ? 'prime' : factorG(cell).primes.map((p) => (p[1] ? `(${showG(p)})` : showG(p))).join(' ')) : '—') : primeHere ? 'prime' : factors ? <Factors of={factors} /> : '—'}
            </Reading>
            <Reading name="Magnification">{view.zoom < 1 ? `${Math.round(1 / view.zoom ** 2)} numbers a pixel` : `${view.zoom.toFixed(1)} pixels a number`}</Reading>
          </Readings>
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          {layouts.length > 1 && <OptionGroup aria-label="How the numbers are laid out" value={layout} options={layouts} onValueChange={(v) => { setLayout(v); setView(START[v]); setSpot(null); }} />}
          <ZoomButtons onZoom={(f) => zoomBy(f, size[0] / 2, size[1] / 2, size[0], size[1])} onReset={() => setView(START[layout])} />
        </div>
        {layout !== 'gauss' && (
          <div className="grid gap-3 sm:grid-cols-[14rem_1fr] sm:items-end">
            <TextField label="Light up the values of" value={typed} maxLength={30} onChange={setTyped} error={bad ? parsed.error : null} />
            <OptionGroup aria-label="Polynomials to try" value={typed} options={POLYNOMIALS} onValueChange={(v) => setTyped(v)} />
          </div>
        )}
        <DemoCallout>
          {layout === 'gauss'
            ? 'Turn the picture by a quarter turn, or flip it in a diagonal, and it is unchanged. Everything there is to know lies in one eighth of it.'
            : !run || run.tried === 0
              ? 'Type a polynomial and its values light up along the spiral.'
              : run.primes === 0
                ? `None of its ${plural(run.tried, 'positive value')} up to 2,000,000 is prime.`
                : `Of its ${plural(run.tried, 'positive value')} up to 2,000,000, ${count(run.primes)} ${run.primes === 1 ? 'is' : 'are'} prime. Ordinary numbers of those sizes would give about ${count(Math.round(run.expected))}, so this polynomial finds primes ${ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(1)} times as often${ratio < 0.95 ? ', which is worse than chance' : ratio < 1.05 ? ', which is no better than chance' : ''}.${run.firstRun > 5 ? ` It starts with ${run.firstRun} primes in a row.` : ''}`}
        </DemoCallout>
        <DemoNote>
          {layout === 'sacks'
            ? 'Each number n sits at distance √n from the centre, after √n turns, so the squares line up on the right. Curves of dots are quadratic polynomials.'
            : layout === 'ulam'
              ? 'The count starts at 1 in the middle and winds outwards. Straight lines of cells are quadratic polynomials, and some of those are richer in primes than others.'
              : 'A cell stands for a + bi, with a across and b up.'}{' '}
          Primes are sieved as you zoom, up to {count(LANDSCAPE_LIMIT)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
