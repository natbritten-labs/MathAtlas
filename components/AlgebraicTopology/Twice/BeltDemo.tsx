'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { beltTurn, turnBy } from '@/lib/algebraic-topology/turning';
import { Callout, disc, INK, Key, LabeledSlider, label, Legend, Pair, Panel, polyline, Scene3, Stage, useGlide, type Shape3 } from '../shared/kit';

const [LONG, WIDE, CUTS] = [2.5, 0.3, 96];
/** A belt from a wall to a book. Two full twists come out without the book turning; one never does. */
export function BeltDemo() {
  const [twists, setTwists] = useState<1 | 2>(2);
  const slack = useGlide(0.0, 5);
  const s = slack.now;
  const shape = useMemo((): Shape3 => {
    // Every cut across the belt is turned; the belt's own direction, turned as well, says where it goes next.
    const raw: { p: number[]; side: number[]; face: number[] }[] = [];
    let p = [0, 0, 0];
    for (let i = 0; i <= CUTS; i++) {
      // The twist is about the belt's own direction, the third one.
      const [qw, qx, qy, qz] = beltTurn(twists, s, i / CUTS);
      const q = [qw, qz, qx, qy] as const;
      const go = turnBy(q, [0, 0, 1]).map((v, k) => (k === 2 ? 0.55 * v + 0.45 : 0.55 * v));
      raw.push({ p, side: turnBy(q, [1, 0, 0]), face: turnBy(q, [0, 1, 0]) });
      p = p.map((v, k) => v + (go[k] * LONG) / CUTS);
    }
    const end = raw[CUTS].p;
    // Bend it back so that both ends stay put, and centre it.
    const cuts = raw.map((r, i) => ({ ...r, p: r.p.map((v, k) => v - (i / CUTS) * (end[k] - (k === 2 ? LONG * 0.8 : 0)) - (k === 2 ? LONG * 0.4 : 0)) }));
    const turned = ([x, y, z]: readonly number[]) => [z, y, -x];
    const at = (i: number, u: number) => turned(cuts[i].p.map((v, k) => v + u * WIDE * cuts[i].side[k]));
    const stripe = ['#fb7185', '#fda4af', '#fb7185', '#38bdf8', '#7dd3fc'];
    const faces: NonNullable<Shape3['faces']> = [];
    for (let i = 0; i < CUTS; i++) for (let j = 0; j < 5; j++) {
      const [u, v] = [-1 + (2 * j) / 5, -1 + (2 * (j + 1)) / 5];
      faces.push({ loop: [at(i, u), at(i, v), at(i + 1, v), at(i + 1, u)], normals: [cuts[i].face, cuts[i].face, cuts[i + 1].face, cuts[i + 1].face].map((v) => turned(v).map((c) => 0 - c)), colour: stripe[j] });
    }
    const box = (x: number, dx: number, h: number, d: number, colour: string) => {
      const c = (a: number, b: number, e: number) => [x + a * dx, b * h, e * d];
      for (const [i, j, k] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const t of [-1, 1]) faces.push({
        loop: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
          const v = [0, 0, 0];
          [v[i], v[j], v[k]] = [a, b, t];
          return c(v[0], v[1], v[2]);
        }), colour,
      });
    };
    box(-LONG * 0.4 - 0.06, 0.06, 0.62, 0.62, '#475569');
    box(LONG * 0.4 + 0.07, 0.07, 0.24, 0.36, '#fde047');
    return { faces };
  }, [twists, s]);
  const flat = twists === 2 && s > 0.995;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="A belt from a wall to a book">
          <Scene3 shape={shape} reach={1.5} label={`A belt with ${twists === 1 ? 'one full twist' : 'two full twists'}`} height={(w) => Math.min(380, Math.max(270, w * 0.8))} />
        </Panel>
        <Panel title="All turns of space: every turn is a pair of opposite points">
          <Stage
            label="The path of turns along the belt"
            height={(w) => Math.min(380, Math.max(270, w * 0.8))}
            draw={(ctx, w, h) => {
              const r = Math.min(w, h) / 2 - 34;
              const [X, Y] = [w / 2, h / 2];
              ctx.strokeStyle = INK.mute;
              ctx.beginPath();
              ctx.arc(X, Y, r, 0, 2 * Math.PI);
              ctx.stroke();
              // Two of the four coordinates, seen a little from the side so that the sliding shows.
              const at = (t: number, sign = 1): [number, number] => {
                const q = beltTurn(twists, s, t).map((v) => v * sign);
                return [X + r * (q[2] * 0.96 + q[1] * 0.26), Y - r * (q[0] * 0.97 - q[1] * 0.2)];
              };
              const way = (sign: number) => Array.from({ length: 81 }, (_, i) => at(i / 80, sign));
              polyline(ctx, way(-1), '#a16207', 2);
              polyline(ctx, way(1), INK.loop, 4);
              const start = at(0);
              const end = at(1);
              disc(ctx, start[0], start[1], 6, INK.law);
              label(ctx, 'no turn', start[0], start[1] - 14, INK.text, 'center');
              const back = at(0, -1);
              disc(ctx, back[0], back[1], 6, INK.law);
              label(ctx, 'no turn, again', back[0], back[1] + 16, INK.text, 'center');
              disc(ctx, end[0], end[1], 3.5, INK.loop);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="How the book was turned" value={twists} onValueChange={(v) => { setTwists(v); slack.set(0); }} options={[{ value: 1 as const, label: 'Turned once (360°)' }, { value: 2 as const, label: 'Turned twice (720°)' }]} />
        <LabeledSlider label="Move the belt about, with the book held still" value={s} min={0} max={1} step={0.01} onValueChange={slack.set} displayValue={`${Math.round(100 * s)}%`} />
        <ActionButton primary disabled={slack.moving} onClick={() => { if (s > 0.99) slack.set(0); slack.go(1); }}>{twists === 2 ? 'Take the twists out' : 'Try to take the twist out'}</ActionButton>
        <Legend>
          <Key colour={INK.loop}>how the belt is turned, from the wall to the book</Key>
          <Key colour="#a16207">the opposite points, which are the same turns</Key>
        </Legend>
        <Callout>
          {twists === 1
            ? 'One full twist. The path of turns runs from a point to the opposite point, whatever you do with the belt. A straight belt would be a path that stays at one point, so this twist can be moved about but not taken out.'
            : flat ? 'The belt is straight, and the book has not turned at all. Two full twists were no twist.' : 'Two full twists. The path of turns closes, so it can be shrunk on the sphere until nothing is left of it. Move the slider and follow both pictures.'}
        </Callout>
        <DemoNote>A turn of space is a point on the unit sphere in four dimensions, up to sign (a quaternion of length one). The second picture shows a flat view of that sphere. Try it yourself with a real belt under a heavy book.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
