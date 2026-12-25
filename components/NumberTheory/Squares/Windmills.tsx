'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { flipMill, windmillWalk, windmills, zagier, type Windmill } from '@/lib/number-theory/squares';
import { Board, Caption, Key, Panels, Reading, Readings, Stage, plural } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

const PRIMES = sieveOfEratosthenes(420).filter((p) => p % 4 === 1);
const same = (a: Windmill, b: Windmill) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

/** One windmill, centred: a square of side x, and on each side an arm that runs y along it from a corner and z outwards. `hand` −1 mirrors it. */
function drawMill(ctx: CanvasRenderingContext2D, [x, y, z]: Windmill, cx: number, cy: number, room: number, fine: boolean, hand = 1) {
  const s = room / 2 / Math.max(x / 2 + z, y - x / 2);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(hand, 1);
  ctx.fillStyle = INK.prime;
  ctx.fillRect((-x / 2) * s, (-x / 2) * s, x * s, x * s);
  const lines = (left: number, top: number, wide: number, tall: number) => {
    if (!fine || s <= 5) return;
    ctx.strokeStyle = alpha(INK.background, 0.5);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 1; i < wide; i++) { ctx.moveTo((left + i) * s, top * s); ctx.lineTo((left + i) * s, (top + tall) * s); }
    for (let i = 1; i < tall; i++) { ctx.moveTo(left * s, (top + i) * s); ctx.lineTo((left + wide) * s, (top + i) * s); }
    ctx.stroke();
  };
  lines(-x / 2, -x / 2, x, x);
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = piece(k + 1);
    ctx.fillRect((-x / 2) * s, (-x / 2 - z) * s, y * s, z * s);
    lines(-x / 2, -x / 2 - z, y, z);
    ctx.strokeStyle = INK.background;
    ctx.lineWidth = fine ? 1.5 : 0.7;
    ctx.strokeRect((-x / 2) * s, (-x / 2 - z) * s, y * s, z * s);
    ctx.rotate(Math.PI / 2);
  }
  ctx.restore();
}

/** Whether Zagier's step keeps the outline only up to a mirror image. */
const mirrors = ([x, y, z]: Windmill) => x >= y - z && x < 2 * y;

/** Zagier's windmills: two ways to pair them off show that every prime 4k + 1 is a sum of two squares. */
export function Windmills() {
  const [i, setI] = useState(PRIMES.indexOf(73));
  const p = PRIMES[i];
  const all = useMemo(() => windmills(p), [p]);
  const [pick, setPicked] = useState<Windmill>([1, 1, 18]);
  const [hand, setHand] = useState(1);
  const setPick = (m: Windmill, h = 1) => { setPicked(m); setHand(h); };
  const at = Math.max(0, all.findIndex((m) => same(m, pick)));
  const mill = all[at];
  const [x, y, z] = mill;
  const partner = zagier(mill);
  const walk = useMemo(() => windmillWalk(p), [p]);
  const place = walk.findIndex((m) => same(m, mill));
  const end = walk[walk.length - 1];
  const choose = (k: number) => { setI(k); setPick([1, 1, (PRIMES[k] - 1) / 4]); };
  const grid = (w: number, h: number) => { let best = { per: 1, size: 0 }; for (let per = 1; per <= all.length; per++) { const size = Math.min(w / per, h / Math.ceil(all.length / per)); if (size > best.size) best = { per, size }; } return best; };
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>The chosen windmill: {x} × {x} + 4 × {y} × {z} = {p} small squares</Caption>
            <Stage height="clamp(250px, 40vw, 350px)" label={`A windmill with a square of side ${x} and four arms of ${y} by ${z}.`} deps={[mill, hand]} draw={(ctx, w, h) => drawMill(ctx, mill, w / 2, h / 2, Math.min(w, h) - 16, true, hand)} />
          </div>
          <div>
            <Caption>All {all.length} windmills made of {p} squares. Touch one.</Caption>
            <Stage
              height="clamp(220px, 40vw, 350px)"
              label={`${all.length} windmills. Number ${at + 1} chosen.`}
              deps={[all, mill]}
              onDrag={(e) => { const { per, size } = grid(e.w, e.h); const [c, r] = [Math.floor((e.x - (e.w - per * size) / 2) / size), Math.floor(e.y / size)]; const m = all[r * per + c]; if (m && c >= 0 && c < per) setPick(m); }}
              onNudge={(r, u) => setPick(all[(at + r - u + all.length) % all.length])}
              draw={(ctx, w, h) => {
                const { per, size } = grid(w, h);
                const left = (w - per * size) / 2;
                all.forEach((m, k) => {
                  const [cx, cy] = [left + ((k % per) + 0.5) * size, (Math.floor(k / per) + 0.5) * size];
                  const colour = same(m, mill) ? INK.white : same(m, partner) ? INK.good : same(m, flipMill(mill)) ? INK.third : null;
                  if (colour) { ctx.fillStyle = alpha(colour, 0.16); ctx.strokeStyle = colour; ctx.lineWidth = 2; ctx.fillRect(cx - size / 2 + 2, cy - size / 2 + 2, size - 4, size - 4); ctx.strokeRect(cx - size / 2 + 2, cy - size / 2 + 2, size - 4, size - 4); }
                  drawMill(ctx, m, cx, cy, size * 0.8, false);
                });
              }}
            />
            <Key items={[[INK.white, 'chosen'], [INK.good, 'same outline, cut differently (perhaps mirrored)'], [INK.third, 'arms turned over']]} />
          </div>
        </Panels>
        <Readings>
          <Reading name="Windmills">{all.length}, {all.length % 2 ? 'an odd number' : 'an even number'}</Reading>
          <Reading name="Same outline, other cut" colour={INK.good}>{same(partner, mill) ? 'only itself' : `${partner[0]}, ${partner[1]}, ${partner[2]}`}</Reading>
          <Reading name="Arms turned over" colour={INK.third}>{y === z ? 'only itself' : `${x}, ${z}, ${y}`}</Reading>
          <Reading name="Two squares" colour={INK.prime}>{end[0]}<sup>2</sup> + {2 * end[1]}<sup>2</sup> = {p}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <LabeledSlider label="A prime that leaves 1 on division by 4" value={i} displayValue={p} min={0} max={PRIMES.length - 1} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPick(partner, mirrors(mill) ? -hand : hand)}>Cut the outline the other way</ActionButton>
          <ActionButton onClick={() => setPick(flipMill(mill), hand)}>Turn the arms over</ActionButton>
          <ActionButton primary onClick={() => setPick(place < 0 || place === walk.length - 1 ? walk[0] : walk[place + 1])}>{place === walk.length - 1 ? 'Back to the start' : 'Follow the trail'}</ActionButton>
        </div>
        <DemoCallout tone={y === z ? 'emerald' : undefined}>
          {y === z
            ? `The arms are squares, so the four of them make one large square of side ${2 * y}: ${p} = ${x}² + ${2 * y}².`
            : same(partner, mill)
              ? `This outline, a cross, can be cut in only one way. Every other windmill has a partner with the same outline, so the number of windmills is odd.`
              : `Turning arms over pairs the windmills off as well. An odd number cannot all be paired, so some windmill must be its own partner, and its arms are squares.${place >= 0 ? ` This is stop ${place + 1} of ${walk.length} on the trail that leads there.` : ' This one is not on the trail from the cross.'}`}
        </DemoCallout>
        <DemoNote>Roger Heath-Brown published the pairing in 1984 and Don Zagier turned it into a proof of a single sentence in 1990. The windmill pictures are due to Alexander Spivak. The page checks {plural(PRIMES.length, 'prime')}, up to {PRIMES[PRIMES.length - 1]}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
