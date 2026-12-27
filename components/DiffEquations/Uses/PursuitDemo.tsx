'use client';

import { useMemo, useRef, useState } from 'react';
import { chaseStep, hareRun } from '@/lib/diff-equations/orbits';
import { ActionButton, BOLD, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, OptionGroup, pieces, PlayButtons, polyline, Row, SMALL, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const [WIDE, TALL] = [10, 6];
const H = 1 / 120;
const SPEED = 2;
type P = [number, number];
type Mode = 'you' | 'line' | 'ring';
/** Distance of the hare from each dog at the start, when the hare runs straight up the field. */
const GAP = 3.5;
/** How far the hare gets before a dog that runs straight to the meeting point is there. */
const straight = (k: number) => (k < 1 ? (GAP * k) / Math.sqrt(1 - k * k) : Infinity);
interface Hunt {
  /** The second dog, which works out where to meet the hare; and when it got there. */
  wise: P;
  met: number | null;
  dogs: P[];
  hare: P;
  want: P;
  t: number;
  ran: number;
  trails: P[][];
  track: P[];
  caught: boolean;
}
const ring = (n: number): P[] => Array.from({ length: n }, (_, i) => [WIDE / 2 + 2.6 * Math.cos((2 * Math.PI * (i + 0.5)) / n + Math.PI / 2), TALL / 2 + 2.6 * Math.sin((2 * Math.PI * (i + 0.5)) / n + Math.PI / 2)]);
const fresh = (mode: Mode, n: number): Hunt => {
  const dogs: P[] = mode === 'ring' ? ring(n) : mode === 'line' ? [[WIDE / 2 - GAP, 0.5]] : [[1, 1]];
  const hare: P = mode === 'line' ? [WIDE / 2, 0.5] : [6.5, 4];
  return { wise: [WIDE / 2 + GAP, 0.5], met: null, dogs, hare, want: hare, t: 0, ran: 0, trails: dogs.map((d) => [d]), track: [hare], caught: false };
};
function move(q: Hunt, mode: Mode, k: number) {
  if (q.caught) return;
  q.t += H;
  if (mode === 'ring') {
    const old = q.dogs;
    q.dogs = old.map((d, i) => chaseStep(d, old[(i + 1) % old.length], SPEED, H));
    q.caught = Math.hypot(q.dogs[0][0] - q.dogs[1][0], q.dogs[0][1] - q.dogs[1][1]) < 0.03;
  } else {
    const before = q.hare;
    if (mode === 'line') {
      q.hare = [q.hare[0], q.hare[1] + k * SPEED * H];
      if (q.met === null) {
        // Without a meeting point to aim at, the second dog can only chase as well.
        q.wise = chaseStep(q.wise, k < 1 ? [WIDE / 2, 0.5 + straight(k)] : q.hare, SPEED, H);
        if (k < 1 && q.ran >= straight(k)) q.met = q.t;
      }
    }
    else {
      const next = chaseStep(q.hare, q.want, k * SPEED, H);
      q.hare = [clamp(next[0], 0.1, WIDE - 0.1), clamp(next[1], 0.1, TALL - 0.1)];
    }
    q.ran += Math.hypot(q.hare[0] - before[0], q.hare[1] - before[1]);
    q.dogs = q.dogs.map((d) => chaseStep(d, q.hare, SPEED, H));
    q.caught = Math.hypot(q.dogs[0][0] - q.hare[0], q.dogs[0][1] - q.hare[1]) < (mode === 'line' ? 0.02 : 0.14);
  }
  if (Math.round(q.t / H) % 3 === 0) {
    q.dogs.forEach((d, i) => q.trails[i].push(d));
    q.track.push(q.hare);
    if (q.track.length > 2400) {
      q.track.shift();
      q.trails.forEach((s) => s.shift());
    }
  }
}
/** A dog that always runs straight at its target. The reader is the target. */
export function PursuitDemo() {
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const [mode, setMode] = useState<Mode>('line');
  const [k, setK] = useState(0.7);
  const [n, setN] = useState(4);
  const [best, setBest] = useState(0);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const hunt = useRef<Hunt | null>(null);
  if (!hunt.current) {
    hunt.current = fresh('line', 4);
    for (let i = 0; i < 1.2 / H; i++) move(hunt.current, 'line', 0.7);
  }
  const q = hunt.current;
  useSimLoop((dt) => {
    pieces(rest, dt, H, () => move(q, mode, k), 20);
    if (q.caught && mode === 'you') setBest((b) => Math.max(b, q.t));
    tick((v) => (v + 1) % 1e6);
  }, running && !q.caught, box);
  const again = (m = mode, c = n) => {
    hunt.current = fresh(m, c);
    setRunning(true);
    tick((v) => v + 1);
  };
  const scale = useRef(36);
  const size = useRef<[number, number]>([360, 216]);
  const spot = (x: number, y: number): P => [clamp(x / scale.current, 0.1, WIDE - 0.1), clamp((size.current[1] - y) / scale.current, 0.1, TALL - 0.1)];
  // Bouguer's formula: how far the hare gets, and the whole curve of the dog.
  const reach = hareRun(GAP, k);
  const curve = useMemo((): P[] => Array.from({ length: 121 }, (_, i) => {
    const s = 1 - (i / 120) * 0.9999; // distance still to cover, as a share of the first
    const y = k === 1 ? 0.5 * ((s * s - 1) / 2 - Math.log(s)) : 0.5 * ((s ** (1 + k) - 1) / (1 + k) - (s ** (1 - k) - 1) / (1 - k)) ;
    return [WIDE / 2 - GAP * s, 0.5 + GAP * y];
  }), [k]);
  const lap = 2.6 * 2 * Math.sin(Math.PI / n);
  const meet = lap / (1 - Math.cos((2 * Math.PI) / n));
  const tint = ['#22d3ee', '#c084fc', '#4ade80', '#fb7185', '#fbbf24', '#818cf8', '#2dd4bf', '#f472b6'];
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={mode === 'you' ? 'A field with a dog and a hare. Drag to lead the hare, or use the arrow keys.' : mode === 'line' ? 'A dog chasing a hare that runs straight ahead' : `${n} dogs, each chasing the next`}
          height={(w) => (w * TALL) / WIDE}
          onKeyDown={mode === 'you' ? (e) => {
            const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
            if (!d) return;
            e.preventDefault();
            q.want = [clamp(q.hare[0] + 1.2 * d[0], 0.1, WIDE - 0.1), clamp(q.hare[1] + 1.2 * d[1], 0.1, TALL - 0.1)];
          } : undefined}
          pointer={mode === 'you' ? {
            start: (x, y) => {
              if (q.caught) again('you');
              else setRunning(true);
              hunt.current!.want = spot(x, y);
              return {};
            },
            move: (x, y) => (hunt.current!.want = spot(x, y)),
          } : undefined}
          draw={(ctx, w, h) => {
            size.current = [w, h];
            const u = w / WIDE;
            scale.current = u;
            const at = (p: readonly [number, number]): P => [p[0] * u, h - p[1] * u];
            ctx.fillStyle = '#0d1f17';
            ctx.fillRect(0, 0, w, h);
            if (mode === 'line') {
              polyline(ctx, curve.map(at), INK.exact, 1.6, [6, 5]);
              const post = (y: number, name: string, colour: string) => {
                if (0.5 + y > TALL) return;
                const [x, py] = at([WIDE / 2, 0.5 + y]);
                line(ctx, x - 14, py, x + 14, py, colour, 2);
                label(ctx, name, x + 20, py, colour, 'left', SMALL);
              };
              post(reach, 'the chaser is there', INK.path);
              post(straight(k), 'the planner is there', INK.other);
              const [a, b] = [at([WIDE / 2 + GAP, 0.5]), at(q.wise)];
              line(ctx, a[0], a[1], b[0], b[1], INK.other, 2.4);
              disc(ctx, b[0], b[1], 6.5, INK.other);
            }
            if (mode !== 'ring') polyline(ctx, q.track.map(at), INK.start, 2);
            q.trails.forEach((s, i) => polyline(ctx, s.map(at), mode === 'ring' ? tint[i] : INK.path, 2.4));
            const lead = mode === 'ring' ? null : at(q.hare);
            q.dogs.forEach((d, i) => {
              const a = at(d);
              const b = lead ?? at(q.dogs[(i + 1) % q.dogs.length]);
              line(ctx, a[0], a[1], b[0], b[1], 'rgba(226, 232, 240, 0.35)', 1, [3, 4]);
              disc(ctx, a[0], a[1], 6.5, mode === 'ring' ? tint[i] : INK.path);
            });
            if (lead) disc(ctx, lead[0], lead[1], 6, INK.start);
            if (q.caught) label(ctx, mode === 'ring' ? 'they meet' : mode === 'you' ? 'caught — tap to run again' : 'caught', w / 2, 20, INK.exact, 'center', BOLD);
            else if (mode === 'you' && q.t < 0.4) label(ctx, 'drag to lead the hare', w / 2, 20, INK.exact, 'center', BOLD);
          }}
        />
      </div>
      <DemoControls>
        {mode !== 'ring' && (
          <Legend>
            <Key colour={INK.start}>hare</Key>
            <Key colour={INK.path}>{mode === 'line' ? 'dog that runs at the hare' : 'dog'}</Key>
            {mode === 'line' && <Key colour={INK.other}>dog that plans ahead</Key>}
            {mode === 'line' && <Key colour={INK.exact} dashed>Bouguer’s formula</Key>}
          </Legend>
        )}
        <OptionGroup aria-label="Who runs" options={[{ value: 'line', label: 'The hare runs straight' }, { value: 'you', label: 'You are the hare' }, { value: 'ring', label: 'Each chases the next' }]} value={mode} onValueChange={(m) => { setMode(m); again(m); }} />
        {mode === 'ring' ? (
          <LabeledSlider label="Dogs" value={n} min={3} max={8} step={1} onValueChange={(v) => { setN(v); again('ring', v); }} />
        ) : (
          <LabeledSlider label="Speed of the hare, against the dog’s" value={k} min={0.3} max={1.2} step={0.05} displayValue={fmt(k, 2)} onValueChange={(v) => { setK(v); again(); }} />
        )}
        <PlayButtons running={running && !q.caught} onToggle={() => (q.caught ? again() : setRunning(!running))}>
          <ActionButton onClick={() => again()}>From the start</ActionButton>
        </PlayButtons>
        <Row>
          <Stats>
            {mode === 'line' && <DemoStat value={Number.isFinite(reach) ? fmt(reach, 2) : 'for ever'} label="the hare gets this far before the chaser has it, by the formula" />}
            {mode === 'line' && <DemoStat value={k < 1 ? fmt(straight(k), 2) : 'for ever'} label="this far before the planner has it" />}
            {mode !== 'ring' && <DemoStat value={fmt(q.ran, 2)} label="run by the hare so far" />}
            {mode === 'you' && <DemoStat value={`${fmt(Math.max(best, q.caught ? q.t : 0), 1)} s`} label="your longest escape" />}
            {mode === 'ring' && <DemoStat value={fmt(meet, 2)} label="each dog runs this far, by the formula" />}
            {mode === 'ring' && <DemoStat value={fmt(SPEED * q.t, 2)} label="so far" />}
          </Stats>
        </Row>
        <Callout>
          {mode === 'ring'
            ? `Every dog runs at the next one, so the figure keeps its shape while it turns and shrinks. The paths are spirals that wind round the middle infinitely often, and yet each is only ${fmt(meet, 2)} long${n === 4 ? ', exactly one side of the square' : ''}.`
            : mode === 'line'
              ? k < 1
                ? `The dog always runs straight at the hare and so ends up behind it. It covers ${fmt(1 / k, 2)} times the distance of the hare and catches it after the hare has run ${fmt(reach, 2)}. The other dog is no faster. It runs straight to the place where the two can meet, and has the hare after ${fmt(straight(k), 2)}.`
                : k === 1
                  ? 'At equal speeds the dog falls in behind the hare and never catches it. The gap shrinks towards half of what it was at first. There is no place to meet, so planning ahead does not help either.'
                  : 'The hare is faster. The gap closes a little at first and then opens for good.'
              : k >= 1
                ? 'You are at least as fast as the dog. As long as you do not run into a corner, it cannot catch you.'
                : 'You are slower, so in the end the dog wins. But it only looks at where you are, never at where you are going. Sharp turns near its nose cost it time. Can you run in circles?'}
        </Callout>
        <DemoNote>The law: the dog’s velocity points at the hare and has a fixed size. Pierre Bouguer solved the case of the straight line in 1732, for a pirate ship chasing a merchant.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
