'use client';

import React, { useMemo, useRef, useState } from 'react';
import { describe, group, groupsOfOrder } from '@/lib/group-theory/catalogue';
import { centre, classes, commutingShare, times, type FiniteGroup } from '@/lib/group-theory/finite';
import { gcd } from '@/lib/group-theory/perm';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, alpha, count, label, line } from '../shared/kit';
import { Space } from '../shared/Space';
import { TableView } from '../shared/TableView';
import { useGroupList } from '../shared/useHelper';

const LAST = 63;
const all: { G: FiniteGroup; share: number }[] = [];
let made = 0;
const fraction = (a: number, b: number) => (a === b ? '1' : `${a / gcd(a, b)}/${b / gcd(a, b)}`);

/** Which pairs of elements commute, in one group and across every group of small order. */
export function AbelianComparison() {
  const [G, setG] = useState(() => group('D_4'));
  const [pick, setPick] = useState<string>('D_4');
  const [sizeUpTo, setSizeUpTo] = useState(LAST);
  const ready = useRef(0);
  const list = useGroupList();
  const asked = useRef(0);
  const dots = useRef<{ x: number; y: number; G: FiniteGroup }[]>([]);
  const share = commutingShare(G);
  const k = classes(G).length;
  // The centre first, then the classes from small to large.
  const order = useMemo(() => [...classes(G)].sort((a, b) => a.length - b.length).flat(), [G]);
  const middle = useMemo(() => centre(G).length, [G]);
  const name = useMemo(() => describe(G), [G]);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        <TableView
          n={G.n}
          order={order}
          names={G.n <= 12 ? G.names : undefined}
          height={360}
          label={`A table of pairs in a group with ${G.n} elements, lit where the two commute: ${(100 * share).toFixed(1)} percent of them.`}
          cell={(a, b) => {
            const same = times(G, a, b) === times(G, b, a);
            return { colour: same ? (a === b ? '#99f6e4' : INK.chosen) : INK.bad, faint: !same };
          }}
        />
        <Space
          still
          height={360}
          label="Every group up to the chosen order, placed by its order and by the share of its pairs that commute. Tap a dot to look at that group."
          frame={() => {
            // A few orders at a time, so that nothing stalls.
            const since = performance.now();
            while (made < sizeUpTo && asked.current <= made && performance.now() - since < 6) {
              const next = (asked.current = made + 1);
              list(next, () => {
                if (made >= next) return;
                made = next;
                for (const H of groupsOfOrder(next)) all.push({ G: H, share: commutingShare(H) });
              });
            }
            if (ready.current === made) return false;
            ready.current = made;
            return true;
          }}
          draw={(ctx, { width: w, height: h }) => {
            const [x0, x1, y0, y1] = [42, w - 14, 34, h - 30];
            const X = (n: number) => x0 + ((x1 - x0) * (n - 1)) / (LAST - 1);
            const Y = (s: number) => y1 - (y1 - y0) * s;
            label(ctx, 'share of pairs that commute', 10, 16, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif');
            ctx.fillStyle = alpha(INK.b, 0.12);
            ctx.fillRect(x0, Y(1) + 6, x1 - x0, Y(5 / 8) - Y(1) - 6);
            for (const [s, t] of [[0, '0'], [0.25, '1/4'], [0.5, '1/2'], [5 / 8, '5/8'], [1, '1']] as const) {
              line(ctx, x0, Y(s), x1, Y(s), s === 5 / 8 ? INK.b : INK.grid, s === 5 / 8 ? 1.6 : 1);
              label(ctx, t, x0 - 7, Y(s), s === 5 / 8 ? INK.b : INK.dim, 'right', '12px ui-sans-serif, system-ui, sans-serif');
            }
            label(ctx, 'nothing in between', (x0 + x1) / 2, (Y(1) + Y(5 / 8)) / 2, INK.b, 'center', '12px ui-sans-serif, system-ui, sans-serif');
            for (const n of [1, 16, 32, 48, 63]) label(ctx, String(n), X(n), h - 17, INK.dim, 'center', '12px ui-sans-serif, system-ui, sans-serif');
            dots.current = [];
            for (const d of all) {
              if (d.G.n > sizeUpTo) continue;
              const [x, y] = [X(d.G.n), Y(d.share)];
              dots.current.push({ x, y, G: d.G });
              ctx.fillStyle = alpha(INK.chosen, 0.5);
              ctx.beginPath();
              ctx.arc(x, y, 3.4, 0, 2 * Math.PI);
              ctx.fill();
            }
            ctx.strokeStyle = INK.home;
            ctx.lineWidth = 2;
            if (G.n <= LAST) {
              ctx.beginPath();
              ctx.arc(X(G.n), Y(share), 7, 0, 2 * Math.PI);
              ctx.stroke();
            }
          }}
          onTap={(x, y) => {
            let best: FiniteGroup | null = null;
            let d = 16;
            for (const p of dots.current) {
              const q = Math.hypot(p.x - x, p.y - y);
              if (q < d) [best, d] = [p.G, q];
            }
            if (!best) return;
            // Tapping again goes on to the next group with the same place.
            const same = dots.current.filter((p) => p.G.n === best.n && Math.abs(commutingShare(p.G) - commutingShare(best)) < 1e-9).map((p) => p.G);
            setG(same[(same.indexOf(G) + 1) % same.length]);
            setPick('');
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Group" options={['Z_12', 'D_4', 'Q_8', 'S_3', 'A_4', 'S_4', 'A_5'].map((g) => ({ value: g, label: <MathText>{g}</MathText> }))} value={pick} onValueChange={(v) => {
          setPick(v);
          setG(group(v));
        }} />
        <LabeledSlider label="Show groups up to order" value={sizeUpTo} min={8} max={LAST} onValueChange={setSizeUpTo} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={<MathText>{name}</MathText>} label={`${count(G.n)} elements`} />
          <DemoStat value={fraction(k, G.n)} label="of pairs commute" />
          <DemoStat value={middle} label={middle === 1 ? 'commutes with all: only e' : 'elements commute with all'} />
        </div>
        <DemoCallout>
          {share === 1 ? (
            <>Everything commutes with everything, so the group is <strong>abelian</strong>. A group that is not abelian lies on the yellow line or below it.</>
          ) : (
            <>
              Pick two elements at random and they commute {(100 * share).toFixed(1)}% of the time. {share === 5 / 8 ? <>That is 5/8, the most a group can manage without being abelian.</> : <>A group that is not abelian can never pass 5/8.</>}
              {pick === '' && ' Tap the same place again for another group with the same numbers.'}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
