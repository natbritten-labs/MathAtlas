'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Callout, disc, frame2, INK, Key, label, Legend, LETTER, line, Pair, Panel, polyline, Scene3, signed, Stage, useGlide, type Shape3 } from '../shared/kit';
import { tube, type Face3 } from '../shared/draw';

type P = [number, number];
const REACH = 2.6;
const torus = ([u, v]: readonly number[], out = 0): number[] => {
  const [a, b] = [2 * Math.PI * u, 2 * Math.PI * v];
  const r = 0.42 + out;
  return [(0.95 + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), -(0.95 + r * Math.cos(b)) * Math.sin(a)];
};
const SKIN: Face3[] = Array.from({ length: 48 * 20 }, (_, k) => {
  const [i, j] = [Math.floor(k / 20), k % 20];
  const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]): P => [a / 48, b / 20]);
  return { loop: c.map((p) => torus(p)), normals: c.map(([u, v]) => { const [a, b] = [2 * Math.PI * u, 2 * Math.PI * v]; return [Math.cos(b) * Math.cos(a), Math.sin(b), -Math.cos(b) * Math.sin(a)]; }), colour: INK.space, alpha: 0.45 };
});
const RIMS = [...tube(Array.from({ length: 64 }, (_, i) => torus([i / 64, 0])), LETTER[0], 0.012, true), ...tube(Array.from({ length: 32 }, (_, i) => torus([0, i / 32])), LETTER[1], 0.012, true)];
/** Evenly spaced points along a path, 121 of them. */
function even(path: readonly P[]): P[] {
  const at = [0];
  for (let i = 1; i < path.length; i++) at.push(at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const all = at[at.length - 1];
  if (all < 1e-9) return Array.from({ length: 121 }, () => [...path[0]] as P);
  let k = 0;
  return Array.from({ length: 121 }, (_, i) => {
    const s = (all * i) / 120;
    while (k < path.length - 2 && at[k + 1] < s) k++;
    const t = (s - at[k]) / (at[k + 1] - at[k] || 1);
    return [path[k][0] + t * (path[k + 1][0] - path[k][0]), path[k][1] + t * (path[k + 1][1] - path[k][1])];
  });
}
const wavy = (m: number, n: number): P[] => even(Array.from({ length: 121 }, (_, i) => {
  const t = i / 120;
  const s = Math.sin(Math.PI * t);
  return [m * t + 0.32 * s * Math.sin(7 * t), n * t + 0.42 * s * Math.cos(9 * t)];
}));
/** A loop on the torus and the path it becomes on the plane that wraps round the torus. */
export function LiftTorusLoopDemo() {
  const [path, setPath] = useState<P[]>(() => wavy(2, 1));
  const [live, setLive] = useState<P[] | null>(null);
  const pen = useRef<P[]>([]);
  const straight = useGlide(0, 1.5);
  const end = path[path.length - 1].map(Math.round) as P;
  const shown = useMemo((): P[] => {
    if (live) return live;
    return path.map(([x, y], i) => {
      const t = i / (path.length - 1);
      return [x + straight.now * (end[0] * t - x), y + straight.now * (end[1] * t - y)];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the end follows from the path
  }, [live, path, straight.now]);
  const shape = useMemo((): Shape3 => ({ faces: SKIN, rods: [...RIMS, ...tube(shown.map((p) => torus(p, 0.02)), INK.loop, 0.026)], balls: [{ at: torus([0, 0], 0.02), colour: INK.law, r: 0.06 }, ...(live ? [{ at: torus(live[live.length - 1], 0.02), colour: INK.loop, r: 0.055 }] : [])] }), [shown, live]);
  const go = (m: number, n: number) => {
    straight.set(0);
    setPath(wavy(m, n));
  };
  const finish = (p: readonly P[]) => {
    const [x, y] = p[p.length - 1];
    const to: P = [Math.max(-2, Math.min(2, Math.round(x))), Math.max(-2, Math.min(2, Math.round(y)))];
    setPath(even([...p, to]));
    setLive(null);
  };
  const [m, n] = end;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The loop on the torus">
          <Scene3 shape={shape} reach={1.45} label={`A loop going ${m} times the long way and ${n} times the short way`} height={(w) => Math.min(420, Math.max(290, w * 0.95))} />
        </Panel>
        <Panel title="The same loop unwrapped. Draw your own from the white dot">
          <Stage
            label="The plane above the torus. Draw a path, or move its end with the arrow keys."
            height={(w) => Math.min(420, Math.max(290, w * 0.95))}
            draw={(ctx, w, h) => {
              const f = frame2(w, h, REACH);
              const wide = Math.ceil(w / 2 / f.k) + 1;
              for (let i = -wide; i <= wide; i++) for (let j = -3; j < 3; j++) if ((i + j) % 2 === 0) {
                ctx.fillStyle = 'rgba(251, 113, 133, 0.09)';
                ctx.fillRect(f.X(i), f.Y(j + 1), f.k, f.k);
              }
              for (let i = -wide; i <= wide; i++) {
                line(ctx, f.X(i), 0, f.X(i), h, 'rgba(251, 146, 60, 0.55)', 1.5);
                line(ctx, 0, f.Y(i), w, f.Y(i), 'rgba(56, 189, 248, 0.55)', 1.5);
              }
              for (let i = -wide; i <= wide; i++) for (let j = -3; j <= 3; j++) {
                if (i || j) polyline(ctx, shown.map(([x, y]): [number, number] => [f.X(x + i), f.Y(y + j)]), 'rgba(253, 224, 71, 0.13)', 1.5);
                disc(ctx, f.X(i), f.Y(j), 3.5, 'rgba(248, 250, 252, 0.6)');
              }
              polyline(ctx, shown.map(([x, y]): [number, number] => [f.X(x), f.Y(y)]), INK.loop, 4);
              disc(ctx, f.X(0), f.Y(0), 7, INK.law);
              const [x, y] = shown[shown.length - 1];
              disc(ctx, f.X(x), f.Y(y), 8, INK.loop);
              if (!live) label(ctx, `(${signed(m)}, ${signed(n)})`, f.X(x) + (m > 1 ? -12 : 12), f.Y(y) - 16, INK.loop, m > 1 ? 'right' : 'left');
            }}
            pointer={{
              start: (x, y, w, h) => {
                const f = frame2(w, h, REACH);
                const p = f.at(x, y);
                const drawn: P[] = [[0, 0]];
                straight.set(0);
                // Reach the finger first in a straight line, so that a drawing may begin anywhere.
                for (let i = 1; i <= 8; i++) drawn.push([(p[0] * i) / 8, (p[1] * i) / 8]);
                pen.current = drawn;
                setLive(drawn);
                return 0;
              },
              move: (_, x, y, w, h) => {
                const p = frame2(w, h, REACH).at(x, y);
                const drawn = pen.current;
                if (Math.hypot(p[0] - drawn[drawn.length - 1][0], p[1] - drawn[drawn.length - 1][1]) < 0.02) return;
                drawn.push(p);
                setLive([...drawn]);
              },
              end: () => finish(pen.current),
            }}
            onKeyDown={(e) => {
              const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
              if (!d) return;
              e.preventDefault();
              go(Math.max(-2, Math.min(2, m + d[0])), Math.max(-2, Math.min(2, n + d[1])));
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Ready-made loops" value={`${m},${n}`} onValueChange={(v) => { const [a, b] = v.split(',').map(Number); go(a, b); }} options={[['0,0', 'Comes back undone'], ['1,0', 'Long way'], ['0,1', 'Short way'], ['2,1', 'Twice and once'], ['-1,2', 'Back and twice']].map(([value, l]) => ({ value, label: l }))} />
        <ActionButton primary disabled={straight.moving} onClick={() => straight.go(straight.now > 0.5 ? 0 : 1)}>{straight.now > 0.5 ? 'Let it go slack' : 'Pull it straight'}</ActionButton>
        <Legend><Key colour={LETTER[0]}>the long way round, a</Key><Key colour={LETTER[1]}>the short way round, b</Key><Key colour={INK.law} dot>home, and all the places above it</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`(${signed(m)}, ${signed(n)})`} label="the place above home where the path ends" tone="amber" />
          <DemoStat value={m || n ? 'cannot shrink' : 'shrinks to a dot'} label="the loop on the torus" />
        </div>
        <Callout>{m || n ? `However you bend the loop, its path ends at the same dot. Bending moves the end only a little at a time, and from one dot to another there is no little step. So this loop can never be pulled in to nothing.` : 'The path closes even on the plane. There it can be pulled in, and the torus sees the same thing happen.'}</Callout>
        <DemoNote>Each square of the plane is laid once over the torus. Where a drawing stops, it is led to the nearest dot. Two loops from home can be bent into each other exactly when their paths end at the same dot, and walking one after the other adds the pairs.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
