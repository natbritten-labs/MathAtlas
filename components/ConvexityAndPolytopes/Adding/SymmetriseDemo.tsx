'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { area, centroid, perimeter, regular, rotate, shift, stretch, symmetrise, type P2 } from '@/lib/polytopes/flat';
import { Callout, chart, fmt, frame2, INK, Key, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, polygon, Stage, useGlide, useSimLoop, type Frame2 } from '../shared/kit';

const norm1 = (p: P2[]) => {
  const c = centroid(p);
  return stretch(shift(p, [-c[0], -c[1]]), Math.sqrt(1.2 / Math.abs(area(p))));
};
const SHAPES = {
  splash: { name: 'Splash', shape: norm1(Array.from({ length: 72 }, (_, i) => {
    const a = (2 * Math.PI * i) / 72;
    const r = 1 + 0.42 * Math.cos(5 * a + 0.6) + 0.16 * Math.sin(3 * a);
    return [r * Math.cos(a), r * Math.sin(a)];
  })) },
  bar: { name: 'Bar', shape: norm1([[-3, -0.4], [3, -0.4], [3, 0.4], [-3, 0.4]]) },
  ell: { name: 'L', shape: norm1([[0, 0], [2, 0], [2, 0.6], [0.6, 0.6], [0.6, 2], [0, 2]]) },
  star: { name: 'Star', shape: norm1(regular(10, 1, Math.PI / 2).map(([x, y], i): P2 => (i % 2 ? [0.4 * x, 0.4 * y] : [x, y]))) },
  square: { name: 'Square', shape: norm1(regular(4, 1, Math.PI / 4)) },
};
type Name = keyof typeof SHAPES;
const REACH = 1.45;
/** Thin strips across a direction: where each piece of a chord is now, and where it has to go. */
function strips(p: readonly P2[], angle: number, count: number): { x: number; pieces: [number, number, number][] }[] {
  const q = rotate(p, -angle);
  const xs = q.map(([x]) => x);
  const [lo, hi] = [Math.min(...xs), Math.max(...xs)];
  return Array.from({ length: count }, (_, k) => {
    const x = lo + ((k + 0.5) * (hi - lo)) / count;
    const ys: number[] = [];
    q.forEach(([ax, ay], i) => {
      const [bx, by] = q[(i + 1) % q.length];
      if (ax > x !== bx > x) ys.push(ay + ((x - ax) / (bx - ax)) * (by - ay));
    });
    ys.sort((a, b) => a - b);
    let total = 0;
    for (let i = 0; i + 1 < ys.length; i += 2) total += ys[i + 1] - ys[i];
    let to = -total / 2;
    const pieces: [number, number, number][] = [];
    for (let i = 0; i + 1 < ys.length; i += 2) {
      pieces.push([ys[i], ys[i + 1], to - ys[i]]);
      to += ys[i + 1] - ys[i];
    }
    return { x, pieces };
  });
}
const GOLDEN = 137.508;
/** Slide the strips of a shape until each is centred on a line. The area stays, the border shrinks, and a disc appears. */
export function SymmetriseDemo() {
  const [name, setName] = useState<Name>('splash');
  const [shape, setShape] = useState<P2[]>(SHAPES.splash.shape);
  const [turn, setTurn] = useState(25);
  const [before, setBefore] = useState<number[]>([perimeter(SHAPES.splash.shape)]);
  const [auto, setAuto] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const slide = useGlide(0, 0.8);
  const angle = (turn * Math.PI) / 180;
  const count = 90;
  const cut = useMemo(() => strips(shape, angle, count), [shape, angle]);
  const xs = cut.map((s) => s.x);
  const wide = (xs[count - 1] - xs[0]) / (count - 1);
  const best = 2 * Math.sqrt(Math.PI * area(shape));
  const way = perimeter(shape);
  const restart = (k: Name) => {
    setAuto(false);
    setName(k);
    slide.set(0);
    setShape(SHAPES[k].shape);
    setBefore([perimeter(SHAPES[k].shape)]);
  };
  const finish = (nextTurn: number) => {
    const next = symmetrise(shape, angle);
    setShape(next);
    setBefore((b) => [...b, perimeter(next)].slice(-41));
    slide.set(0);
    setTurn(nextTurn);
  };
  const nextTurn = Math.round((turn + GOLDEN) % 180);
  // Playing: slide, take the new shape, turn, and so on.
  const pause = useRef(0);
  useSimLoop((dt) => {
    pause.current += dt;
    if (pause.current < 1.1) return;
    pause.current = 0;
    finish(nextTurn);
    if (before.length > 24) setAuto(false);
    else slide.go(1);
  }, auto, box);
  const rounds = before.length - 1;
  const excess = way / best - 1;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Every strip slides to the middle of the teal line" tone={INK.cut}>
            <Stage
              label="A shape cut into strips that slide"
              height={(w) => Math.min(430, Math.max(300, w * 0.9))}
              draw={(ctx, w, h) => {
                const f: Frame2 = frame2(w, h, REACH);
                const r = Math.sqrt(area(shape) / Math.PI);
                ctx.save();
                ctx.translate(f.X(0), f.Y(0));
                ctx.rotate(-angle);
                ctx.fillStyle = INK.shape;
                ctx.globalAlpha = 0.72;
                for (const s of cut) for (const [a, b, go] of s.pieces) {
                  const d = slide.now * go;
                  ctx.fillRect((s.x - wide / 2) * f.k, -(b + d) * f.k, wide * f.k + (slide.now === 0 ? 0.6 : -0.6), (b - a) * f.k);
                }
                ctx.globalAlpha = 1;
                line(ctx, -REACH * 1.4 * f.k, 0, REACH * 1.4 * f.k, 0, INK.cut, 2);
                ctx.restore();
                if (slide.now === 0) polygon(ctx, f, shape, null, INK.shape, 2);
                polygon(ctx, f, regular(80, r), null, INK.law, 1.4, [5, 5]);
              }}
            />
          </Panel>
          <Panel title="Way round the shape" tone={INK.shape}>
            <Stage
              label="The perimeter after each round of sliding"
              height={(w) => Math.min(430, Math.max(220, w * 0.65))}
              draw={(ctx, w, h) => {
                const y1 = Math.ceil(Math.max(...before) + 0.3);
                const c = chart(ctx, w, h, { x: [0, Math.max(10, rounds)], y: [3, y1], xTicks: rounds > 20 ? [0, 10, 20, 30, 40].filter((v) => v <= rounds) : [0, 5, 10, 15, 20].filter((v) => v <= Math.max(10, rounds)), yTicks: Array.from({ length: y1 - 2 }, (_, i) => 3 + i).filter((v) => y1 < 9 || v % 2 === 0), yName: 'perimeter', xName: 'rounds' });
                c.level(best, INK.law, [6, 5]);
                c.curve(before.map((v, i): [number, number] => [i, v]), INK.shape, 2.2);
                before.forEach((v, i) => c.dot(i, v, INK.shape, 3.5));
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Shape" value={name} onValueChange={restart} options={(Object.keys(SHAPES) as Name[]).map((k) => ({ value: k, label: SHAPES[k].name }))} />
        <LabeledSlider label="Turn the teal line" value={turn} min={0} max={179} displayValue={`${turn}°`} onValueChange={(v) => { setAuto(false); if (slide.now === 1) { const n = symmetrise(shape, angle); setShape(n); setBefore((b) => [...b, perimeter(n)].slice(-41)); } slide.set(0); setTurn(v); }} />
        <PlayButtons running={auto} onToggle={() => { pause.current = 0; if (!auto && slide.now === 0) slide.go(1); setAuto(!auto); }}>
          <ActionButton disabled={auto || slide.moving} onClick={() => (slide.now === 0 ? slide.go(1) : finish(nextTurn))}>{slide.now === 0 ? 'Slide the strips' : 'Turn the line'}</ActionButton>
          <ActionButton onClick={() => restart(name)}>Reset</ActionButton>
        </PlayButtons>
        <Legend>
          <Key colour={INK.shape}>the shape, in strips</Key>
          <Key colour={INK.cut}>the line they centre on</Key>
          <Key colour={INK.law} dashed>the disc of the same area, and its perimeter</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(area(shape), 3)} label="area, always" />
          <DemoStat value={fmt(way, 3)} label="perimeter" />
          <DemoStat value={fmt(best, 3)} label="perimeter of the disc" />
        </div>
        <Callout>
          {rounds === 0
            ? 'Sliding a strip does not change its area, so the whole keeps its area. The border gets shorter, or at worst stays as it was.'
            : excess < 0.004
              ? `After ${rounds} rounds the shape is within ${fmt(100 * excess, 2)}% of the disc’s perimeter. Keep turning the line like this, and every start leads towards the disc.`
              : `${rounds === 1 ? 'One round' : `${rounds} rounds`} done. The perimeter is ${fmt(100 * excess, 1)}% above the disc’s. Turn the line and slide again.`}
        </Callout>
        <DemoNote>The picture shows 90 strips. The new outline is worked out from all the corners; when there are more than 240, the ones that matter least are left out and the area is put right.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
