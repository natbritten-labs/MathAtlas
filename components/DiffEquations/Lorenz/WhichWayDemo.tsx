'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { lorenzStep, R_HOPF, R_LOOP, rolls, sides, UNDECIDED, type V3 } from '@/lib/diff-equations/lorenz';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, KeepPair, Key, label, LabeledSlider, layout, Legend, line, Pair, Panel, paste, picture, Row, SMALL, Stage, Stats, type Axes } from '../shared/kit';

const N = 120;
const [TIME, H] = [40, 0.01];
const W = 25;
const AXES: Axes = { x: [-W, W], y: [-W, W], xTicks: [-20, -10, 0, 10, 20], yTicks: [-20, -10, 0, 10, 20], xName: 'x at the start', yName: 'y at the start', left: 32, right: 10, top: 22, bottom: 36 };
/** Which of the two steady rolls wins, for every start in a flat sheet: a clean border that suddenly tangles. */
export function WhichWayDemo() {
  const [r, setR] = useState(18);
  const [at, setAt] = useState<[number, number]>([-8, 6]);
  const [done, setDone] = useState<{ r: number; image: HTMLCanvasElement | null; done: boolean; open: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const run = sides(r, W, N, TIME, H);
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const slice = () => {
      if (!live) return;
      const until = Date.now() + 22;
      let q = run.next();
      while (!q.done && Date.now() < until) q = run.next();
      const { map } = q.value;
      let open = 0;
      for (let i = 0; i < N * N; i++) if (map[i] === UNDECIDED) open++;
      const image = picture(N, N, (d) => {
        for (let i = 0; i < N * N; i++) d.set(map[i] === UNDECIDED ? [226, 232, 240, 210] : map[i] < 128 ? [34, 211, 238, 235 - 1.5 * map[i]] : [251, 146, 60, 235 - 1.5 * (map[i] - 128)], 4 * i);
      });
      setDone({ r, image, done: !!q.done, open: open / (N * N) });
      if (!q.done) timer = setTimeout(slice, 12);
    };
    timer = setTimeout(slice, 60);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [r]);
  const [x, y] = at;
  const run = useMemo(() => {
    const go = (dx: number) => {
      let s: V3 = [x + dx, y, r - 1];
      const out: [number, number][] = [[0, s[0]]];
      for (let i = 1; i <= TIME / H; i++) {
        s = lorenzStep(r, s, H);
        if (i % 4 === 0) out.push([i * H, s[0]]);
      }
      return out;
    };
    return [go(0), go(0.01)];
  }, [x, y, r]);
  const place = (a: number, b: number) => setAt([Number(clamp(a, -W, W).toFixed(2)), Number(clamp(b, -W, W).toFixed(2))]);
  const flips = run[0].reduce((n, p, i) => n + (i && p[1] > 0 !== run[0][i - 1][1] > 0 ? 1 : 0), 0);
  const c0 = rolls(r)[0]?.[0] ?? 0;
  const ends = run.map((p) => { const late = p.slice(-120); return late.every((q) => Math.abs(Math.abs(q[1]) - c0) < 0.5) ? (late[0][1] > 0 ? 1 : -1) : 0; });
  const ready = done?.r === r && done.done;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The end of every start with z = r − 1">
            <Stage
              label="Starting points coloured by the steady roll they reach"
              height={(w) => clamp(w - 20, 290, 440)}
              pointer={{ start: (px, py, w, h) => { const l = layout(w, h, AXES); place(l.atX(px), l.atY(py)); return {}; }, move: (px, py, _s, w, h) => { const l = layout(w, h, AXES); place(l.atX(px), l.atY(py)); } }}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, AXES);
                paste(ctx, done?.image ?? null, c.left, c.top, c.right - c.left, c.bottom - c.top);
                for (const q of rolls(r)) c.dot(q[0], q[1], INK.background, 6);
                for (const q of rolls(r)) c.dot(q[0], q[1], r < R_HOPF ? INK.good : INK.warn, 4.5);
              }}
              overlay={(w, h) => {
                const l = layout(w, h, AXES);
                return <Grip x={l.X(x)} y={l.Y(y)} colour={INK.start} name="Start" value={`x ${fmt(x, 1)}, y ${fmt(y, 1)}`} onMove={(a, b) => place(l.atX(a), l.atY(b))} onNudge={(a, b) => place(x + 0.5 * a, y + 0.5 * b)} />;
              }}
            />
          </Panel>
          <Panel title="From your start, and from 0.01 beside it">
            <Stage
              label="x through time from the start you set and from a start very close to it"
              height={(w) => clamp(w - 20, 290, 440)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, TIME], y: [-W, W], xTicks: [0, 10, 20, 30, 40], yTicks: [-20, -10, 0, 10, 20], xName: 'time', yName: 'x, speed of turning', left: 32, right: 10, top: 22, bottom: 36 });
                for (const s of [-1, 1]) if (c0) c.level(s * c0, r < R_HOPF ? INK.good : INK.warn, [5, 5]);
                c.curve(run[1], INK.other, 1.5);
                c.curve(run[0], INK.path, 2);
                c.dot(0, x, INK.start, 5);
              }}
            />
          </Panel>
        </Pair>
        <Stage
          label="The settings at which something happens"
          height={() => 74}
          draw={(ctx, w) => {
            const X = (v: number) => 16 + ((w - 32) * (v - 1)) / 29;
            const bands: [number, number, string][] = [[1, R_LOOP, 'rgba(74, 222, 128, 0.35)'], [R_LOOP, 24.06, 'rgba(251, 191, 36, 0.35)'], [24.06, R_HOPF, 'rgba(251, 146, 60, 0.7)'], [R_HOPF, 30, 'rgba(251, 113, 133, 0.45)']];
            for (const [a, b, colour] of bands) {
              ctx.fillStyle = colour;
              ctx.fillRect(X(a), 28, X(b) - X(a), 12);
            }
            label(ctx, 'clean border', X(7.5), 16, INK.dim, 'center', SMALL);
            label(ctx, 'tangled border', X(19), 16, INK.dim, 'center', SMALL);
            label(ctx, 'no rest', X(27.6), 16, INK.dim, 'center', SMALL);
            for (const [v, t] of [[R_LOOP, '13.93'], [R_HOPF, '24.74']] as const) label(ctx, t, X(v), 54, INK.text, 'center', SMALL);
            line(ctx, X(r), 22, X(r), 46, INK.start, 3);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path} dot>ends in the roll with x &gt; 0</Key>
          <Key colour="#fb923c" dot>ends in the other one</Key>
          <Key colour="#e2e8f0" dot>not settled after {TIME} units of time</Key>
          <Key colour={INK.other}>from 0.01 beside your start</Key>
        </Legend>
        <LabeledSlider label="Heating r" value={r} min={2} max={30} step={0.1} displayValue={fmt(r, 1)} onValueChange={setR} />
        <Row>
          <ActionButton onClick={() => setR(10)}>10: clean</ActionButton>
          <ActionButton onClick={() => setR(15)}>15: folds appear</ActionButton>
          <ActionButton onClick={() => setR(22)}>22: a long wait</ActionButton>
          <ActionButton onClick={() => setR(28)}>28: no end</ActionButton>
        </Row>
        <KeepPair name="start" x={[-W, W]} y={[-W, W]} value={at} onRestore={setAt} />
        <Stats>
          <DemoStat value={ready ? `${fmt(100 * done.open, 0)}%` : '…'} label={`of the starts not settled after ${TIME}`} />
          <DemoStat value={flips} label="reversals from your start" />
        </Stats>
        <Callout>
          {r > R_HOPF
            ? 'Above 24.74 neither steady roll holds, so there is no winner to colour. A picture of which side the air is on at the end would change completely with a slightly later end.'
            : ends[0] && ends[1]
              ? ends[0] === ends[1]
                ? `Your start and its neighbour reach the same roll${flips > 2 ? `, after ${flips} reversals` : ''}. ${r > R_LOOP ? 'Drag the start into a finely striped place and try again.' : 'The border between the two colours is one smooth line here, so most starts are safe from surprise.'}`
                : 'Two starts 0.01 apart, and they end turning opposite ways. The law fixes both futures exactly. You would only have to know the start better than 0.01 to tell which is yours.'
              : 'From here at least one of the two has not settled yet. It wanders from side to side like the famous butterfly, and yet for r below about 24 almost every such path settles one day.'}
        </Callout>
        <DemoNote>At r = 13.926 the path that leaves the still air first comes back to it. From there on the border has infinitely many folds. Between about 24.06 and 24.74 both steady rolls hold and endless wandering is possible as well.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
