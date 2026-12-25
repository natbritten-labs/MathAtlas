'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { inSieve, oddSieve } from '@/lib/number-theory/landscape';
import { spokesOf } from '@/lib/number-theory/progressions';
import { Board, Caption, Key, PixelSvg, Reading, Readings, Stage, ZoomButtons, clamp, count, dot, segment, text } from '../shared/Kit';
import { INK, alpha, wheel } from '../shared/palette';

const LIMIT = 2_000_000;

/** The bytes of some colours, read back from a small hidden canvas. */
function inks(colours: string[]): Uint32Array | null {
  const canvas = document.createElement('canvas');
  canvas.width = colours.length;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  colours.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(i, 0, 1, 1); });
  return new Uint32Array(ctx.getImageData(0, 0, colours.length, 1).data.buffer);
}

/** Wind the numbers round a wheel of m spokes, or one radian at a time, and light the primes. */
export function PrimeSpokes() {
  const [bits, setBits] = useState<Uint8Array | null>(null);
  useEffect(() => { const id = setTimeout(() => setBits(oddSieve(LIMIT)), 0); return () => clearTimeout(id); }, []);
  const sheet = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'spokes' | 'radian'>('spokes');
  const [m, setM] = useState(30);
  const [reach, setReach] = useState(3000);
  const radian = mode === 'radian';
  const step = radian ? 1 : (2 * Math.PI) / m;
  const lanes = useMemo(() => (radian ? [] : spokesOf(m)), [m, radian]);
  const totals = useMemo(() => {
    const out = new Array<number>(m).fill(0);
    if (bits && !radian) for (let n = 2; n <= reach; n++) if (inSieve(bits, n)) out[n % m]++;
    return out;
  }, [bits, m, reach, radian]);
  const primes = totals.reduce((a, b) => a + b, 0);
  const best = Math.max(1, ...totals);
  const zoom = (f: number) => { const next = Math.round(clamp(reach / f, 100, LIMIT)); if (next === reach) return false; setReach(next); return true; };
  // The arms of the radian picture are the remainders modulo this number, and primes keep to those that share no factor with it.
  const cycle = reach < 260 ? 6 : reach < 40_000 ? 44 : 710;
  const arms = spokesOf(cycle).length;
  const range = lanes.map((a) => totals[a]);
  return (
    <DemoFrame>
      <Board>
        <Stage
          height="clamp(330px, 62vw, 540px)"
          label={radian ? `Primes up to ${reach}, turning one radian at each step.` : `Primes up to ${reach} on a wheel of ${m} spokes.`}
          deps={[bits, step, reach, radian, lanes, totals]}
          onZoom={(f) => zoom(f)}
          draw={(ctx, w, h) => {
            const [cx, cy] = [w / 2, h / 2];
            const R = Math.min(w, h) / 2 - (radian ? 4 : 18);
            // Fill the corners as well as the circle in the radian picture.
            const far = radian ? Math.hypot(w, h) / 2 : R;
            const k = R / reach;
            if (!radian) for (let a = 0; a < m; a++) {
              const open = lanes.includes(a);
              const [c, s] = [Math.cos(a * step - Math.PI / 2), Math.sin(a * step - Math.PI / 2)];
              segment(ctx, cx, cy, cx + R * c, cy + R * s, open ? alpha(INK.prime, 0.16) : INK.grid, 1);
              if (m <= 40 || open && m <= 66) text(ctx, String(a), cx + (R + 10) * c, cy + (R + 10) * s, { size: 11, colour: open ? INK.prime : INK.dim });
            }
            if (!bits) return;
            const top = Math.min(LIMIT, Math.floor(far / k));
            const size = clamp(110 / Math.sqrt(top), 0.55, 5);
            ctx.fillStyle = INK.axis;
            if (top <= 1500) for (let n = 1; n <= top; n++) ctx.fillRect(cx + n * k * Math.cos(n * step - Math.PI / 2) - 0.6, cy + n * k * Math.sin(n * step - Math.PI / 2) - 0.6, 1.2, 1.2);
            const colours = radian ? [INK.prime] : totals.map((_, a) => wheel(a / m, 64));
            if (size > 1.6) {
              for (let n = 2; n <= top; n++) {
                if (!inSieve(bits, n)) continue;
                const a = n * step - Math.PI / 2;
                dot(ctx, cx + n * k * Math.cos(a), cy + n * k * Math.sin(a), size / 1.3, colours[n % colours.length]);
              }
              return;
            }
            // There may be 150,000 primes in view, so set their pixels directly instead of drawing each one.
            const sharp = Math.min(3, window.devicePixelRatio || 1);
            const [pw, ph] = [Math.round(w * sharp), Math.round(h * sharp)];
            const page = (sheet.current ??= document.createElement('canvas'));
            page.width = pw;
            page.height = ph;
            const to = page.getContext('2d');
            const ink = inks(colours);
            if (!to || !ink) return;
            const image = to.createImageData(pw, ph);
            const pixels = new Uint32Array(image.data.buffer);
            const side = Math.max(1, Math.round(size * sharp));
            for (let n = 2; n <= top; n++) {
              if (!inSieve(bits, n)) continue;
              const a = n * step - Math.PI / 2;
              const x = Math.round((cx + n * k * Math.cos(a)) * sharp - side / 2);
              const y = Math.round((cy + n * k * Math.sin(a)) * sharp - side / 2);
              if (x < 0 || y < 0 || x + side > pw || y + side > ph) continue;
              const c = ink[n % ink.length];
              for (let v = y; v < y + side; v++) for (let u = x; u < x + side; u++) pixels[v * pw + u] = c;
            }
            to.putImageData(image, 0, 0);
            ctx.drawImage(page, 0, 0, w, h);
          }}
        />
        {!radian && (
          <>
            <Caption>Primes on each spoke. The line is an equal share for each open spoke.</Caption>
            <PixelSvg height={110} label={`Primes on each of ${m} spokes`}>
              {(w, h) => {
                const s = w / m;
                const share = primes / Math.max(1, lanes.length);
                const y = (v: number) => h - 18 - (v / best) * (h - 28);
                return (
                  <>
                    {totals.map((v, a) => <rect key={a} x={a * s + s * 0.1} width={s * 0.8} y={y(v)} height={Math.max(v ? 1.5 : 0, h - 18 - y(v))} fill={lanes.includes(a) ? wheel(a / m, 64) : INK.bad} />)}
                    <line x1={0} x2={w} y1={y(share)} y2={y(share)} stroke={INK.white} strokeDasharray="5 4" />
                    {totals.map((_, a) => (a % Math.max(1, Math.ceil(24 / s)) === 0 ? <text key={a} x={(a + 0.5) * s} y={h - 4} fontSize={11} textAnchor="middle" fill={INK.dim}>{a}</text> : null))}
                  </>
                );
              }}
            </PixelSvg>
            <Key items={[[INK.prime, `open spokes: the number shares no factor with ${m}`], [INK.bad, 'closed spokes: at most one prime each']]} />
          </>
        )}
        <Readings>
          <Reading name="Numbers up to">{count(reach)}</Reading>
          {radian ? <Reading name="Arms at this distance">{arms} of {cycle}</Reading> : <Reading name="Open spokes, φ(m)" colour={INK.prime}>{lanes.length} of {m}</Reading>}
          {radian ? <Reading name="Full turns made">{count(Math.floor(reach / (2 * Math.PI)))}</Reading> : <Reading name="Fewest on an open spoke">{count(Math.min(...range))}</Reading>}
          {radian ? <Reading name="One turn is">2π ≈ 6.283 steps</Reading> : <Reading name="Most on an open spoke">{count(Math.max(...range))}</Reading>}
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="How to wind" value={mode} options={[{ value: 'spokes', label: 'm steps to a turn' }, { value: 'radian', label: 'One radian a step' }]} onValueChange={(v) => { setMode(v); setReach(v === 'radian' ? 12_000 : 3000); }} />
        <div className="grid gap-4 sm:grid-cols-2">
          {!radian && <LabeledSlider label="Spokes, m" value={m} min={2} max={90} onValueChange={setM} />}
          <LabeledSlider label="Numbers up to" value={Math.round(Math.log10(reach) * 100)} displayValue={count(reach)} min={200} max={630} onValueChange={(v) => setReach(Math.min(LIMIT, Math.round(10 ** (v / 100))))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ZoomButtons onZoom={zoom} />
          {radian ? [200, 12_000, 400_000].map((v) => <ActionButton key={v} onClick={() => setReach(v)}>Up to {count(v)}</ActionButton>) : [10, 24, 30, 60].map((v) => <ActionButton key={v} onClick={() => setM(v)}>m = {v}</ActionButton>)}
        </div>
        <DemoCallout>
          {radian
            ? `Six steps of one radian fall a little short of a turn, 44 steps are almost exactly 7 turns, and 710 steps are 113 turns to within six hundred-thousandths of a radian. So the arms are remainders on division by 6, then 44, then 710. The primes light only those that share no factor with it, here ${arms} of ${cycle}. Those numbers come from the fractions 22 ⁄ 7 and 355 ⁄ 113 for π.`
            : `A spoke is closed when its number shares a factor with ${m}, and holds at most one prime. Dirichlet proved in 1837 that every open spoke has infinitely many. ${primes > 60 ? `Here they hold between ${count(Math.min(...range))} and ${count(Math.max(...range))}.` : 'Zoom out to see them even up.'}`}
        </DemoCallout>
        <DemoNote>Zoom out with the slider, the buttons or a mouse wheel. Distance from the middle is the number itself.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
