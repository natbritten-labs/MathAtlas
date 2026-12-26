'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { BRANCHES, CHAIN, systemOf, SYSTEMS, verdict, WISHES, type SystemId, type WishId } from '@/lib/number-systems/tower';
import { BIG, BOLD, Callout, fade, INK, Key, label, Legend, line, roundRect, SMALL, Stage } from '../shared/kit';

const STORY: Record<WishId, string> = {
  debt: 'Counting numbers cannot do it, and negative numbers were made for it. Everything built on them can do it too. The clocks manage without any negative number at all.',
  share: 'Whole numbers jump over the answer. The fractions have it, and so has everything above them. On the clock with 6 hours another number does the job.',
  root2: 'The fractions come as close as you like and never arrive. The real numbers fill that hole. The 5-adic numbers fill other holes, and not this one.',
  rootminus: 'On the line, no square is negative. The complex numbers have a square root of minus one, but so do the clock with 5 hours and the 5-adic numbers, which have nothing to do with a plane.',
  divide: 'Fractions bring division, and it lasts up to the octonions. With sixteen parts it is gone: there two numbers can multiply to nothing although neither is nothing.',
  order: 'The first price is paid here: from the complex numbers on, nothing can be called positive in a way that sums and products respect.',
  commute: 'The second price: from the quaternions on, ab and ba may differ.',
  associate: 'The third price: from the octonions on, the brackets matter.',
  endless: 'Every system that holds the counting numbers passes. On a clock the count comes round.',
  tiny: 'Not even the real numbers have anything infinitely small. The surreal numbers have.',
};
/** The system to question first when the story moves on to a wish. */
const FIRST: Record<WishId, SystemId> = { debt: 'N', share: 'Z', root2: 'Q', rootminus: 'R', divide: 'S', order: 'C', commute: 'H', associate: 'O', endless: 'F5', tiny: 'No' };
interface Spot { id: SystemId; x: number; y: number; w: number; h: number }
function places(w: number): { spots: Spot[]; h: number } {
  const row = 46;
  const top = 34;
  const bw = Math.min(156, (w - 34) * 0.48);
  const cx = w < 520 ? 6 + bw / 2 : w * 0.3;
  const spots: Spot[] = CHAIN.map((s, i) => ({ id: s.id, x: cx - bw / 2, y: top + (CHAIN.length - 1 - i) * row, w: bw, h: 34 }));
  const sideW = Math.min(176, w - (cx + bw / 2) - 28);
  const sx = w - sideW - (w < 520 ? 6 : w * 0.12);
  // Side branches from the bottom up, spread over the height.
  BRANCHES.forEach((s, i) => spots.push({ id: s.id, x: sx, y: top + (CHAIN.length - 1) * row - 14 - i * 55, w: sideW, h: 34 }));
  return { spots, h: top + CHAIN.length * row + 4 };
}
export function NumberTowerDemo() {
  const [wish, setWish] = useState<WishId>('debt');
  const [chosen, setChosen] = useState<SystemId>('N');
  const [seed, setSeed] = useState(1);
  const all = useMemo(() => Object.fromEntries(SYSTEMS.map((s) => [s.id, verdict(s.id, wish, seed)])), [wish, seed]);
  const now = systemOf(chosen);
  const said = all[chosen];
  const granted = SYSTEMS.filter((s) => all[s.id].ok).length;
  return (
    <DemoFrame>
      <Stage
        height={(w) => places(w).h}
        label={`A tower of number systems. For the wish ${WISHES.find((v) => v.id === wish)!.text}, granted by: ${SYSTEMS.filter((s) => all[s.id].ok).map((s) => s.name).join(', ') || 'none'}.`}
        draw={(ctx, w) => {
          const { spots } = places(w);
          const at = (id: SystemId) => spots.find((s) => s.id === id)!;
          CHAIN.forEach((s, i) => {
            if (!i) return;
            const [a, b] = [at(CHAIN[i - 1].id), at(s.id)];
            line(ctx, a.x + a.w / 2, a.y, b.x + b.w / 2, b.y + b.h, INK.faint, 3);
          });
          for (const s of BRANCHES) {
            const [a, b] = [at(s.above!), at(s.id)];
            const x0 = a.x + a.w;
            ctx.save();
            ctx.strokeStyle = INK.faint;
            ctx.lineWidth = 1.6;
            // A clock is what is left of the whole numbers when multiples of n are called 0: an image, not a larger system.
            if (s.id === 'Z6' || s.id === 'F5') ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(x0, a.y + a.h / 2);
            ctx.bezierCurveTo((x0 + b.x) / 2, a.y + a.h / 2, (x0 + b.x) / 2, b.y + b.h / 2, b.x, b.y + b.h / 2);
            ctx.stroke();
            ctx.restore();
          }
          for (const s of spots) {
            const info = systemOf(s.id);
            const ok = all[s.id].ok;
            const c = ok ? INK.good : INK.bad;
            roundRect(ctx, s.x, s.y, s.w, s.h, 9);
            ctx.fillStyle = INK.background;
            ctx.fill();
            ctx.fillStyle = fade(c, ok ? 0.3 : 0.1);
            ctx.fill();
            ctx.strokeStyle = s.id === chosen ? INK.exact : fade(c, ok ? 0.95 : 0.45);
            ctx.lineWidth = s.id === chosen ? 2.6 : 1.4;
            ctx.stroke();
            const wideName = info.symbol.length > 2;
            label(ctx, info.symbol, s.x + 10, s.y + s.h / 2 + 1, ok ? INK.exact : INK.dim, 'left', wideName ? BOLD : BIG);
            label(ctx, ok ? '✓' : '✗', s.x + s.w - 10, s.y + s.h / 2 + 1, c, 'right', BOLD);
            const short = info.name.replace(/The clock with (\d) hours/, '$1-hour clock').replace(' numbers', '');
            ctx.font = wideName ? BOLD : BIG;
            const sign = ctx.measureText(info.symbol).width;
            ctx.font = SMALL;
            if (ctx.measureText(short).width < s.w - sign - 42) label(ctx, short, s.x + s.w - 26, s.y + s.h / 2 + 1, INK.text, 'right', SMALL);
          }
          label(ctx, 'the main line', at('S').x + at('S').w / 2, 16, INK.dim, 'center', SMALL);
          label(ctx, 'side branches', at('No').x + at('No').w / 2, 16, INK.dim, 'center', SMALL);
        }}
        overlay={(w) =>
          places(w).spots.map((s) => (
            <button key={s.id} type="button" aria-label={`${systemOf(s.id).name}: ${all[s.id].ok ? 'granted' : 'refused'}`} aria-pressed={s.id === chosen} onClick={() => setChosen(s.id)}
              className="absolute rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-white" style={{ left: s.x, top: s.y - 4, width: s.w, height: s.h + 8 }} />
          ))
        }
      />
      <Legend>
        <Key colour={INK.good}>grants the wish</Key>
        <Key colour={INK.bad}>refuses it</Key>
        <Key colour={INK.exact}>the one you are asking</Key>
      </Legend>
      <DemoControls>
        <p className="text-sm font-medium">What do you want from your numbers?</p>
        <OptionGroup aria-label="A wish" value={wish} onValueChange={setWish} options={WISHES.map((v) => ({ value: v.id, label: v.text }))} />
        <Callout tone={said.ok ? 'emerald' : 'rose'}>
          <strong>{now.name}.</strong> {now.blurb} {said.ok ? 'Yes. ' : 'No. '}{said.say}
        </Callout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { const next = WISHES[(WISHES.findIndex((v) => v.id === wish) + 1) % WISHES.length].id; setWish(next); setChosen(FIRST[next]); }}>Next wish</ActionButton>
          <ActionButton onClick={() => setSeed((v) => (v % 999) + 1)}>Another example</ActionButton>
        </div>
        <Callout>{STORY[wish]} In all, {granted} of the {SYSTEMS.length} systems here grant it.</Callout>
        <DemoNote>
          Tap a system to question it. A line up the tower means that a copy of the lower system sits inside the upper one. The dashed lines are different: a clock is what remains of the whole numbers when every multiple of 5, or of 6, is called 0. Solutions and counterexamples are worked out as you ask. Where a law is said to hold always, that is a theorem, and the example only illustrates it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
