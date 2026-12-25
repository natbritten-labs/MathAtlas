'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { paintZeta, type ZetaView } from '@/lib/number-theory/zeta-picture';
import { zeta, zetaZeros } from '@/lib/rh/zeta';
import { Board, Caption, Key, Reading, Readings, Stage, ZoomButtons, clamp, dot, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';
import type { ZetaJob, ZetaPicture } from './zeta.worker';

const HOME: ZetaView = { re: 0.5, im: 12, tall: 46 };
const PLACES: { label: string; view: ZetaView }[] = [
  { label: 'First zeros', view: { re: 0.5, im: 20, tall: 18 } },
  { label: 'The pole at 1', view: { re: 1, im: 0, tall: 5 } },
  { label: 'Zeros at −2, −4, −6', view: { re: -5, im: 0, tall: 11 } },
  { label: 'A close pair near 7005', view: { re: 0.5, im: 7005.08, tall: 2 } },
];

/** Paint in a worker when there is one, and in one coarse pass here when there is not. */
function usePicture(view: ZetaView, [w, h]: [number, number]) {
  const [picture, setPicture] = useState<{ canvas: HTMLCanvasElement; view: ZetaView } | null>(null);
  const worker = useRef<Worker | null>(null);
  const [broken, setBroken] = useState(false);
  const id = useRef(0);
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    if (!w || !h) return;
    const show = (pixels: Uint8ClampedArray, of: ZetaView, pw: number, ph: number) => {
      const canvas = document.createElement('canvas');
      canvas.width = pw;
      canvas.height = ph;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const image = ctx.createImageData(pw, ph);
      image.data.set(pixels);
      ctx.putImageData(image, 0, 0);
      setPicture({ canvas, view: of });
    };
    const job: ZetaJob = { id: ++id.current, w: Math.round(w), h: Math.round(h), view };
    try {
      if (broken) throw new Error('the worker did not start');
      worker.current ??= new Worker(new URL('./zeta.worker.ts', import.meta.url), { type: 'module' });
      worker.current.onmessage = (e: MessageEvent<ZetaPicture>) => { if (e.data.id === id.current) show(new Uint8ClampedArray(e.data.pixels), e.data.view, e.data.w, e.data.h); };
      worker.current.onerror = () => setBroken(true);
      worker.current.postMessage(job);
    } catch {
      const [pw, ph] = [Math.round(w / 4), Math.round(h / 4)];
      const t = setTimeout(() => { const p = new Uint8ClampedArray(4 * pw * ph); paintZeta(p, pw, ph, view, 1); show(p, view, pw, ph); }, 60);
      return () => clearTimeout(t);
    }
  }, [view, w, h, broken]);
  return picture;
}

const show = (v: number, d = 4) => (Math.abs(v) < 0.5 * 10 ** -d ? '0' : v.toFixed(d)).replace('-', '−');
const complexText = (re: number, im: number, d = 4) => `${show(re, d)} ${im < 0 ? '−' : '+'} ${show(Math.abs(im), d)}i`;

/** Riemann's function over the complex plane, to drag and zoom. */
export function ZetaDomainColoring() {
  const [view, setView] = useState<ZetaView>(HOME);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const [spot, setSpot] = useState<{ re: number; im: number }>({ re: 0.5, im: 14.1347 });
  const picture = usePicture(view, size);
  const zeros = useMemo(() => zetaZeros(60), []);
  const zoom = (f: number, x: number, y: number, w: number, h: number) => {
    const tall = clamp(view.tall / f, 0.02, 90);
    if (tall === view.tall) return false;
    const [a, b] = [view.tall / h, tall / h];
    setView({ tall, re: view.re + (x - w / 2) * (a - b), im: view.im - (y - h / 2) * (a - b) });
    return true;
  };
  const move = (dx: number, dy: number, h: number) => setView((v) => ({ ...v, re: clamp(v.re - (dx * v.tall) / h, -40, 40), im: clamp(v.im + (dy * v.tall) / h, -8000, 8000) }));
  const value = zeta(spot);
  const near = zeros.find((g) => Math.hypot(spot.re - 0.5, Math.abs(spot.im) - g) < view.tall / 60);
  const goto = (v: ZetaView, s: { re: number; im: number }) => { setView(v); setSpot(s); };
  const next = () => { const g = zeros.find((z) => z > spot.im + 1e-3) ?? zeros[0]; goto({ re: 0.5, im: g, tall: Math.min(view.tall, 12) }, { re: 0.5, im: g }); };
  const absolute = Math.hypot(value.re, value.im);
  return (
    <DemoFrame>
      <Board>
        <Caption>Each point s of the plane is coloured by the value ζ(s). The dashed line is the critical line. Drag to move, touch to read a value.</Caption>
        <Stage
          height="clamp(340px, 62vw, 540px)"
          label={`The zeta function near ${complexText(view.re, view.im, 1)}. Reading at ${complexText(spot.re, spot.im, 2)}.`}
          cursor="grab"
          deps={[picture, view, spot, size]}
          onZoom={zoom}
          onNudge={(r, u) => move(-40 * r, 40 * u, size[1] || 400)}
          onDrag={(p, first) => { if (first) setSpot({ re: view.re + ((p.x - p.w / 2) * view.tall) / p.h, im: view.im - ((p.y - p.h / 2) * view.tall) / p.h }); else move(p.dx, p.dy, p.h); }}
          draw={(ctx, w, h) => {
            if (w !== size[0] || h !== size[1]) queueMicrotask(() => setSize([w, h]));
            const k = h / view.tall;
            const X = (re: number) => w / 2 + (re - view.re) * k;
            const Y = (im: number) => h / 2 - (im - view.im) * k;
            if (picture) {
              const tall = picture.view.tall * k;
              const wide = tall * (picture.canvas.width / picture.canvas.height);
              ctx.drawImage(picture.canvas, X(picture.view.re) - wide / 2, Y(picture.view.im) - tall / 2, wide, tall);
            }
            segment(ctx, X(0.5), 0, X(0.5), h, INK.white, 1.5, [6, 5]);
            for (const v of [0, 1]) segment(ctx, X(v), 0, X(v), h, alpha(INK.white, 0.3), 1);
            const step = [0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20].find((s) => s * k >= 44) ?? 20;
            const places = Math.max(0, -Math.floor(Math.log10(step)));
            for (let v = Math.ceil((view.im - view.tall / 2) / step) * step; v < view.im + view.tall / 2; v += step) text(ctx, `${v.toFixed(places)}i`, 5, Y(v), { size: 11, align: 'left', halo: true });
            for (let v = Math.ceil((view.re - w / 2 / k) / step) * step; v < view.re + w / 2 / k; v += step) if (X(v) > 40 && X(v) < w - 12) text(ctx, v.toFixed(places), X(v), h - 9, { size: 11, halo: true });
            ctx.lineWidth = 3;
            ctx.strokeStyle = INK.background;
            ctx.beginPath();
            ctx.arc(X(spot.re), Y(spot.im), 9, 0, 7);
            ctx.stroke();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = INK.white;
            ctx.stroke();
            dot(ctx, X(spot.re), Y(spot.im), 2, INK.white);
          }}
        />
        <div className="space-y-1">
          <div className="h-3 w-full rounded" style={{ background: 'linear-gradient(90deg, hsl(0 85% 55%), hsl(60 85% 55%), hsl(120 85% 45%), hsl(180 85% 45%), hsl(240 85% 60%), hsl(300 85% 55%), hsl(360 85% 55%))' }} />
          <div className="flex justify-between text-[11px]" style={{ color: INK.dim }}><span>positive</span><span>i direction</span><span>negative</span><span>−i direction</span><span>positive</span></div>
        </div>
        <Key items={[['#000', 'black: a zero'], [INK.white, 'white: very large'], [INK.axis, 'each step in shade: twice the size']]} />
        <Readings>
          <Reading name="s">{complexText(spot.re, spot.im)}</Reading>
          <Reading name="ζ(s)" colour={INK.prime}>{Number.isFinite(absolute) ? complexText(value.re, value.im) : 'infinite'}</Reading>
          <Reading name="Size of ζ(s)">{Number.isFinite(absolute) ? (absolute >= 1e4 ? absolute.toExponential(2) : absolute.toFixed(5)) : 'infinite'}</Reading>
          <Reading name="Magnification">{Math.round((size[1] || 400) / view.tall)} pixels a unit</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={next}>Next zero up the line</ActionButton>
          {PLACES.map((p) => <ActionButton key={p.label} onClick={() => goto(p.view, { re: p.view.re, im: p.view.im })}>{p.label}</ActionButton>)}
        </div>
        <ZoomButtons onZoom={(f) => zoom(f, size[0] / 2, size[1] / 2, size[0] || 600, size[1] || 400)} onReset={() => setView(HOME)} />
        <DemoCallout tone={near ? 'emerald' : undefined}>
          {near
            ? `Close to a zero at ½ ${spot.im < 0 ? '−' : '+'} ${near.toFixed(6)}i. All the colours meet there, once each, which shows that it is a simple zero.`
            : 'At a zero all the colours meet in a black point. At the pole, s = 1, they meet in white and run the other way round. To the right of 1 the picture is calm and nearly all red, because ζ(s) stays close to 1.'}
        </DemoCallout>
        <DemoNote>Values are worked out here with Euler–Maclaurin summation to the right of 0, and with Riemann’s functional equation to the left. The two zeros near 7005 were found by D. H. Lehmer in 1956 and are only 0.04 apart.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
