'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { dodge, fractions, sharedDigits } from '@/lib/functional-analysis/theorems';
import { Callout, clamp, disc, INK, Key, label, LabeledSlider, Legend, line, SMALL, Stage } from '../shared/kit';

const MOST = 20;
const LIST = fractions(MOST);
const larger = (k: number) => (4 ** k > 1e6 ? 'seen more than a million times larger' : `seen ${(4 ** k).toLocaleString('en-US')} times larger`);
export function DodgeDemo() {
  /** Where inside the current interval each choice was made, from 0 to 1. */
  const [picks, setPicks] = useState<number[]>([0.3]);
  const [aim, setAim] = useState(0.6);
  const path = useMemo(() => {
    const out: [number, number][] = [[0, 1]];
    picks.forEach((t, i) => {
      const [a, b] = out[i];
      out.push(dodge(a, b, a + t * (b - a), LIST[i][0] / LIST[i][1]));
    });
    return out;
  }, [picks]);
  const k = picks.length;
  const [a, b] = path[k];
  const done = k >= MOST;
  const pick = (t: number) => setPicks((p) => (p.length < MOST ? [...p, clamp(t, 0, 1)] : p));
  const next = LIST[k];
  const target = a + aim * (b - a);
  const piece = done ? null : dodge(a, b, target, next[0] / next[1]);
  // Would the piece about the chosen place have held the fraction?
  const moved = !!piece && Math.abs((piece[0] + piece[1]) / 2 - clamp(target, a + (b - a) / 8, b - (b - a) / 8)) > 1e-9 * (b - a);
  const aimAt = (px: number, w: number) => { if (!done) setAim(clamp((px - 14) / (w - 28), 0, 1)); };
  return (
    <DemoFrame>
      <Stage<number>
        label="Nested intervals, each a quarter of the one above and clear of one more fraction. Press or drag in the purple bar to move the piece you would take."
        height={() => 330}
        pointer={{ start: (px, _y, w) => { aimAt(px, w); return 0; }, move: (px, _y, _s, w) => aimAt(px, w) }}
        draw={(ctx, w) => {
          const [l, r] = [14, w - 14];
          const rows = path.slice(done ? -5 : -4);
          const first = path.length - rows.length;
          rows.forEach(([p, q], i) => {
            const y = 34 + i * 60;
            const X = (v: number) => l + ((v - p) / (q - p)) * (r - l);
            const last = i === rows.length - 1;
            ctx.fillStyle = last ? INK.oneSoft : INK.crowdSoft;
            ctx.fillRect(l, y, r - l, 24);
            line(ctx, l, y, l, y + 24, last ? INK.one : INK.crowd, 2);
            line(ctx, r, y, r, y + 24, last ? INK.one : INK.crowd, 2);
            label(ctx, i + first === 0 ? 'all numbers from 0 to 1' : `after ${i + first} choice${i + first === 1 ? '' : 's'}, ${larger(i + first)}`, l, y - 10, INK.dim, 'left', SMALL);
            LIST.forEach(([m, n], j) => {
              const v = m / n;
              if (v < p || v > q) return;
              const now = j === i + first;
              line(ctx, X(v), y - (now ? 4 : 0), X(v), y + 24 + (now ? 4 : 0), now ? INK.gap : j < i + first ? INK.old : INK.dim, now ? 3 : 1);
              if (now) label(ctx, `${m}/${n}`, clamp(X(v), l + 12, r - 12), y - 10, INK.gap, 'center', SMALL);
            });
            const inner = rows[i + 1] ?? piece;
            if (inner) {
              const [x0, x1] = [X(inner[0]), X(inner[1])];
              ctx.fillStyle = last ? 'rgba(45, 212, 191, 0.45)' : INK.outSoft;
              ctx.fillRect(x0, y, x1 - x0, 24);
              line(ctx, x0, y + 24, l, y + 60, INK.out, 1, [3, 3]);
              line(ctx, x1, y + 24, r, y + 60, INK.out, 1, [3, 3]);
            }
            if (last && piece) {
              disc(ctx, clamp(X(target), l + 5, r - 5), y + 12, 5, INK.exact);
              // What comes next: the same piece, blown up, with the fractions it still holds.
              const [p1, q1] = piece;
              ctx.save();
              ctx.setLineDash([5, 4]);
              ctx.strokeStyle = INK.out;
              ctx.strokeRect(l, y + 60, r - l, 24);
              ctx.restore();
              label(ctx, `the piece you would take, ${larger(k + 1)}`, l, y + 50, INK.out, 'left', SMALL);
              LIST.forEach(([m, n], j) => {
                const v = m / n;
                if (v < p1 || v > q1 || j <= k) return;
                const x = l + ((v - p1) / (q1 - p1)) * (r - l);
                line(ctx, x, y + 60, x, y + 84, INK.dim, 1);
              });
            }
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.gap}>the fraction to be dodged now</Key>
          <Key colour={INK.out}>the piece you take, blown up below</Key>
          {done ? null : <Key colour={INK.exact} dot>where you want it</Key>}
        </Legend>
        <LabeledSlider label="Where in the purple bar" value={aim} min={0} max={1} step={0.01} onValueChange={setAim} displayValue={`${Math.round(100 * aim)}%`} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => pick(aim)} disabled={done}>Take this piece</ActionButton>
          <ActionButton onClick={() => setPicks((p) => p.slice(0, -1))} disabled={!k}>Undo</ActionButton>
          <ActionButton onClick={() => setPicks(Array.from({ length: MOST }, (_, i) => (0.37 + 0.618 * i) % 1))}>Play all {MOST}</ActionButton>
          <ActionButton onClick={() => setPicks([])}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${sharedDigits(a, b)}…`} label="every number still in play starts like this" />
          <DemoStat value={done ? 'none' : `${next[0]}/${next[1]}`} label="next fraction on the list" />
        </div>
        <Callout tone={done ? 'teal' : undefined}>
          {done
            ? <>You have dodged the first {MOST} fractions. Go on for ever and the intervals close down on one number that is none of the fractions: an irrational number, steered by you digit by digit.</>
            : <>{moved ? <>A piece just there would hold {next[0]}/{next[1]}, so it has been moved to one side.</> : <>Drag the white dot, then take the piece. If it would hold {next[0]}/{next[1]}, it is moved to one side.</>} There is always room, because one point can’t fill an interval. The list of all fractions is endless, but each has its turn, and none can stop you.</>}
        </Callout>
        <DemoNote>Baire’s theorem says the same of any complete space: if each thing to be avoided can be avoided within every ball, then all things on an endless list can be avoided at once. The great theorems apply it to spaces whose points are functions. Computer numbers carry about 16 digits, which is why the game stops at {MOST}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
