'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { vecText } from '@/lib/number-systems/hypercomplex';
import { axisAngle, beltLoop, carry, turn, type Quat, type Vec3 } from '@/lib/number-systems/quaternion';
import { Callout, clamp, fade, INK, Key, LabeledSlider, Legend, Pair, Panel, SMALL, label, Stage, useSimLoop } from '../shared/kit';
import { makeEye, paintFaces, project, ring3, spot3, threads, type Face } from '../shared/space';

const N = 90;
const LONG = 3.1;
const WIDE = 0.27;
/** The path of the frame along the belt, for one full twist or two, swung by h from 0 to 1. */
export function beltPath(turns: 1 | 2, s: number, h: number): Quat {
  if (turns === 2) return beltLoop(s, h);
  // One full twist about k, with its axis swung through j to −k: always from 1 to −1.
  const a = Math.PI * h;
  return turn([0, Math.sin(a), Math.cos(a)], 2 * Math.PI * s);
}
/** The middle of the belt runs along the direction that each link points in. */
export function beltShape(turns: 1 | 2, h: number): { q: Quat; at: Vec3 }[] {
  const links = Array.from({ length: N + 1 }, (_, i) => beltPath(turns, i / N, h));
  const at: Vec3[] = [[0, 0, 0]];
  for (let i = 0; i < N; i++) {
    const d = carry(beltPath(turns, (i + 0.5) / N, h), [0, 0, 1]);
    at.push(at[i].map((v, k) => v + (d[k] * LONG) / N) as unknown as Vec3);
  }
  const mid = [0, 1, 2].map((k) => (Math.max(...at.map((p) => p[k])) + Math.min(...at.map((p) => p[k]))) / 2);
  return links.map((q, i) => ({ q, at: at[i].map((v, k) => v - mid[k]) as unknown as Vec3 }));
}
export function BeltDemo() {
  const [turns, setTurns] = useState<1 | 2>(2);
  const [h, setH] = useState(0.3);
  const [link, setLink] = useState(0.5);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const live = useRef(0.3);
  const goal = useRef(1);
  useSimLoop((dt) => {
    const d = goal.current - live.current;
    live.current += Math.sign(d) * Math.min(Math.abs(d), 0.28 * dt);
    setH(live.current);
    if (live.current === goal.current) setRunning(false);
  }, running, box);
  const shape = beltShape(turns, h);
  const now = beltPath(turns, link, h);
  const { angle } = axisAngle(now);
  const pick = (v: number) => { setRunning(false); live.current = v; setH(v); };
  const inBall = (q: Quat): Vec3 => [1.3 * q[2], 1.3 * q[0], 1.3 * q[3]];
  const flat = turns === 2 && h >= 0.999;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The belt. Neither end ever turns">
            <Stage
              height={(w) => Math.min(340, Math.max(280, w * 0.8))}
              label={`A belt with ${turns === 1 ? 'one full twist' : 'two full twists'}, ${Math.round(100 * h)} percent of the way through the move.`}
              draw={(ctx, w, hh) => {
                const e = makeEye(w, hh, 1.6);
                const faces: Face[] = [];
                const edge = (i: number, side: number): Vec3 => { const { q, at } = shape[i]; const x = carry(q, [side * WIDE, 0, 0]); return at.map((v, k) => v + x[k]) as unknown as Vec3; };
                for (let i = 0; i < N; i++) {
                  const pts = [edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1)];
                  const [a, b, c] = pts.map((p) => project(e, p));
                  const front = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
                  const held = i < 2 || i > N - 3;
                  faces.push({ pts, colour: held ? '#f8fafc' : front ? INK.one : INK.two });
                }
                paintFaces(ctx, e, faces);
                const j = Math.round(link * N);
                threads(ctx, e, [edge(j, -1.5), edge(j, 1.5)], INK.out, 4);
              }}
            />
          </Panel>
          <Panel title="Its links as unit quaternions, on a ball">
            <Stage
              height={(w) => Math.min(340, Math.max(280, w * 0.8))}
              label="The same belt as a path on the ball of unit quaternions with no i part"
              draw={(ctx, w, hh) => {
                const e = makeEye(w, hh, 1.72);
                for (const lat of [-60, -30, 0, 30, 60]) threads(ctx, e, ring3([0, 1, 0], 1.3 * Math.cos((lat * Math.PI) / 180)).map(([x, , z]) => [x, 1.3 * Math.sin((lat * Math.PI) / 180), z] as Vec3), INK.grid, 1);
                for (let lon = 0; lon < 180; lon += 30) threads(ctx, e, ring3([Math.cos((lon * Math.PI) / 180), 0, Math.sin((lon * Math.PI) / 180)], 1.3), INK.grid, 1);
                const path = Array.from({ length: 121 }, (_, i) => inBall(beltPath(turns, i / 120, h)));
                // Far half first and faint, near half bright.
                const far = path.map((p) => project(e, p).z < 0);
                for (let i = 0; i < 120; i++) threads(ctx, e, [path[i], path[i + 1]], far[i] ? fade(INK.good, 0.4) : INK.good, far[i] ? 2 : 3.4);
                for (const [v, n] of [[[0, 1.3, 0], '1'], [[0, -1.3, 0], '−1']] as [Vec3, string][]) { spot3(ctx, e, v, 5, INK.exact); const p = project(e, v); label(ctx, n, p.x + 10, p.y + (n === '1' ? -9 : 10), INK.exact, 'left', '600 14px ui-sans-serif, system-ui, sans-serif'); }
                for (const [v, n] of [[[1.3, 0, 0], 'j'], [[0, 0, 1.3], 'k']] as [Vec3, string][]) { const p = project(e, v); label(ctx, n, p.x + 8, p.y, INK.dim, 'left', '600 13px ui-sans-serif, system-ui, sans-serif'); }
                spot3(ctx, e, inBall(now), 6, INK.out);
                if (flat) label(ctx, 'the whole path is the point 1', w / 2, hh - 12, INK.good, 'center', SMALL);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key colour={INK.one}>one side of the belt</Key>
        <Key colour={INK.two}>its other side</Key>
        <Key colour={INK.good}>the path of all links</Key>
        <Key colour={INK.out}>one link, in both pictures</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Twist" value={turns} onValueChange={(v) => { setTurns(v); pick(0); }} options={[{ value: 2 as const, label: 'Two full turns, 720°' }, { value: 1 as const, label: 'One full turn, 360°' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { goal.current = live.current > 0.5 ? 0 : 1; setRunning(true); }}>{h > 0.5 ? 'Move the path back' : 'Move the path, ends held'}</ActionButton>
        </div>
        <LabeledSlider label="The move" value={Math.round(100 * h)} min={0} max={100} displayValue={`${Math.round(100 * h)}%`} onValueChange={(v) => pick(clamp(v / 100, 0, 1))} />
        <LabeledSlider label="Which link" value={Math.round(100 * link)} min={0} max={100} displayValue={`${Math.round(100 * link)}% along`} onValueChange={(v) => setLink(v / 100)} />
        <Callout tone={flat ? 'emerald' : undefined}>
          {turns === 2
            ? flat ? <><strong>The belt is flat.</strong> Two full turns have been taken out without turning either end. The path began as a whole circle through 1 and −1, and a circle on a ball can be slipped off over the side until it is a point.</>
              : h < 0.01 ? 'Two full turns make a whole circle on the ball: from 1 down to −1 and back up to 1. Move the path and see whether the twist can go.'
                : 'The circle is slipping off the ball, while both of its ends stay at 1. The belt throws a loop, and the twist goes into the loop.'
            : h > 0.99 ? <><strong>Still a full turn,</strong> but now in the opposite sense. The path swung from one side of the ball to the other. It must always run from 1 to −1, so it can never shrink to a point.</>
              : 'One full turn runs only from 1 to −1. The ends of the belt look alike, because q and −q are the same turn, but the path has two different ends. Swing it as you like: it stays at least half a circle long.'}
        </Callout>
        <DemoNote>
          The link you picked is turned by {Math.round((angle * 180) / Math.PI)}° from the first one, and its quaternion is {vecText(now, 2)}. The far end of the belt may move about while the twist is undone, but it does not turn. All links here have no i part, so the unit quaternions in question make an ordinary ball. With all four parts, they make a ball’s surface one dimension higher.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
