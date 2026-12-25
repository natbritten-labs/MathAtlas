'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { gcd } from '@/lib/number-theory/divisibility';
import { primitiveTriples } from '@/lib/number-theory/triples';
import { Board, Caption, Key, Reading, Readings, Stage, ZoomButtons, clamp, count, dot, niceTicks, segment, text, tickText } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const [LEAST, MOST] = [100, 200_000];
/** The slider moves in equal ratios. */
const STOPS = 60;
const limitAt = (i: number) => { const v = LEAST * (MOST / LEAST) ** (i / STOPS); const unit = 10 ** Math.max(1, Math.floor(Math.log10(v)) - 1); return Math.round(v / unit) * unit; };

/** Every right triangle with whole sides as a dot at its two legs. */
export function CloudOfTriples() {
  // The dots stay as they are while the choice moves, so they are painted once and kept.
  const cloud = useRef<{ key: unknown[]; canvas: HTMLCanvasElement } | null>(null);
  const [stop, setStop] = useState(33);
  const [pick, setPick] = useState<readonly [m: number, n: number]>([62, 25]);
  const [all, setAll] = useState(false);
  const [curves, setCurves] = useState(true);
  const limit = limitAt(stop);
  const found = useMemo(() => primitiveTriples(limit), [limit]);
  const total = found.length / 3;
  const [m, n] = pick;
  const [a, b, c] = [m * m - n * n, 2 * m * n, m * m + n * n];
  const scale = (w: number, h: number) => ({ s: Math.min((w - 46) / limit, (h - 40) / limit), x0: Math.max(40, (w - (h - 40)) / 2), y0: h - 26 });
  const choose = (x: number, y: number) => {
    let best = -1;
    let gap = Infinity;
    for (let i = 0; i < found.length; i += 3) for (const [u, v] of [[found[i], found[i + 1]], [found[i + 1], found[i]]]) {
      const d = (u - x) ** 2 + (v - y) ** 2;
      if (d < gap) [best, gap] = [i, d];
    }
    if (best >= 0) setPick([Math.round(Math.sqrt((found[best + 2] + found[best]) / 2)), Math.round(Math.sqrt((found[best + 2] - found[best]) / 2))]);
  };
  const zoom = (f: number) => { const next = clamp(stop - Math.sign(Math.log(f)) * 2, 0, STOPS); if (next === stop) return false; setStop(next); return true; };
  return (
    <DemoFrame>
      <Board>
        <Caption>Each dot is a triangle: one leg across, the other up. Touch one.</Caption>
        <Stage
          height="clamp(330px, 64vw, 560px)"
          label={`${total} primitive triples with longest side up to ${limit}. Chosen: ${a}, ${b}, ${c}.`}
          deps={[found, pick, all, curves]}
          onZoom={(f) => zoom(f)}
          onDrag={(e) => { const { s, x0, y0 } = scale(e.w, e.h); choose((e.x - x0) / s, (y0 - e.y) / s); }}
          onNudge={(r, u) => {
            // Along the two families of curves: the arrows change m and n, skipping pairs that are not primitive.
            let [i, j] = [m, n];
            for (let k = 0; k < 400; k++) {
              i += r; j += u;
              if (j < 1 || i <= j || i * i + j * j > limit) return;
              if ((i - j) % 2 && gcd(i, j) === 1) { setPick([i, j]); return; }
            }
          }}
          draw={(ctx, w, h) => {
            const { s, x0, y0 } = scale(w, h);
            const R = limit * s;
            for (const v of niceTicks(0, limit, 4)) {
              const reach = Math.sqrt(Math.max(0, R * R - (v * s) ** 2));
              segment(ctx, x0 + v * s, y0, x0 + v * s, y0 - reach, INK.grid);
              segment(ctx, x0, y0 - v * s, x0 + reach, y0 - v * s, INK.grid);
              if (!v) continue;
              text(ctx, tickText(v), x0 + v * s, y0 + 14, { size: 11, colour: INK.dim, align: v > limit * 0.93 ? 'right' : 'center' });
              text(ctx, tickText(v), x0 - 5, y0 - v * s, { size: 11, colour: INK.dim, align: 'right' });
            }
            ctx.beginPath();
            ctx.arc(x0, y0, R, -Math.PI / 2, 0);
            ctx.strokeStyle = INK.axis;
            ctx.lineWidth = 1.2;
            ctx.stroke();
            const size = clamp(170 / Math.sqrt(total), 1.1, 4.5);
            const sharp = Math.min(3, window.devicePixelRatio || 1);
            const key = [found, all, w, h, sharp];
            if (!cloud.current || key.some((v, i) => v !== cloud.current!.key[i])) {
              const canvas = cloud.current?.canvas ?? document.createElement('canvas');
              canvas.width = Math.round(w * sharp);
              canvas.height = Math.round(h * sharp);
              // Many thousands of small squares are quicker to paint without the graphics processor.
              const to = canvas.getContext('2d', { willReadFrequently: true });
              if (!to) return;
              cloud.current = { key, canvas };
              to.setTransform(sharp, 0, 0, sharp, 0, 0);
              const put = (x: number, y: number) => to.fillRect(x0 + x * s - size / 2, y0 - y * s - size / 2, size, size);
              if (all) {
                to.fillStyle = alpha(INK.other, 0.5);
                // Multiples stop where their dots would only make a solid patch.
                const top = Math.min(limit, 20_000);
                for (let i = 0; i < found.length; i += 3) for (let k = 2; k * found[i + 2] <= top; k++) { put(k * found[i], k * found[i + 1]); put(k * found[i + 1], k * found[i]); }
              }
              to.fillStyle = alpha(INK.prime, 0.85);
              for (let i = 0; i < found.length; i += 3) { put(found[i], found[i + 1]); put(found[i + 1], found[i]); }
            }
            ctx.drawImage(cloud.current.canvas, 0, 0, w, h);
            if (curves) {
              const line = (f: (t: number) => [number, number], from: number, to: number, colour: string) => {
                ctx.beginPath();
                for (let i = 0; i <= 120; i++) { const [x, y] = f(from + ((to - from) * i) / 120); ctx.lineTo(x0 + x * s, y0 - y * s); }
                ctx.strokeStyle = colour;
                ctx.lineWidth = 2;
                ctx.stroke();
              };
              // The same m, with n running; then the same n, with m running. Both are arcs of parabolas about the corner.
              const top = Math.min(m, Math.sqrt(Math.max(0, limit - m * m)));
              line((t) => [m * m - t * t, 2 * m * t], 0, top, INK.third);
              line((t) => [t * t - n * n, 2 * t * n], n, Math.sqrt(Math.max(n * n, limit - n * n)), INK.good);
            }
            if (c <= limit) dot(ctx, x0 + a * s, y0 - b * s, 7, INK.white, INK.background);
          }}
        />
        <Key items={[[INK.prime, 'primitive'], ...(all ? [[INK.other, 'multiples of those'] as const] : []), ...(curves ? [[INK.third, `m = ${m}, n running`] as const, [INK.good, `n = ${n}, m running`] as const] : [])]} />
        <Readings>
          <Reading name="Chosen triangle" colour={INK.prime}>{[a, b, c].map(count).join(', ')}</Reading>
          <Reading name="Its m and n">{m} and {n}</Reading>
          <Reading name={`Primitive, longest side to ${count(limit)}`}>{count(total)}</Reading>
          <Reading name="Lehmer’s estimate, limit / 2π">{count(Math.round(limit / (2 * Math.PI)))}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <LabeledSlider label="Longest side allowed" value={stop} displayValue={count(limit)} min={0} max={STOPS} onValueChange={setStop} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={curves} onPressedChange={setCurves}>Curves through the dot</ToggleButton>
          <ToggleButton pressed={all} onPressedChange={setAll}>Add the multiples</ToggleButton>
          <ZoomButtons onZoom={zoom} />
        </div>
        <DemoCallout>{`${m}² − ${n}² = ${count(a)}, 2 × ${m} × ${n} = ${count(b)} and ${m}² + ${n}² = ${count(c)}.${c > limit ? ' This triangle is too large for the frame. Raise the limit or touch another dot.' : ' Keep one of the two numbers fixed and let the other run, and the triangles line up along a parabola.'}`}</DemoCallout>
        <DemoNote>Each triangle appears twice, once for each order of its legs. The number of primitive ones grows in proportion to the limit; Derrick Norman Lehmer proved the factor 1 / 2π in 1900.{all && limit > 20_000 ? ' Multiples are drawn up to a longest side of 20,000.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
