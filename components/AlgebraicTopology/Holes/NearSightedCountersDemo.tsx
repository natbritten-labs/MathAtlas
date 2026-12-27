'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { eulerByReports, flooding, report, type Picture } from '@/lib/algebraic-topology/counting';
import { Callout, INK, Key, label, Legend, plural, signed, Stage } from '../shared/kit';

const [W, H] = [24, 14];
const from = (f: (x: number, y: number) => boolean): Picture => ({ w: W, h: H, cells: Uint8Array.from({ length: W * H }, (_, i) => (f(i % W, Math.floor(i / W)) ? 1 : 0)) });
const PICTURES: Record<string, () => Picture> = {
  rings: () => from((x, y) => (Math.abs(Math.hypot(x - 6, y - 6.5) - 3.8) < 0.95) || (x > 12 && x < 22 && y > 2 && y < 11 && !((x === 15 || x === 16 || x === 19) && (y === 5 || y === 8)))),
  snake: () => from((x, y) => (y % 4 === 1 && x > 0 && x < W - 1 && y < H - 1) || (y % 8 === 2 || y % 8 === 3 || y % 8 === 4 ? x === W - 2 && y < 6 : false) || (y > 5 && y < 9 && x === 1)),
  dust: () => from((x, y) => ((x * 7 + y * 13 + x * y) % 11) < 4),
};
/** Counters at the corners of the squares each see four squares. Their reports add up to pieces minus holes. */
export function NearSightedCountersDemo() {
  const [name, setName] = useState('rings');
  const [picture, setPicture] = useState<Picture>(PICTURES.rings);
  const [touch, setTouch] = useState<'yes' | 'no'>('yes');
  const [cursor, setCursor] = useState<[number, number]>([12, 7]);
  const now = useRef(picture);
  now.current = picture;
  const touching = touch === 'yes';
  const { pieces, holes } = useMemo(() => flooding(picture, touching), [picture, touching]);
  const total = eulerByReports(picture, touching);
  const tally = useMemo(() => {
    let [plus, minus] = [0, 0];
    for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
      const r = report(picture, x, y, touching);
      if (r > 0) plus += r;
      else minus -= r;
    }
    return { plus, minus };
  }, [picture, touching]);
  const set = (x: number, y: number, v: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H || now.current.cells[y * W + x] === v) return;
    const cells = now.current.cells.slice();
    cells[y * W + x] = v;
    now.current = { ...now.current, cells };
    setPicture(now.current);
    setName('');
  };
  const cell = (x: number, y: number, w: number): [number, number] => [Math.floor((x - 8) / ((w - 16) / W)), Math.floor((y - 8) / ((w - 16) / W))];
  return (
    <DemoFrame>
      <Stage<{ v: number }>
        label={`A picture of squares with ${plural(pieces, 'piece')} and ${plural(holes, 'hole')}. Arrow keys move, space paints.`}
        height={(w) => ((w - 16) / W) * H + 16}
        draw={(ctx, w) => {
          const k = (w - 16) / W;
          picture.cells.forEach((v, i) => {
            ctx.fillStyle = v ? '#be3a55' : '#131a30';
            ctx.fillRect(8 + (i % W) * k + 0.5, 8 + Math.floor(i / W) * k + 0.5, k - 1, k - 1);
          });
          ctx.strokeStyle = INK.law;
          ctx.strokeRect(8 + cursor[0] * k, 8 + cursor[1] * k, k, k);
          for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
            const r = report(picture, x, y, touching);
            if (!r) continue;
            ctx.fillStyle = r > 0 ? INK.loop : INK.hollow;
            ctx.beginPath();
            ctx.arc(8 + x * k, 8 + y * k, Math.min(8, k * (Math.abs(r) > 1 ? 0.34 : 0.24)), 0, 2 * Math.PI);
            ctx.fill();
            if (k > 22) label(ctx, r > 0 ? '+' : '−', 8 + x * k, 8 + y * k + 0.5, '#0a0a1a', 'center');
          }
        }}
        pointer={{
          start: (x, y, w) => {
            const [a, b] = cell(x, y, w);
            if (a < 0 || b < 0 || a >= W || b >= H) return null;
            const v = picture.cells[b * W + a] ? 0 : 1;
            setCursor([a, b]);
            set(a, b, v);
            return { v };
          },
          move: (x, y, s, w) => set(...cell(x, y, w), s.v),
        }}
        onKeyDown={(e) => {
          const d = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] }[e.key];
          if (d) setCursor([Math.max(0, Math.min(W - 1, cursor[0] + d[0])), Math.max(0, Math.min(H - 1, cursor[1] + d[1]))]);
          else if (e.key === ' ' || e.key === 'Enter') set(...cursor, picture.cells[cursor[1] * W + cursor[0]] ? 0 : 1);
          else return;
          e.preventDefault();
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Picture" value={name} onValueChange={(v) => { setName(v); setPicture(PICTURES[v]()); }} options={[{ value: 'rings', label: 'Ring and window' }, { value: 'snake', label: 'Snake' }, { value: 'dust', label: 'Dust' }]} />
          <ActionButton onClick={() => { setName(''); setPicture(from(() => false)); }}>Clear</ActionButton>
        </div>
        <OptionGroup aria-label="Squares that meet only at a corner" value={touch} onValueChange={setTouch} options={[{ value: 'yes', label: 'Touching corners join' }, { value: 'no', label: 'Touching corners do not join' }]} />
        <Legend>
          <Key colour={INK.loop} dot>an outward corner: + ¼</Key>
          <Key colour={INK.hollow} dot>an inward corner: − ¼</Key>
          <Key colour={INK.mute}>large dots, where two squares only touch, count double</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${signed(tally.plus - tally.minus)} ÷ 4 = ${signed(total)}`} label={`from the counters, who see four squares each: ${tally.plus} plus and ${tally.minus} minus quarters`} tone="amber" />
          <DemoStat value={`${pieces} − ${holes} = ${signed(pieces - holes)}`} label="pieces − holes, found by walking through the whole picture" />
        </div>
        <Callout>{total === pieces - holes ? `The two numbers agree, and they always do. Nobody among the counters knows how many pieces there are, or how many holes. Together they know the difference.` : 'The two numbers should agree here.'}</Callout>
        <DemoNote>Drag to paint or to rub out. The counters cannot tell {pieces} and {holes} from {pieces + 1} and {holes + 1}. To know the two numbers separately somebody has to look at the picture as a whole, and that is the work of homology.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
