'use client';

import React, { useMemo, useRef, useState } from 'react';
import { describe } from '@/lib/group-theory/catalogue';
import { asGroup, fromPerms } from '@/lib/group-theory/finite';
import { cycleText } from '@/lib/group-theory/perm';
import { actionOnLines, actionOn, apply, between, describeTurn, solid, turnGroup, type Mat3, type Vec } from '@/lib/group-theory/solids';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, SERIES, alpha, blend, ease, label, several, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { drawBall, drawGround, drawSolid, drawWire, project } from '../shared/perspective';

type Sight = 'diagonals' | 'axes' | 'tetrahedra' | 'faces';
const s = 1 / Math.sqrt(3);
const DIAGONALS: Vec[] = [[s, s, s], [-s, s, s], [-s, -s, s], [s, -s, s]];
const AXES: Vec[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const FACES: Vec[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
const CUBE = solid('cube');
const ONE: number[] = CUBE.corners.flatMap((c, i) => (c[0] * c[1] * c[2] > 0 ? [i] : []));
const OTHER = CUBE.corners.map((_, i) => i).filter((i) => !ONE.includes(i));
const { turns: TURNS, group: G } = turnGroup('cube');

/** What each turn of the cube does to the things being watched, as a permutation of them. */
export const shadow = (sight: Sight): number[][] =>
  sight === 'diagonals' ? actionOnLines(TURNS, DIAGONALS)
  : sight === 'axes' ? actionOnLines(TURNS, AXES)
  : sight === 'faces' ? actionOn(TURNS, FACES)
  : TURNS.map((m) => {
    const p = apply(m, CUBE.corners[ONE[0]]);
    return p[0] * p[1] * p[2] > 0 ? [0, 1] : [1, 0];
  });
const SIGHTS: { value: Sight; label: string; what: string }[] = [
  { value: 'axes', label: 'Three axes', what: 'axes' }, { value: 'diagonals', label: 'Four diagonals', what: 'diagonals' },
  { value: 'tetrahedra', label: 'Two tetrahedra', what: 'tetrahedra' }, { value: 'faces', label: 'Six faces', what: 'faces' },
];

/** Watch only part of what a turning cube does. Turns that cannot be told from doing nothing are the kernel. */
export function KernelVisualizer() {
  const [sight, setSight] = useState<Sight>('axes');
  const acts = useMemo(() => shadow(sight), [sight]);
  const k = acts[0].length;
  const [at, setAt] = useState(3);
  const pose = useRef<Mat3>(TURNS[3]);
  const glide = useRef<{ from: Mat3; t: number } | null>(null);
  const still = useStill();
  const rows = useMemo(() => {
    const m = new Map<string, number[]>();
    acts.forEach((p, i) => m.set(p.join(), [...(m.get(p.join()) ?? []), i]));
    return [...m].map(([key, members]) => ({ p: key.split(',').map(Number), members }));
  }, [acts]);
  const kernel = rows[0].members;
  const names = useMemo(() => {
    const im = fromPerms(rows.map((r) => r.p))!;
    return { image: describe(im), kernel: describe(asGroup(G, kernel).group) };
  }, [rows, kernel]);
  const what = SIGHTS.find((x) => x.value === sight)!.what;
  const go = (i: number) => {
    glide.current = still ? null : { from: pose.current, t: 0 };
    if (still) pose.current = TURNS[i];
    setAt(i);
  };
  const colour = (i: number) => SERIES[i % SERIES.length];
  const seats = useRef<{ x: number; y: number; i: number }[]>([]);
  const p = acts[at];
  const move = describeTurn(CUBE, TURNS[at]);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        <Space
          height={390}
          scale={0.36}
          label={`A cube with its ${k} ${what} coloured, after turn ${at + 1} of 24. As a permutation of the ${what} this is ${cycleText(p)}.`}
          frame={(dt) => {
            const g = glide.current;
            if (!g) return false;
            g.t = Math.min(1, g.t + dt / 0.8);
            pose.current = g.t >= 1 ? TURNS[at] : between(g.from, TURNS[at], ease(g.t));
            if (g.t >= 1) glide.current = null;
            return true;
          }}
          draw={(ctx, view) => {
            drawGround(ctx, view, kernel.includes(at) ? INK.chosen : INK.idle, 0.14);
            const turned = { ...view, turn: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((q) => {
              const [r, c] = [Math.floor(q / 3), q % 3];
              return view.turn[3 * r] * pose.current[c] + view.turn[3 * r + 1] * pose.current[3 + c] + view.turn[3 * r + 2] * pose.current[6 + c];
            }) };
            const mark = CUBE.corners[0];
            drawSolid(ctx, turned, CUBE, (f) => {
              const m = CUBE.faces[f].reduce<number[]>((q, i) => q.map((v, d) => v + CUBE.corners[i][d]), [0, 0, 0]);
              const which = FACES.findIndex((n) => n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 2);
              return { colour: sight === 'faces' ? colour(which) : '#64748b', opacity: sight === 'faces' ? 0.92 : 0.22 };
            }, { edge: 'rgba(226, 232, 240, 0.6)' });
            const rod = (d: Vec, c: string, reach: number) => {
              const [a, b] = [project(turned, [d[0] * reach, d[1] * reach, d[2] * reach]), project(turned, [-d[0] * reach, -d[1] * reach, -d[2] * reach])];
              ctx.strokeStyle = c;
              ctx.lineWidth = 6;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
              ctx.lineCap = 'butt';
              drawBall(ctx, a.x, a.y, 7 * a.s, c);
              drawBall(ctx, b.x, b.y, 7 * b.s, c);
            };
            if (sight === 'diagonals') DIAGONALS.forEach((d, i) => rod(d, colour(i), 1));
            if (sight === 'axes') AXES.forEach((d, i) => rod(d, colour(i), 1.05));
            if (sight === 'tetrahedra') [ONE, OTHER].forEach((t, i) => {
              const edges: [number, number][] = t.flatMap((a, x) => t.slice(x + 1).map((b): [number, number] => [a, b]));
              drawWire(ctx, turned, { corners: CUBE.corners, edges }, colour(i), { width: 5 });
            });
            // One marked corner, to show that the cube has moved even when the picture inside has not.
            const c = project(turned, mark);
            drawBall(ctx, c.x, c.y, 6, INK.home);
          }}
        />
        <Space
          still
          height={390}
          label={`The 24 turns in ${rows.length} rows, one for each way of rearranging the ${what}. The top row is the kernel, with ${kernel.length} turns.`}
          onKey={(key) => {
            const list = rows.flatMap((r) => r.members);
            const i = list.indexOf(at);
            if (key === 'ArrowRight' || key === 'ArrowLeft') go(list[(i + (key === 'ArrowRight' ? 1 : 23)) % 24]);
            else return false;
            return true;
          }}
          draw={(ctx, { width: w, height: h }) => {
            const cols = rows.length > 12 ? 2 : 1;
            const perCol = Math.ceil(rows.length / cols);
            const [top, u] = [34, Math.min(46, (h - 48) / perCol)];
            const cw = w / cols;
            seats.current = [];
            label(ctx, `where the ${what} go`, 12, 16, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif');
            if (cols === 1) label(ctx, 'turns that do it', w * 0.42, 16, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif');
            rows.forEach((r, q) => {
              const [col, row] = [Math.floor(q / perCol), q % perCol];
              const y = top + (row + 0.5) * u;
              const x0 = col * cw + 12;
              if (q === 0) {
                ctx.fillStyle = alpha(INK.chosen, 0.16);
                ctx.fillRect(col * cw + 4, y - u / 2 + 1, cw - 8, u - 2);
              }
              // Place i now shows whatever has been moved there.
              const d = Math.min(16, u * 0.72, (cw * 0.36) / k);
              for (let place = 0; place < k; place++) {
                ctx.fillStyle = colour(r.p.indexOf(place));
                ctx.fillRect(x0 + place * (d + 2), y - d / 2, d, d);
              }
              const left = x0 + (cols === 1 ? w * 0.42 - 12 : k * (d + 2) + 14);
              const gap = Math.min(26, (cw - (left - col * cw) - 10) / r.members.length);
              r.members.forEach((i, z) => {
                const [x, rr] = [left + (z + 0.5) * gap, Math.min(9, gap * 0.42, u * 0.4)];
                seats.current.push({ x, y, i });
                drawBall(ctx, x, y, rr, q === 0 ? INK.chosen : blend('#475569', '#94a3b8', 0.4));
                if (i === at) {
                  ctx.strokeStyle = INK.home;
                  ctx.lineWidth = 2.2;
                  ctx.beginPath();
                  ctx.arc(x, y, rr + 2.5, 0, 2 * Math.PI);
                  ctx.stroke();
                }
              });
            });
          }}
          onTap={(x, y) => {
            const near = seats.current.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));
            if (Math.hypot(near.x - x, near.y - y) < 26) go(near.i);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="What to watch" options={SIGHTS.map(({ value, label: l }) => ({ value, label: l }))} value={sight} onValueChange={setSight} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => go(kernel[(kernel.indexOf(at) + 1) % kernel.length])}>A turn in the kernel</ActionButton>
          <ActionButton onClick={() => {
            const rest = rows.slice(1).flatMap((r) => r.members);
            go(rest[(rest.indexOf(at) + 5) % rest.length]);
          }}>A turn outside it</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={<MathText>{names.kernel === '1' || kernel.length === 1 ? 'e only' : names.kernel}</MathText>} label={`kernel: ${several(kernel.length, 'turn')}`} />
          <DemoStat value={<MathText>{names.image}</MathText>} label={`image: ${rows.length} rearrangements`} />
          <DemoStat value={`${kernel.length} × ${rows.length}`} label="kernel × image, always 24" />
        </div>
        <DemoCallout>
          {at === 0 ? <>The cube is where it started.</> : kernel.includes(at) ? <>The cube has turned by {move.angle}°: look at the white corner. Yet each of the {k} {what} is back on its own place. If the {what} were all you could see, you would say that nothing had happened.</> : <>This {move.angle}° turn rearranges the {what} as {cycleText(p)}.</>}{' '}
          {kernel.length === 1 ? <>No turn but <em>e</em> hides from the {what}, so they show the group in full.</> : null}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
