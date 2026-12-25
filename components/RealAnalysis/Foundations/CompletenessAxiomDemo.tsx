'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { closingIn } from '@/lib/real-analysis/line';
import { tryNumber } from '@/lib/real-analysis/digits';
import { textQ, toNumber } from '@/lib/real-analysis/rational';
import { Digits, INK, Key, Legend, MONO, SMALL, Stage, TypeBox, box, disc, Stat, DemoCallout, line, makeFrame, useSimLoop, useStill } from '../shared/kit';

const DEEP = 60;
const EXAMPLES = ['sqrt(2)', '22/7', 'pi', '(1+sqrt(5))/2', '0.375', 'e'];

/**
 * A shaft through the fractions. Down the picture is magnification, one power of ten at a time; across
 * is distance from the number, magnified by that much. A fraction starts near the middle and streams
 * away, except the number itself, if it is a fraction.
 */
export function CompletenessAxiomDemo() {
  const [source, setSource] = useState('sqrt(2)');
  const [depth, setDepth] = useState(1.6);
  const still = useStill();
  const [falling, setFalling] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const number = useMemo(() => tryNumber(source).expr!, [source]);
  const walls = useMemo(() => closingIn(number, DEEP + 3), [number]);
  // a fraction p/q stops the fall about where it has been the nearest of all for a while
  const ground = walls.hit ?? walls.seems;
  const floor = ground ? Math.max(1.5, Math.log10(Number(ground.d)) * 2 + 1.2) : Infinity;
  const stop = Math.min(DEEP, floor);
  useSimLoop((dt) => {
    const next = Math.min(stop, depth + dt * (2.2 + depth * 0.14));
    setDepth(next);
    if (next >= stop) setFalling(false);
  }, falling, root);
  const at = Math.min(depth, stop);
  const landed = at >= floor - 1e-9;

  const passed = walls.list.filter((k) => -Math.log10(Math.abs(k.gap)) < at + 0.02);
  const below = passed.filter((k) => k.gap < 0).at(-1);
  const above = passed.filter((k) => k.gap > 0).at(-1);

  return (
    <DemoFrame>
      <div ref={root}>
        <Stage
          height={(w) => (w < 560 ? 440 : 500)}
          label={`A fall through the fractions around ${source}, magnified ten to the ${at.toFixed(0)} times`}
          frame={(w, h) => makeFrame(w, h, [-1, 1], [at + 2.6, at - 1.5], { left: 0, right: 0, top: 0, bottom: 0 })}
          deps={[walls, at, landed]}
          scrub={(_, y, phase, f) => {
            if (phase === 'start') setFalling(false);
            if (Number.isFinite(y)) setDepth((d) => Math.max(0, Math.min(stop, d + (y - (f.y0 + f.y1) / 2) * 0.04)));
          }}
          draw={(ctx, f) => {
            const dark = ctx.createRadialGradient(f.x(0), f.y(at), 10, f.x(0), f.y(at), f.w * 0.55);
            dark.addColorStop(0, 'rgba(52, 211, 153, 0.16)');
            dark.addColorStop(1, 'rgba(10, 10, 26, 0)');
            ctx.fillStyle = dark;
            ctx.fillRect(0, 0, f.w, f.h);
            for (let s = Math.ceil(f.y1); s <= f.y0; s++) {
              line(ctx, 0, f.y(s), f.w, f.y(s), INK.grid);
              ctx.font = SMALL;
              ctx.fillStyle = INK.dim;
              ctx.textAlign = 'left';
              if (s >= 0 && Math.abs(f.y(s) - f.y(at)) > 14) {
                ctx.fillText('×10', 8, f.y(s) - 6);
                ctx.fillText(String(s), 28, f.y(s) - 10);
              }
            }
            const names: { x: number; y: number }[] = [];
            walls.list.forEach((k) => {
              const s0 = -Math.log10(Math.abs(k.gap));
              const near = Math.exp(-Math.abs(s0 - at) * 0.35);
              const colour = k.gap < 0 ? INK.curve : INK.other;
              if (s0 < f.y1 - 0.2 || s0 > f.y0 + 2) return;
              ctx.save();
              ctx.globalAlpha = 0.25 + 0.75 * near;
              ctx.strokeStyle = colour;
              ctx.lineWidth = 1 + 2.4 * near;
              ctx.shadowColor = colour;
              ctx.shadowBlur = 10 * near;
              ctx.beginPath();
              for (let i = 0; i <= 90; i++) {
                const s = s0 - (3.6 * i) / 90;
                const x = f.x(Math.sign(k.gap) * 10 ** (s - s0));
                if (i) ctx.lineTo(x, f.y(s));
                else ctx.moveTo(x, f.y(s));
              }
              ctx.stroke();
              // a label where the wall is a third of the way in, if there is room
              const text = textQ(k.x);
              const sl = s0 - 0.36;
              const lx = f.x(Math.sign(k.gap) * 0.43);
              const ly = f.y(sl);
              if (text.length <= 17 && ly > 12 && ly < f.h - 8 && names.every((n) => Math.abs(n.y - ly) > 15 || Math.abs(n.x - lx) > f.w * 0.3)) {
                names.push({ x: lx, y: ly });
                ctx.shadowBlur = 0;
                ctx.globalAlpha = Math.min(1, 0.5 + near);
                ctx.font = MONO;
                ctx.fillStyle = colour;
                ctx.textAlign = k.gap < 0 ? 'right' : 'left';
                ctx.fillText(text, lx + (k.gap < 0 ? -8 : 8), ly);
              }
              ctx.restore();
            });
            if (ground) {
              const y = f.y(floor);
              box(ctx, f.x(0) - 34, y + 10, 68, f.h, 'rgba(251, 191, 36, 0.22)', INK.point);
              ctx.font = MONO;
              ctx.fillStyle = INK.point;
              ctx.textAlign = 'center';
              ctx.fillText(textQ(ground), f.x(0), Math.min(f.h - 8, y + 30));
            }
            ctx.save();
            ctx.shadowColor = INK.point;
            ctx.shadowBlur = 22;
            disc(ctx, f.x(0), f.y(at), 9, INK.point);
            ctx.restore();
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>fractions below the number</Key>
          <Key colour={INK.other}>fractions above it</Key>
          <Key colour={INK.point} dot>the ball, exactly at the number</Key>
        </Legend>
        <TypeBox label="Drop at" aria-label="number to drop the ball at" value={source} check={(s) => tryNumber(s).error} onChange={(s) => (setSource(s), setDepth(still ? 1.6 : 0), setFalling(!still))} presets={EXAMPLES} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={!falling} onClick={() => (depth >= stop ? (setDepth(0), setFalling(true)) : setFalling(!falling))}>{falling ? 'Hold' : depth >= stop ? 'Drop again' : 'Let go'}</ActionButton>
        </div>
        <LabeledSlider label="Depth, in powers of ten" displayValue={`10^${at.toFixed(1)}`} value={at} min={0} max={DEEP} step={0.1} onValueChange={(v) => (setFalling(false), setDepth(v))} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={below ? <Digits className="whitespace-normal text-base">{textQ(below.x)}</Digits> : '—'} label="last fraction to slide out of view, below" />
          <Stat value={above ? <Digits className="whitespace-normal text-base">{textQ(above.x)}</Digits> : '—'} label="last fraction to slide out of view, above" tone="blue" />
        </div>
        <DemoCallout>
          {landed && !walls.hit
            ? `The ball has stopped at ${textQ(ground!)}. More than a hundred digits of your number agree with it. That is no proof that the two are equal, but here a little algebra may give one.`
            : landed
            ? `The ball has landed. This number is the fraction ${textQ(walls.hit!)}, about ${toNumber(walls.hit!).toPrecision(6)}, so there is something there to stand on.`
            : at >= DEEP
              ? ground
                ? 'Still falling, but this number seems to be a fraction with a very large denominator, and it lies further down.'
                : 'Sixty powers of ten down and no fraction has stopped the ball. A zoom cannot settle whether one ever would. But if the number is irrational none will, and a line made of fractions alone has a hole here.'
              : 'Every fraction that comes close slides away to one side as the magnification grows. The walls crowd in again and again, and so far the middle is empty.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
