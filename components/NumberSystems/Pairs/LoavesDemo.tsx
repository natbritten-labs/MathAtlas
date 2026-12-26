'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { textQ, q } from '@/lib/real-analysis/rational';
import { greedyUnits, shortestUnits } from '@/lib/number-systems/pairs';
import { BOLD, Callout, fade, INK, Key, label, LabeledSlider, Legend, Row, Rows, SMALL, stamp, Stage } from '../shared/kit';

const TINTS = [INK.one, INK.two, INK.out, INK.good, INK.third, INK.bad];
const EXAMPLES: [number, number][] = [[2, 5], [3, 7], [2, 13], [4, 17], [5, 121]];
const brief = (v: bigint | number) => { const s = String(v); return s.length > 12 ? `a number with ${s.length} digits` : s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
export function LoavesDemo() {
  const [n, setN] = useState(3);
  const [d, setD] = useState(7);
  const top = Math.min(n, d - 1);
  const greedy = useMemo(() => greedyUnits(BigInt(top), BigInt(d)), [top, d]);
  const short = useMemo(() => shortestUnits(top, d), [top, d]);
  const rows: { name: string; parts: number[] | null }[] = [{ name: 'taking the largest piece that fits', parts: greedy.parts.map(Number) }, { name: 'with the fewest pieces', parts: short }];
  const same = short !== null && short.length === greedy.parts.length && short.every((v, i) => BigInt(v) === greedy.parts[i]);
  const share = textQ(q(top, d));
  return (
    <DemoFrame>
      <Stage
        height={() => 330}
        label={`One person's share of ${top} loaves among ${d} people, as different unit fractions.`}
        draw={(ctx, w) => {
          const [x0, wide] = [14, w - 28];
          const bar = (y: number, parts: number[], scale: number) => {
            let x = x0;
            parts.forEach((p, i) => {
              const len = (wide * scale) / p;
              ctx.fillStyle = fade(TINTS[i % TINTS.length], 0.85);
              ctx.fillRect(x, y, Math.max(1, len - (len > 4 ? 1.5 : 0)), 46);
              if (len > 30) { stamp(ctx, '1', x + len / 2, y + 14, '#0a0a1a', BOLD); ctx.fillStyle = '#0a0a1a'; ctx.fillRect(x + len / 2 - 10, y + 22, 20, 1.5); stamp(ctx, String(p), x + len / 2, y + 33, '#0a0a1a', String(p).length > 3 ? SMALL : BOLD); }
              x += len;
            });
          };
          // The loaves themselves, whole.
          const lw = Math.min(56, (wide - 4 * (top - 1)) / top);
          label(ctx, `${top} ${top === 1 ? 'loaf' : 'loaves'} for ${d} people`, x0, 13, INK.text, 'left', BOLD);
          for (let i = 0; i < top; i++) { ctx.beginPath(); ctx.ellipse(x0 + lw / 2 + i * (lw + 4), 42, lw / 2, 13, 0, 0, 2 * Math.PI); ctx.fillStyle = '#d6a15c'; ctx.fill(); ctx.strokeStyle = '#8a5a24'; ctx.lineWidth = 1.5; ctx.stroke(); }
          const scale = Math.min(1 / (top / d), 1 / (1.02 * (top / d)));
          rows.forEach((r, i) => {
            const y = 98 + i * 92;
            label(ctx, `one share, ${r.name}`, x0, y - 13, INK.dim, 'left', SMALL);
            if (r.parts) bar(y, r.parts, scale); else label(ctx, 'none found within the limits of the search', x0, y + 22, INK.dim, 'left', SMALL);
          });
          const y = 278;
          label(ctx, `one share is ${share.replace('/', ' ⁄ ')} of a loaf, this long`, x0, y, INK.exact, 'left', SMALL);
          ctx.fillStyle = INK.exact;
          ctx.fillRect(x0, y + 14, (wide * scale * top) / d, 4);
        }}
      />
      <Legend>
        {TINTS.slice(0, Math.max(2, Math.min(6, greedy.parts.length))).map((c, i) => <Key key={c} colour={c}>piece {i + 1}</Key>)}
      </Legend>
      <DemoControls>
        <LabeledSlider label="Loaves" value={top} min={1} max={12} onValueChange={(v) => { setN(v); if (v >= d) setD(v + 1); }} />
        <LabeledSlider label="People" value={d} min={2} max={121} onValueChange={(v) => { setD(v); if (n >= v) setN(v - 1); }} />
        <div className="flex flex-wrap gap-2">{EXAMPLES.map(([a, b]) => <ActionButton key={`${a}/${b}`} onClick={() => { setN(a); setD(b); }}>{a} among {b}</ActionButton>)}</div>
        <Rows>
          <Row name="largest first">{share} = {greedy.parts.map((p) => (p === BigInt(1) ? '1' : `1/${brief(p)}`)).join(' + ')}{greedy.done ? '' : ' + …'}</Row>
          <Row name="fewest pieces">{short ? <>{share} = {short.map((p) => `1/${brief(p)}`).join(' + ')}</> : 'None with up to 4 pieces and bottoms up to 2000. The search stops there, so this does not show that there is none.'}</Row>
        </Rows>
        <Callout>
          {greedy.parts.length === 1 ? `Each person gets one piece, 1/${greedy.parts[0]} of a loaf. Take a number of loaves that does not go into the number of people so neatly.`
            : same ? 'Here both ways agree. Everybody gets the same set of pieces, and nobody can feel cheated by their looks.'
              : `The two ways differ. Taking the largest piece that fits always comes to an end, because the top gets smaller every time, but the pieces can become absurdly small.${greedy.parts.some((p) => p > BigInt(1000000)) ? ' The last ones here are far smaller than a crumb.' : ''}`}
        </Callout>
        <DemoNote>All pieces of one share have different sizes, as Egyptian scribes wrote fractions: apart from 2/3 they had signs only for one half, one third, one quarter and so on. “Fewest” means at most 4 pieces with bottoms up to 2000 and, among those, the smallest largest bottom.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
