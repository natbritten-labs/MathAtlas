'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { gcd } from '@/lib/number-theory/divisibility';
import { Board, Reading, Readings, Stage, clamp, dot, list, plural, segment, text, useLoop, useStill } from '../shared/Kit';
import { INK, alpha, wheel } from '../shared/palette';

const PRESETS = [
  { value: '200×2', label: 'One cusp' }, { value: '200×3', label: 'Two cusps' }, { value: '199×100', label: 'Halving' }, { value: '360×181', label: 'Starburst' }, { value: '24×5', label: 'Pairs' },
] as const;

/** String art: join each hour k of a clock to the hour m·k. */
export function ModularClockVisualizer() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [n, setN] = useState(200);
  const [m, setM] = useState(2);
  const [turning, setTurning] = useState(false);
  const [start, setStart] = useState<number | null>(7);
  useLoop(box, turning, (dt) => setM((v) => (v + dt * 0.35 >= n ? 0 : v + dt * 0.35)));
  const whole = Math.abs(m - Math.round(m)) < 1e-6;
  const mult = Math.round(m);
  const trail = useMemo(() => {
    if (start === null || !whole) return [];
    const out = [start % n];
    for (let i = 0; i < 80; i++) { const next = (out[out.length - 1] * mult) % n; out.push(next); if (out.indexOf(next) < out.length - 1) break; }
    return out;
  }, [start, whole, mult, n]);
  const fixed = whole ? Array.from({ length: n }, (_, k) => k).filter((k) => (k * mult) % n === k) : [];
  const g = gcd(mult, n);
  const angle = (k: number) => (k / n) * 2 * Math.PI - Math.PI / 2;
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <div className="mx-auto max-w-[600px]">
          <Stage
            height="min(92vw, 560px)"
            label={`A clock of ${n} hours with each hour joined to ${m.toFixed(whole ? 0 : 1)} times itself.`}
            deps={[n, m, trail]}
            onDrag={(p) => { const at = Math.atan2(p.y - p.h / 2, p.x - p.w / 2) + Math.PI / 2; setStart(((Math.round((at / (2 * Math.PI)) * n) % n) + n) % n); }}
            onNudge={(r, u) => { setTurning(false); if (r) setStart((s) => (((s ?? 0) + r) % n + n) % n); if (u) setM((v) => clamp(Math.round(v) + u, 0, n - 1)); }}
            draw={(ctx, w, h) => {
              const R = Math.min(w, h) / 2 - (n <= 60 ? 24 : 12);
              const at = (k: number) => [w / 2 + R * Math.cos(angle(k)), h / 2 + R * Math.sin(angle(k))] as const;
              ctx.globalCompositeOperation = 'lighter';
              const strength = clamp(60 / n, 0.16, 0.7);
              ctx.lineWidth = n > 150 ? 1 : 1.5;
              for (let k = 0; k < n; k++) {
                const to = k * m;
                const [x0, y0] = at(k);
                const [x1, y1] = at(to);
                ctx.globalAlpha = trail.length ? strength * 0.8 : strength;
                ctx.strokeStyle = wheel(Math.hypot(x1 - x0, y1 - y0) / (2.2 * R), 58);
                ctx.beginPath();
                ctx.moveTo(x0, y0);
                ctx.lineTo(x1, y1);
                ctx.stroke();
              }
              ctx.globalAlpha = 1;
              ctx.globalCompositeOperation = 'source-over';
              ctx.beginPath();
              ctx.arc(w / 2, h / 2, R, 0, 7);
              ctx.strokeStyle = INK.faint;
              ctx.lineWidth = 1.5;
              ctx.stroke();
              if (n <= 60) for (let k = 0; k < n; k++) text(ctx, String(k), w / 2 + (R + 13) * Math.cos(angle(k)), h / 2 + (R + 13) * Math.sin(angle(k)), { size: n > 40 ? 10 : 12, colour: k === start ? INK.white : INK.dim });
              for (let i = 1; i < trail.length; i++) segment(ctx, ...at(trail[i - 1]), ...at(trail[i]), alpha(INK.white, 0.85), 2);
              trail.forEach((k, i) => dot(ctx, ...at(k), i ? 4 : 7, i ? INK.white : INK.prime, INK.background));
            }}
          />
        </div>
        <Readings>
          <Reading name="Hours on the clock, n">{n}</Reading>
          <Reading name="Multiply by, m" colour={INK.prime}>{whole ? mult : m.toFixed(2)}</Reading>
          <Reading name="Following">{start === null ? 'touch the rim' : trail.length ? `${trail.slice(0, 5).join(' → ')}${trail.length > 5 ? ' …' : ''}` : 'between whole numbers'}</Reading>
          <Reading name="Hours that stay put">{whole ? (fixed.length > 4 ? plural(fixed.length, 'hour') : list(fixed)) : '—'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Patterns to try" value={`${n}×${mult}`} options={PRESETS} onValueChange={(v) => { const [a, b] = v.split('×').map(Number); setN(a); setM(b); setTurning(false); setStart(null); }} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Multiply by" value={Math.min(n - 1, mult)} min={0} max={n - 1} onValueChange={(v) => { setM(v); setTurning(false); }} />
          <LabeledSlider label="Hours on the clock" value={n} min={5} max={400} onValueChange={(v) => { setN(v); setM((x) => Math.min(Math.round(x), v - 1)); setStart((s) => (s === null ? null : s % v)); }} />
        </div>
        <ActionButton primary={!turning} onClick={() => { if (still) setM((v) => (Math.round(v) + 1) % n); else { if (turning) setM((v) => Math.round(v) % n); setTurning((t) => !t); } }}>{still ? 'Next multiplier' : turning ? 'Stop on a whole number' : 'Turn the multiplier slowly'}</ActionButton>
        <DemoCallout>
          {!whole
            ? 'Between whole numbers the strings glide from one pattern to the next. Stop it and the clock makes sense again.'
            : mult === 0
              ? 'Multiplying by 0 sends every hour to 0.'
              : mult === 1
                ? 'Multiplying by 1 leaves every hour where it is, so no string is drawn.'
                : `${mult} × k and ${mult} × k + ${n} are the same hour, so the strings wrap round. ${g === 1 ? `${mult} and ${n} share no factor, so every hour is hit exactly once and the pattern can be undone.` : `${mult} and ${n} share the factor ${g}, so only one hour in ${g} is ever hit, and the way back is lost.`}`}
          {whole && mult > 1 && mult <= 8 && n >= 120 ? ` The strings lean on a curve with ${plural(mult - 1, 'cusp')}, always one fewer than the multiplier.` : ''}
        </DemoCallout>
        <DemoNote>Touch the rim to follow one hour as it is multiplied again and again. For m = 2 the strings outline a cardioid, a heart-shaped curve.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
