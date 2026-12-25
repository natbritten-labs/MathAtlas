'use client';

import React, { useMemo, useRef, useState } from 'react';
import { dehn } from '@/lib/group-theory/dehn';
import { invertWord, reduceWord, wordText, type Letters } from '@/lib/group-theory/enumerate';
import { SURFACE_RULE, discApply, discCompose, discInverse, discTurn, surfaceMotions, type DiscMotion } from '@/lib/group-theory/growing';
import { seeded } from '@/lib/group-theory/perm';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LETTERS, LabeledSlider, OptionGroup, alpha, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { drawGround } from '../shared/perspective';

type Point = readonly [number, number];
const GENS = 'abcd';
const MOST = 40;
/** The corners of the octagon about the middle, whose side k faces the direction 45k°. */
const CORNER = (() => {
  const cot = 1 / Math.tan(Math.PI / 8);
  // Eight octagons at each corner: the corner is at distance R with cosh R = cot² 22.5°.
  const cosh = cot * cot;
  const r = Math.sqrt((cosh - 1) / (cosh + 1));
  return Array.from({ length: 8 }, (_, k): Point => [r * Math.cos(((2 * k - 1) * Math.PI) / 8), r * Math.sin(((2 * k - 1) * Math.PI) / 8)]);
})();
/** Side k carries this letter: crossing it is that step. */
const SIDE = [0, 3, 1, 2, 4, 7, 5, 6];
const START = discTurn(0);
const slideTo = (z: Point): DiscMotion => {
  const n = Math.sqrt(Math.max(1e-12, 1 - z[0] ** 2 - z[1] ** 2));
  return { a: [1 / n, 0], b: [z[0] / n, z[1] / n] };
};
/** Points along the straight line of the hyperbolic plane from p to q. */
function straight(p: Point, q: Point, steps: number): Point[] {
  const go = slideTo(p);
  const end = discApply(discInverse(go), q);
  const r = Math.hypot(end[0], end[1]);
  const far = Math.atanh(Math.min(0.999999, r));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = r < 1e-9 ? 0 : Math.tanh((far * i) / steps) / r;
    return discApply(go, [end[0] * t, end[1] * t]);
  });
}
const EDGES = CORNER.map((c, k) => straight(c, CORNER[(k + 1) % 8], 6));
export const walk = (w: Letters): DiscMotion[] => w.reduce<DiscMotion[]>((all, x) => [...all, discCompose(all.at(-1)!, surfaceMotions[x])], [START]);

/** Words that equal the identity without showing it: copies of the rule, moved about and tangled together. */
export function hidden(random: () => number): number[] {
  const pick = (n: number) => Math.floor(random() * n) % n;
  for (;;) {
    let w: number[] = [];
    for (let k = 0; k < 3; k++) {
      const s = pick(8);
      const turned = [...SURFACE_RULE.slice(s), ...SURFACE_RULE.slice(0, s)];
      const by = Array.from({ length: pick(3) }, () => pick(8));
      w = reduceWord([...w, ...by, ...(random() < 0.5 ? turned : invertWord(turned)), ...invertWord(by)]);
    }
    if (w.length < 12 || w.length > 22) continue;
    // Worth unpicking: no whole copy of the rule lies in plain sight at the start.
    const { swaps } = dehn(w);
    if (swaps.length > 2 && swaps[0].found.length < 8) return w;
  }
}
const EXAMPLES: { value: string; label: string; word: number[] }[] = [
  { value: 'tangle', label: 'A tangle', word: hidden(seeded(5)) },
  { value: 'rule', label: 'The rule', word: [...SURFACE_RULE] },
  { value: 'one', label: 'Round one hole', word: [0, 2, 1, 3] },
];

/** Spell a loop on a surface with two holes, and pull it tight. */
export function SurfaceLoops() {
  const [word, setWord] = useState<number[]>(() => reduceWord(EXAMPLES[0].word));
  const [at, setAt] = useState(0);
  const { start, swaps, trivial } = useMemo(() => dehn(word), [word]);
  const words = useMemo(() => [start, ...swaps.map((s) => s.word)], [start, swaps]);
  const step = Math.min(at, words.length - 1);
  const now = words[step];
  const path = useMemo(() => walk(now), [now]);
  const first = useMemo(() => walk(start), [start]);
  const still = useStill();
  const next = swaps[step];

  // Octagons round everywhere the path goes, each once.
  const tiles = useMemo(() => {
    const out: DiscMotion[] = [];
    const seen: Point[] = [];
    const add = (m: DiscMotion) => {
      const z = discApply(m, [0, 0]);
      // Distinct tiles are far apart in the plane, but bunch up near the rim of the picture.
      const near = (p: Point) => {
        const top = (p[0] - z[0]) ** 2 + (p[1] - z[1]) ** 2;
        return top / Math.max(1e-14, (1 - p[0] ** 2 - p[1] ** 2) * (1 - z[0] ** 2 - z[1] ** 2)) < 0.5;
      };
      if (seen.some(near)) return;
      seen.push(z);
      out.push(m);
    };
    const ring = [START, ...surfaceMotions];
    for (const m of ring) for (const q of ring) add(discCompose(m, q));
    for (const m of first) for (const q of ring) add(discCompose(m, q));
    return out;
  }, [first]);

  const middle = useMemo((): Point => {
    // Halfway along the straight line from the start to the far point of the loop.
    const far = path.map((m) => discApply(m, [0, 0])).reduce((a, b) => (Math.hypot(b[0], b[1]) > Math.hypot(a[0], a[1]) ? b : a), [0, 0] as Point);
    return straight([0, 0], far, 2)[1];
  }, [path]);
  const look = useRef<Point>(middle);
  const held = useRef(false);
  const glide = useRef(1);
  const view = () => discInverse(slideTo(look.current));
  const end = discApply(path.at(-1)!, [0, 0]);
  const home = Math.hypot(end[0], end[1]) < 1e-6;
  const change = (w: number[]) => {
    held.current = false;
    setWord(reduceWord(w).slice(0, MOST));
    setAt(0);
    glide.current = 1;
  };
  const say = (w: Letters) => (w.length ? <MathText>{wordText(w, GENS)}</MathText> : <em>e</em>);

  return (
    <DemoFrame>
      <Space
        still
        height={470}
        touch="pinch-zoom"
        label={`Octagons in the hyperbolic plane with a path of ${now.length} steps from the middle one. ${home ? 'It comes back to where it started.' : 'It ends in another octagon.'} Drag to move the plane.`}
        frame={(dt) => {
          let moving = false;
          if (!held.current) {
            const d = [middle[0] - look.current[0], middle[1] - look.current[1]];
            if (Math.hypot(...d) > 0.0015) {
              const t = still ? 1 : Math.min(1, 4 * dt);
              look.current = [look.current[0] + d[0] * t, look.current[1] + d[1] * t];
              moving = true;
            }
          }
          if (glide.current < 1) {
            glide.current = still ? 1 : Math.min(1, glide.current + dt / 0.8);
            moving = true;
          }
          return moving;
        }}
        draw={(ctx, v) => {
          drawGround(ctx, v, INK.result, 0.1);
          const R = Math.min(v.width, v.height) / 2 - 10;
          const V = view();
          const put = (z: Point): Point => {
            const q = discApply(V, z);
            return [v.cx + R * q[0], v.cy - R * q[1]];
          };
          ctx.fillStyle = 'rgba(148, 163, 184, 0.05)';
          ctx.strokeStyle = INK.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(v.cx, v.cy, R, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
          const line = (pts: readonly Point[], colour: string, width: number) => {
            ctx.strokeStyle = colour;
            ctx.lineWidth = width;
            ctx.beginPath();
            pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
            ctx.stroke();
          };
          for (const m of tiles) {
            const z = discApply(discCompose(V, m), [0, 0]);
            const size = 1 - z[0] ** 2 - z[1] ** 2;
            if (size < 0.004) continue;
            EDGES.forEach((e, k) => line(e.map((p) => put(discApply(m, p))), alpha(LETTERS[SIDE[k] >> 1], Math.min(0.75, 0.2 + size)), Math.max(0.5, 2.6 * size)));
          }
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          const spot = (m: DiscMotion) => discApply(m, [0, 0]);
          const join = (ms: readonly DiscMotion[]) => ms.slice(1).flatMap((m, i) => straight(spot(ms[i]), spot(m), 8).map(put));
          if (step > 0) line(join(first), 'rgba(248, 250, 252, 0.22)', 2);
          line(join(path), INK.home, 3);
          if (next) line(join(path.slice(next.at, next.at + next.found.length + 1)), '#fde047', 5);
          for (const m of path) {
            const p = put(spot(m));
            const q = discApply(discCompose(V, m), [0, 0]);
            ctx.fillStyle = INK.home;
            ctx.beginPath();
            ctx.arc(p[0], p[1], Math.max(1.5, 5 * (1 - q[0] ** 2 - q[1] ** 2)), 0, 2 * Math.PI);
            ctx.fill();
          }
          const [s, t] = [put([0, 0]), put(end)];
          ctx.fillStyle = INK.chosen;
          ctx.beginPath();
          ctx.arc(s[0], s[1], 8, 0, 2 * Math.PI);
          ctx.fill();
          if (!home) {
            ctx.fillStyle = INK.bad;
            ctx.beginPath();
            ctx.arc(t[0], t[1], 7, 0, 2 * Math.PI);
            ctx.fill();
          }
        }}
        onGrab={(x, y, v) => {
          const R = Math.min(v.width, v.height) / 2 - 10;
          const at0 = look.current;
          const read = (px: number, py: number): Point => {
            const z: Point = [(px - v.cx) / R, (v.cy - py) / R];
            const r = Math.hypot(z[0], z[1]);
            return r > 0.9 ? [(z[0] * 0.9) / r, (z[1] * 0.9) / r] : z;
          };
          const from = read(x, y);
          held.current = true;
          return {
            move: (px, py) => {
              // Slide so that the point first touched stays under the finger.
              const to = read(px, py);
              const m = discCompose(slideTo(to), discInverse(slideTo(from)));
              const z = discApply(discCompose(slideTo(at0), discInverse(m)), [0, 0]);
              const r = Math.hypot(z[0], z[1]);
              look.current = r > 0.985 ? [(z[0] * 0.985) / r, (z[1] * 0.985) / r] : z;
            },
          };
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Loop" options={EXAMPLES.map(({ value, label }) => ({ value, label }))} value={EXAMPLES.find((e) => reduceWord(e.word).join() === word.join())?.value ?? ''} onValueChange={(v) => change(EXAMPLES.find((e) => e.value === v)!.word)} />
          <ActionButton onClick={() => change(hidden(Math.random))}>Another loop that comes home</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((x) => (
            <ActionButton key={x} disabled={word.length >= MOST && reduceWord([...word, x]).length > MOST} onClick={() => change([...word, x])}>
              <span style={{ borderBottom: `3px solid ${LETTERS[x >> 1]}` }}><em>{GENS[x >> 1]}</em>{x & 1 ? <sup>−1</sup> : null}</span>
            </ActionButton>
          ))}
          <ActionButton disabled={!word.length} onClick={() => change(word.slice(0, -1))}>Take one off</ActionButton>
          <ActionButton disabled={!word.length} onClick={() => change([])}>Clear</ActionButton>
        </div>
        {words.length > 1 && <LabeledSlider label="Pulled tight" value={step} min={0} max={words.length - 1} displayValue={`${step} of ${words.length - 1}`} onValueChange={setAt} />}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!next} onClick={() => setAt(step + 1)}>Pull it tighter</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={now.length} label="steps in the path" />
          <DemoStat value={next ? next.found.length : 0} label="of the rule’s 8 found together" />
          <DemoStat value={trivial ? 'yes' : 'no'} label="does it equal e?" />
        </div>
        <DemoCallout>
          <span className="mb-1 block break-words text-base">{say(now)}</span>
          {next ? (
            <>The yellow stretch, {say(next.found)}, is more than half of a trip round one corner where eight octagons meet. Going round the other side is shorter: {next.by.length ? <>{say(next.by)}</> : 'nothing at all'}.</>
          ) : now.length === 0 ? (
            swaps.length ? <>Nothing is left. The loop can be shrunk to a point, so the word equals <em>e</em>.</> : <>The empty word is <em>e</em>. Add letters, and the path crosses a side of that colour for each.</>
          ) : (
            <>There is no stretch longer than half the rule, so Dehn’s theorem says that this word is <strong>not</strong> the identity. The path does end somewhere else.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
