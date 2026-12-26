'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { dodge, fractions, sharedDigits } from '@/lib/functional-analysis/theorems';
import { Callout, clamp, INK, Key, label, LabeledSlider, Legend, line, SMALL, Stage } from '../shared/kit';

const MOST = 20;
const LIST = fractions(MOST);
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
  return (
    <DemoFrame>
      <Stage<number>
        label="Nested intervals, each a quarter of the one above and clear of one more fraction. Click in the lowest bar to choose."
        height={() => 330}
        pointer={{ start: (px, _y, w) => { const t = (px - 14) / (w - 28); if (!done && t >= 0 && t <= 1) pick(t); return 0; }, move: () => {} }}
        draw={(ctx, w) => {
          const [l, r] = [14, w - 14];
          const rows = path.slice(-5);
          const first = path.length - rows.length;
          rows.forEach(([p, q], i) => {
            const y = 34 + i * 60;
            const X = (v: number) => l + ((v - p) / (q - p)) * (r - l);
            const last = i === rows.length - 1;
            ctx.fillStyle = last ? INK.oneSoft : INK.crowdSoft;
            ctx.fillRect(l, y, r - l, 24);
            line(ctx, l, y, l, y + 24, last ? INK.one : INK.crowd, 2);
            line(ctx, r, y, r, y + 24, last ? INK.one : INK.crowd, 2);
            label(ctx, i + first === 0 ? 'all numbers from 0 to 1' : `after ${i + first} choice${i + first === 1 ? '' : 's'}, seen ${4 ** (i + first) > 1e6 ? 'far' : (4 ** (i + first)).toLocaleString('en-US')} times larger`, l, y - 10, INK.dim, 'left', SMALL);
            LIST.forEach(([m, n], j) => {
              const v = m / n;
              if (v < p || v > q) return;
              const now = j === i + first;
              line(ctx, X(v), y - (now ? 4 : 0), X(v), y + 24 + (now ? 4 : 0), now ? INK.gap : j < i + first ? INK.old : INK.dim, now ? 3 : 1);
              if (now) label(ctx, `${m}/${n}`, clamp(X(v), l + 12, r - 12), y - 10, INK.gap, 'center', SMALL);
            });
            const inner = rows[i + 1];
            if (inner) {
              const [x0, x1] = [X(inner[0]), X(inner[1])];
              ctx.fillStyle = INK.outSoft;
              ctx.fillRect(x0, y, x1 - x0, 24);
              line(ctx, x0, y + 24, l, y + 60, INK.out, 1, [3, 3]);
              line(ctx, x1, y + 24, r, y + 60, INK.out, 1, [3, 3]);
            }
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.gap}>the fraction to be dodged now</Key>
          <Key colour={INK.out}>the piece you chose, blown up below</Key>
        </Legend>
        <LabeledSlider label="Where in the lowest bar" value={aim} min={0} max={1} step={0.01} onValueChange={setAim} displayValue={`${Math.round(100 * aim)}%`} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => pick(aim)} disabled={done}>Choose a piece there</ActionButton>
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
            : <>Choose a piece. If it would hold {next[0]}/{next[1]}, it is moved a little to one side. There is always room, because one point can’t fill an interval. The list of all fractions is endless, but each has its turn, and none can stop you.</>}
        </Callout>
        <DemoNote>Baire’s theorem says the same of any complete space: if each thing to be avoided can be avoided within every ball, then all things on an endless list can be avoided at once. The great theorems apply it to spaces whose points are functions. Computer numbers carry about 16 digits, which is why the game stops at {MOST}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
