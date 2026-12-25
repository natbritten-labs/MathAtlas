'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ballCount, ballNames, collisions, isJuggleable, orbits, airTime, peak, readPattern, siteSwap, throwName } from '@/lib/combinatorics/juggling';
import { DemoCallout, INK, TextField, disc, label, line, several, tint, useCanvas, useSimLoop, useStill } from '../shared/kit';
import { BEAT, BELOW, UP, drawBall, drawJuggler, roomFor } from './figure';

const PATTERNS = ['3', '441', '531', '51', '5', '504', '6424', '7531', '97531', '91'];
const HIGHEST = 11;

/** Any pattern typed as digits, juggled with real gravity, with its throws unrolled in time beside the figure. */
export function JuggleSiteswap() {
  const still = useStill();
  const [text, setText] = useState('531');
  const [running, setRunning] = useState(() => !still);
  const [pace, setPace] = useState(60);
  const [t, setT] = useState(3.4);
  const [picked, setPicked] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const read = useMemo(() => readPattern(text, HIGHEST), [text]);
  const throws = useMemo(() => (read.ok ? read.throws : []), [read]);
  const good = isJuggleable(throws);
  const clash = useMemo(() => collisions(throws), [throws]);
  const highest = Math.max(...throws, 0);
  const balls = good ? ballCount(throws) : 0;
  useSimLoop((dt) => setT((v) => v + (Math.min(dt, 0.1) / BEAT) * (pace / 100)), running && good, box);

  const load = (s: string) => {
    setText(s);
    setPicked(null);
    setNote('');
  };
  const tap = (i: number) => {
    if (picked === null || picked >= throws.length) {
      setPicked(i);
      setNote('');
      return;
    }
    if (picked === i) return setPicked(null);
    const next = siteSwap(throws, picked, i);
    if (!next) setNote('Those two cannot trade: one of the balls would have to land before it is thrown.');
    else if (Math.max(...next) > HIGHEST) setNote(`That trade needs a throw higher than ${throwName(HIGHEST)}, which is as high as this picture goes.`);
    else {
      setText(next.map(throwName).join(''));
      setNote(`${text.replace(/[\s,]/g, '')} became ${next.map(throwName).join('')}. The two landing places were swapped, so nothing else collides, and the number of balls is the same.`);
    }
    setPicked(null);
  };

  const ref = useCanvas((ctx, w, h) => {
    const wide = w > 640;
    const figure = wide ? w * 0.3 : w;
    const tall = wide ? h : h * 0.6;
    if (!good) {
      // The row of beats with every throw as an arc; the ones that land together are marked.
      const n = throws.length;
      if (!n) {
        label(ctx, 'type a pattern below', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const beats = Math.max(8, Math.min(16, n + highest + 1));
      const gap = (w - 48) / (beats - 1);
      const X = (b: number) => 24 + b * gap;
      const base = h * 0.7;
      const bad = new Set(clash.flat());
      const lift = Math.min(1.8, (base - 40) / Math.max(1, highest * gap * 0.5));
      for (let b = -highest; b < beats; b++) {
        const i = ((b % n) + n) % n;
        const v = throws[i];
        if (!v || b + v < 0) continue;
        ctx.strokeStyle = bad.has(i) ? INK.warn : INK.muted;
        ctx.lineWidth = bad.has(i) ? 2.5 : 1.4;
        ctx.beginPath();
        ctx.ellipse(X(b + v / 2), base, (v * gap) / 2, ((v * gap) / 2) * lift, 0, Math.PI, 2 * Math.PI);
        ctx.stroke();
      }
      const landing = new Set(clash.map(([i]) => (i + throws[i]) % n));
      for (let b = 0; b < beats; b++) {
        const hit = landing.has(b % n);
        disc(ctx, X(b), base, 4, hit ? INK.warn : INK.exact);
        label(ctx, throwName(throws[b % n]), X(b), base + 18, INK.text, 'center');
        if (hit) label(ctx, '×', X(b), base + 36, INK.warn, 'center');
      }
      label(ctx, '× two balls land in one hand on the same beat', w / 2, h - 14, INK.warn, 'center');
      return;
    }
    const metre = Math.min(tall / roomFor(highest), figure / 1);
    const level = tall - BELOW * metre;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, figure, tall);
    ctx.clip();
    drawJuggler(ctx, wide ? figure * 0.5 : w / 2, level, metre, throws, t);
    ctx.restore();
    // The same flight unrolled: time runs across, height is height.
    const left = wide ? figure + 24 : 14;
    const room = w - left - 14;
    const seen = wide ? 13 : 9;
    const step = room / seen;
    const low = wide ? level : h - 34;
    const rise = wide ? metre * UP : (h - tall - 66) / Math.max(1, peak(highest));
    const now = left + step * 3;
    const X = (b: number) => now + (b - t) * step;
    const names = ballNames(throws);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, wide ? 0 : tall, room, h);
    ctx.clip();
    for (let b = Math.floor(t) - highest - 3; b < t + seen; b++) {
      const v = throws[((b % throws.length) + throws.length) % throws.length];
      if (!v) continue;
      const air = airTime(v);
      ctx.strokeStyle = tint(names(b));
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) ctx.lineTo(X(b + (air * i) / 24), low - (air * air * (i / 24) * (1 - i / 24) * rise) / 2);
      ctx.stroke();
      line(ctx, X(b + air), low, X(b + v), low, tint(names(b)), 5);
      if (b <= t && t < b + v) {
        const u = air ? Math.min(1, (t - b) / air) : 1;
        drawBall(ctx, now, low - (air * air * u * (1 - u) * rise) / 2, 6, names(b));
      }
    }
    for (let b = Math.max(0, Math.floor(t) - 4); b < t + seen; b++) {
      label(ctx, throwName(throws[b % throws.length]), X(b), low + 17, b % 2 ? INK.dim : INK.exact, 'center');
    }
    ctx.restore();
    line(ctx, now, low + 6, now, wide ? 24 : tall + 18, INK.point, 1.2, [4, 4]);
    label(ctx, 'now', now, wide ? 14 : tall + 9, INK.point, 'center');
    label(ctx, 'time →', w - 14, wide ? 14 : tall + 9, INK.dim, 'right');
  }, [throws, good, t, clash]);

  const circles = good ? orbits(throws) : [];
  const height = peak(highest) * UP;
  return (
    <DemoFrame>
      <div ref={box} style={{ background: INK.background }}>
        <canvas ref={ref} className="block h-[34rem] w-full sm:h-[27rem]" role="img" aria-label={good ? `A figure juggling ${several(balls, 'ball')} in the pattern ${text}` : `The pattern ${text} drawn as arcs; it cannot be juggled`} />
      </div>
      <DemoControls>
        <TextField label="Pattern: each digit says how many beats later the ball is thrown again" value={text} onChange={load} maxLength={12} error={read.ok ? null : read.error} />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Known patterns">
          {PATTERNS.map((p) => <ActionButton key={p} onClick={() => load(p)}>{p}</ActionButton>)}
        </div>
        {throws.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Trade landing places">
            <span className="mr-1 text-xs text-muted-foreground">Tap two throws to make them trade landing places</span>
            {throws.map((v, i) => (
              <button key={i} type="button" aria-pressed={picked === i} aria-label={`Throw ${i + 1}: ${throwName(v)}`} onClick={() => tap(i)} className={`h-10 min-w-10 rounded-md border px-2 font-mono text-base ${picked === i ? 'border-yellow-400 bg-yellow-400/20' : 'bg-background hover:bg-accent'}`}>
                {throwName(v)}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-end gap-4">
          <ActionButton primary onClick={() => setRunning(!running)} disabled={!good}>{running ? 'Pause' : 'Juggle'}</ActionButton>
          <LabeledSlider className="min-w-44 flex-1" label="Speed" min={10} max={100} step={5} value={pace} displayValue={pace === 100 ? 'real time' : `${pace}%`} onValueChange={setPace} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={good ? balls : throws.length ? `${(throws.reduce((a, b) => a + b, 0) / throws.length).toFixed(2).replace(/\.?0+$/, '')}` : '–'} label={good ? 'balls: the average of the digits' : 'average of the digits'} />
          <DemoStat value={good ? `${height.toFixed(1)} m` : '–'} label="height of the tallest throw above the hands" tone="cyan" />
        </div>
        <DemoCallout>
          {note
            ? note
            : !read.ok
              ? 'Type digits, or pick one of the patterns.'
              : !good
                ? `${text} cannot be juggled. Throw ${clash[0][0] + 1} and throw ${clash[0][1] + 1} come down on the same beat, in the same hand. ${Number.isInteger(throws.reduce((a, b) => a + b, 0) / throws.length) ? 'The average is a whole number all the same, so that test alone does not settle it.' : 'The average of the digits is not a whole number, and that alone rules it out.'}`
                : balls === 0
                  ? 'Nothing is thrown at all. It counts as the pattern with no balls.'
                  : `${several(balls, 'ball')}. ${throws.length > 1 ? (circles.length === 1 ? 'Every ball makes every throw in turn.' : `The balls split into ${circles.length} groups that never exchange throws: ${circles.map((c) => c.beats.map((b) => throwName(throws[b])).join('–')).join(' and ')}.`) : throws[0] % 2 ? 'An odd throw changes hands, so this is a cascade.' : throws[0] === 2 ? 'A 2 is simply held for two beats.' : 'An even throw comes back to the same hand, so the hands never exchange a ball.'} ${highest === 2 || !height ? '' : 'Two beats more in the air cost far more height, because the height goes with the square of the time.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
