'use client';

import { useMemo, useRef, useState } from 'react';
import { stillPoints } from '@/lib/diff-equations/one';
import { readFormula, zeroLines, type Box } from '@/lib/diff-equations/plane';
import { ActionButton, arrow, BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Keep, Key, label, LabeledSlider, layout, Legend, Pair, Panel, paste, picture, PlayButtons, Row, Stage, Stats, TextField, trace, useRunning, useSimLoop, type Axes } from '../shared/kit';

const LAWS = [
  { name: 'Out of nothing', f: 'r + x^2', x: -1, r: -1 },
  { name: 'Trading places', f: 'r*x - x^2', x: 0.4, r: 0.8 },
  { name: 'One into three', f: 'r*x - x^3', x: 0.02, r: -0.4 },
  { name: 'With a slight push', f: 'r*x - x^3 + 1/20', x: 0.1, r: -0.4 },
  { name: 'With a trap', f: 'r*x + 2*x^3 - x^5', x: 0.02, r: -0.6 },
] as const;
const [R, X] = [1.5, 2];
const VIEW: Box = { x0: -R, x1: R, y0: -X, y1: X };
const AXES: Axes = { x: [-R, R], y: [-X, X], xTicks: [-1, 0, 1], yTicks: [-2, -1, 0, 1, 2], xName: 'setting r', yName: 'state x', left: 30, right: 10, top: 22, bottom: 36 };
const [NX, NY] = [151, 161];
const samples = (f: (x: number, r: number) => number, r: number) => Float64Array.from({ length: 1601 }, (_, i) => f(-X + (2 * X * i) / 1600, r));
/** Rest points in the window at one setting, without the false ones where the law jumps through infinity. */
const restsAt = (f: (x: number, r: number) => number, r: number) => stillPoints(samples(f, r), -X, X).filter((s) => Math.abs(f(s.y, r)) < 0.05);
/** Joins loose pieces into long lines, so that they can be drawn broken evenly. */
function chains(list: readonly (readonly [number, number, number, number])[]): [number, number][][] {
  const key = (a: number, b: number) => `${Math.round(a * 1e6)},${Math.round(b * 1e6)}`;
  const at = new Map<string, number[]>();
  list.forEach(([a, b, c, d], i) => [key(a, b), key(c, d)].forEach((k) => at.set(k, [...(at.get(k) ?? []), i])));
  const used = new Set<number>();
  const grow = (from: [number, number]) => {
    const out: [number, number][] = [from];
    for (;;) {
      const [a, b] = out[out.length - 1];
      const next = (at.get(key(a, b)) ?? []).find((i) => !used.has(i));
      if (next === undefined) return out;
      used.add(next);
      const [p, q, r, s] = list[next];
      out.push(key(p, q) === key(a, b) ? [r, s] : [p, q]);
    }
  };
  return list.flatMap(([a, b, c, d], i) => {
    if (used.has(i)) return [];
    used.add(i);
    return [[...grow([a, b]).reverse(), ...grow([c, d])]];
  });
}
interface Turn {
  r: number;
  x: number;
  text: string;
}
/** Settings at which a line of rest points changes from holding to giving way. */
function turns(f: (x: number, r: number) => number, pieces: readonly (readonly [number, number, number, number])[]): Turn[] {
  const slope = (r: number, x: number) => f(x + 1e-4, r) - f(x - 1e-4, r);
  const spots: [number, number][] = [];
  for (const [r0, x0, r1, x1] of pieces) if (slope(r0, x0) > 0 !== slope(r1, x1) > 0) spots.push([(r0 + r1) / 2, (x0 + x1) / 2]);
  const out: { r: number; x: number; n: number }[] = [];
  for (const [r, x] of spots) {
    const near = out.find((o) => Math.hypot((o.r - r) / R, (o.x - x) / X) < 0.09);
    if (near) {
      near.r = (near.r * near.n + r) / (near.n + 1);
      near.x = (near.x * near.n + x) / ++near.n;
    } else out.push({ r, x, n: 1 });
  }
  return out.slice(0, 6).map(({ r, x }) => {
    const count = (s: number) => restsAt(f, r + s).filter((p) => Math.abs(p.y - x) < 0.42).length;
    const [a, b] = [count(-0.08), count(0.08)].sort();
    return { r, x, text: a === 0 && b === 2 ? 'two rest points are born or die together' : a === 1 && b === 3 ? 'one rest point splits into three' : a === 2 && b === 2 ? 'two rest points meet and trade roles' : 'the rest points change' };
  });
}
/** Type a law with a setting r, and see its points of rest for all settings at once. */
export function PaintTheRestsDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [source, setSource] = useState<string>(LAWS[4].f);
  const [r, setR] = useState(-0.6);
  const [start, setStart] = useState(0.02);
  const [walk, setWalk] = useState(true);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const s = useRef({ x: 0.02, r: -0.6, way: 1, gone: false, trail: [] as [number, number][] });
  const read = useMemo(() => readFormula(source, ['x', 'r']), [source]);
  const last = useRef(readFormula(LAWS[4].f, ['x', 'r']).value!);
  if (read.value) last.current = read.value;
  const f = last.current;
  const image = useMemo(() => picture(NX, NY, (d) => {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const v = f(X - ((j + 0.5) / NY) * 2 * X, -R + ((i + 0.5) / NX) * 2 * R);
      const k = 4 * (j * NX + i);
      if (!Number.isFinite(v)) d.set([60, 60, 70, 160], k);
      else d.set(v > 0 ? [56, 130, 246, 26 + 74 * (Math.abs(v) / (1 + Math.abs(v)))] : [251, 146, 60, 22 + 66 * (Math.abs(v) / (1 + Math.abs(v)))], k);
    }
  }), [f]);
  const { holds, gives, changes } = useMemo(() => {
    const all = zeroLines((a, b) => f(b, a), VIEW, 150, 161);
    const slope = ([a, b, c, d]: readonly [number, number, number, number]) => f((b + d) / 2 + 1e-4, (a + c) / 2) - f((b + d) / 2 - 1e-4, (a + c) / 2);
    return { holds: chains(all.filter((p) => slope(p) < 0)), gives: chains(all.filter((p) => slope(p) >= 0)), changes: turns(f, all) };
  }, [f]);
  const rests = useMemo(() => restsAt(f, r), [f, r]);
  const here = useRef({ f, r });
  here.current = { f, r };
  useSimLoop((dt) => {
    const me = s.current;
    if (walk) {
      me.r += me.way * dt * 0.16;
      if (Math.abs(me.r) > R - 0.05) [me.r, me.way] = [Math.sign(me.r) * (R - 0.05), -me.way];
      setR(Number(me.r.toFixed(3)));
    } else me.r = here.current.r;
    if (!me.gone) {
      const n = 30;
      for (let i = 0; i < n; i++) {
        // A breath of noise, as in any real thing, so that nothing balances on a knife's edge for ever.
        const v = here.current.f(me.x, me.r) * ((dt * 3) / n);
        me.x += clamp(Number.isFinite(v) ? v : 0, -0.2, 0.2);
      }
      me.x += 2e-4 * Math.sin(97 * me.r + 13 * me.trail.length);
      if (Math.abs(me.x) > X) me.gone = true;
      if (dt > 0) me.trail.push([me.r, me.x]);
      if (me.trail.length > 900) me.trail.shift();
    }
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const set = (q: number, x: number) => {
    setWalk(false);
    setR(Number(clamp(q, -R, R).toFixed(3)));
    setStart(Number(clamp(x, -X, X).toFixed(3)));
    s.current = { ...s.current, r: q, x: clamp(x, -X, X), gone: false, trail: [] };
  };
  const pick = (l: (typeof LAWS)[number]) => {
    setSource(l.f);
    setR(l.r);
    setStart(l.x);
    setWalk(true);
    s.current = { x: l.x, r: l.r, way: 1, gone: false, trail: [] };
  };
  const good = rests.filter((p) => p.kind === 'stable').length;
  const me = s.current;
  const next = changes.reduce<Turn | null>((b, t) => (!b || Math.abs(t.r - r) < Math.abs(b.r - r) ? t : b), null);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="All settings at once. Tap to drop the point">
            <Stage
              label="Rest points against the setting: solid where they hold, broken where they give way"
              height={(w) => clamp(w * 0.95, 300, 420)}
              pointer={{ start: (px, py, w, h) => { const l = layout(w, h, AXES); set(l.atX(px), l.atY(py)); return {}; }, move: (px, py, _s, w, h) => { const l = layout(w, h, AXES); set(l.atX(px), l.atY(py)); } }}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, AXES);
                paste(ctx, image, c.left, c.top, c.right - c.left, c.bottom - c.top, true);
                holds.forEach((l) => c.curve(l, INK.good, 2.8));
                gives.forEach((l) => c.curve(l, INK.warn, 2.6, [8, 6]));
                c.upright(r, INK.start, [4, 4], 1.4);
                c.curve(me.trail, INK.exact, 1.6);
                for (const t of changes) c.inside(() => { ctx.strokeStyle = INK.exact; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(c.X(t.r), c.Y(t.x), 9, 0, 2 * Math.PI); ctx.stroke(); });
                if (read.error !== null) label(ctx, 'still showing the last law', w - 12, 13, INK.warn, 'right', BOLD);
              }}
              overlay={(w, h) => {
                const l = layout(w, h, AXES);
                return <Grip x={l.X(r)} y={l.Y(clamp(me.x, -X, X))} colour={INK.start} name="Setting and state" value={`r ${fmt(r, 2)}, x ${fmt(me.x, 2)}`} onMove={(p, q) => set(l.atX(p), l.atY(q))} onNudge={(p, q) => set(r + 0.03 * p, me.x + 0.04 * q)} />;
              }}
            />
          </Panel>
          <Panel title={`The law at r = ${fmt(r, 2)}`}>
            <Stage
              label="Rate of change against the state, for the present setting"
              height={(w) => clamp(w * 0.95, 300, 420)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-X, X], y: [-1.6, 1.6], xTicks: [-2, -1, 0, 1, 2], yTicks: [-1, 0, 1], xName: 'state x', yName: 'x′, the rate of change', left: 30, right: 10, bottom: 36 });
                c.level(0, INK.axis, []);
                c.curve(trace((x) => f(x, r), -X, X, 240), INK.path, 2.4);
                c.inside(() => {
                  for (let x = -X + 0.2; x < X; x += 0.4) {
                    const v = f(x, r);
                    if (!Number.isFinite(v) || Math.abs(v) < 0.01) continue;
                    const d = Math.sign(v) * clamp(10 + 12 * Math.abs(v), 10, 24);
                    arrow(ctx, c.X(x) - d / 2, c.Y(0), c.X(x) + d / 2, c.Y(0), v > 0 ? '#60a5fa' : '#fb923c', 2);
                  }
                  for (const p of rests) {
                    ctx.beginPath();
                    ctx.arc(c.X(p.y), c.Y(0), 6.5, 0, 2 * Math.PI);
                    ctx.fillStyle = p.kind === 'stable' ? INK.good : INK.background;
                    ctx.strokeStyle = p.kind === 'stable' ? INK.good : INK.warn;
                    ctx.lineWidth = 2.4;
                    ctx.fill();
                    ctx.stroke();
                  }
                });
                if (!me.gone) c.dot(me.x, 0, INK.start, 5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.good}>holds</Key>
          <Key colour={INK.warn} dashed>gives way</Key>
          <Key colour="#60a5fa" dot>x grows</Key>
          <Key colour="#fb923c" dot>x falls</Key>
          <Key colour={INK.exact}>where the state went</Key>
        </Legend>
        <TextField label="x′ = (use x and r)" value={source} onChange={setSource} problem={read.error} max={60} mono />
        <Row>{LAWS.map((l) => <ActionButton key={l.name} onClick={() => pick(l)}>{l.name}</ActionButton>)}</Row>
        <LabeledSlider label="Setting r" value={r} min={-R} max={R} step={0.01} displayValue={fmt(r, 2)} onValueChange={(v) => { setWalk(false); setR(v); }} />
        <Keep name="state" value={start} min={-X} max={X} onRestore={(v) => { setStart(v); s.current.x = v; }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton primary={walk} onClick={() => { me.way = 1; me.r = r; if (me.gone) { me.gone = false; me.x = start; me.trail = []; } setWalk(!walk); }}>{walk ? 'Stop turning r' : 'Turn r slowly up and down'}</ActionButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={rests.length} label="rest points in the picture at this r" />
          <DemoStat value={good} label="of them hold" />
          <DemoStat value={changes.length ? changes.map((t) => fmt(t.r, 1)).filter((v, i, l) => l.indexOf(v) === i).join(', ') : 'none'} label="r at which something changes, about" />
        </Stats>
        <Callout>
          {me.gone
            ? 'The state has run out of the picture: nothing there held it. Tap the picture to drop it somewhere else.'
            : next && Math.abs(next.r - r) < 0.12
              ? `You are close to a bifurcation. Near r = ${fmt(next.r, 1)} ${next.text}.`
              : `At this r ${rests.length === 0 ? 'the law has no point of rest in the picture' : `${good === 0 ? 'no rest point holds' : good === 1 ? 'one rest point holds' : `${good} rest points hold`}, and the state drifts along the arrows`}. A small change of r only moves things a little. ${next ? 'Something new happens only at the ringed places.' : 'No ringed place is in the picture.'}`}
        </Callout>
        <DemoNote>The ringed places are found by a computer on a fine grid, so their r is rounded. A tiny tremble is added to the state, as in any real thing.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
