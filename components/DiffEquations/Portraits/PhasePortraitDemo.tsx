'use client';

import { useMemo, useRef, useState } from 'react';
import { rivals } from '@/lib/diff-equations/flows';
import { natureOf, pathFrom, type Box, type Kind } from '@/lib/diff-equations/plane';
import { Flow } from '../shared/flow';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, fmt, Grip, INK, KeepPair, Key, LabeledSlider, layout, Legend, PlayButtons, restMark, RestKeys, Row, Stage, ToggleButton, useRunning, useSimLoop, type Axes } from '../shared/kit';

const TOP = 1.3;
const VIEW: Box = { x0: 0, x1: TOP, y0: 0, y1: TOP };
const AXES: Axes = { x: [0, TOP], y: [0, TOP], xTicks: [0, 0.5, 1], yTicks: [0, 0.5, 1], xName: 'red squirrels', yName: 'grey squirrels', left: 32, right: 10, top: 22, bottom: 36 };
const GROW = 0.8;
/** Two species that live on the same food: who stays can depend on who was there first. */
export function PhasePortraitDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(1.6);
  const [q, setQ] = useState(1.4);
  const [at, setAt] = useState<[number, number]>([0.25, 0.14]);
  const [lines, setLines] = useState(true);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(1700);
  useSimLoop(() => tick((v) => (v + 1) % 1e6), running, box);
  const law = useMemo(() => rivals(p, q, GROW), [p, q]);
  const both = 1 - p * q !== 0 ? [(1 - p) / (1 - p * q), (1 - q) / (1 - p * q)] : [-1, -1];
  const meet = both[0] > 1e-6 && both[1] > 1e-6;
  const kind = (x: number, y: number): Kind => natureOf([1 - 2 * x - p * y, -p * x, -GROW * q * y, GROW * (1 - 2 * y - q * x)]).kind;
  const rests: [number, number][] = [[0, 0], [1, 0], [0, 1], ...(meet ? [[both[0], both[1]] as [number, number]] : [])];
  // The border between the two basins: the paths that run into the saddle, followed backwards.
  const border = useMemo(() => {
    if (!(p > 1 && q > 1)) return null;
    const [x, y] = [(1 - p) / (1 - p * q), (1 - q) / (1 - p * q)];
    const [a, b, c, d] = [-x, -p * x, -GROW * q * y, -GROW * y];
    const low = (a + d) / 2 - Math.sqrt(((a - d) / 2) ** 2 + b * c);
    const v = [b, low - a];
    const s = 1e-4 / Math.hypot(v[0], v[1]);
    const back = (u: number, w: number): readonly [number, number] => { const [f, g] = law(u, w); return [-f, -g]; };
    const one = pathFrom(back, x + s * v[0], y + s * v[1], 80, VIEW, 5000);
    const two = pathFrom(back, x - s * v[0], y - s * v[1], 80, VIEW, 5000);
    // From the origin outwards.
    return one.at(-1)![0] < two.at(-1)![0] ? [...one.reverse(), ...two] : [...two.reverse(), ...one];
  }, [law, p, q]);
  const [x, y] = at;
  const path = useMemo(() => pathFrom(law, x, y, 200, VIEW, 9000), [law, x, y]);
  const end = path.at(-1)!;
  const winner = Math.hypot(end[0] - 1, end[1]) < 0.03 ? 'red' : Math.hypot(end[0], end[1] - 1) < 0.03 ? 'grey' : meet && Math.hypot(end[0] - both[0], end[1] - both[1]) < 0.03 ? 'both' : 'open';
  const set = (a: number, b: number) => setAt([clamp(a, 0.005, TOP), clamp(b, 0.005, TOP)]);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Phase portrait of two competing species"
          height={(w) => Math.min(w - 42 + 58, 540)}
          pointer={{ start: (px, py, w, h) => { const l = layout(w, h, AXES); set(l.atX(px), l.atY(py)); return {}; }, move: (px, py, _s, w, h) => { const l = layout(w, h, AXES); set(l.atX(px), l.atY(py)); } }}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, AXES);
            if (border) {
              c.inside(() => {
                ctx.fillStyle = 'rgba(192, 132, 252, 0.10)';
                ctx.fillRect(c.left, c.top, c.right - c.left, c.bottom - c.top);
                ctx.fillStyle = 'rgba(251, 146, 60, 0.20)';
                ctx.beginPath();
                ctx.moveTo(c.X(0), c.Y(0));
                border.forEach(([a, b]) => ctx.lineTo(c.X(a), c.Y(b)));
                const out = border.at(-1)!;
                if (out[1] > out[0]) ctx.lineTo(c.X(TOP * 2), c.Y(TOP * 2));
                ctx.lineTo(c.X(TOP * 2), c.Y(0));
                ctx.fill();
              });
            }
            flow.current!.show(`${p}|${q}|${w}`, law, VIEW);
            flow.current!.draw(ctx, c, law, VIEW, running);
            if (lines) {
              c.curve([[1, 0], [0, 1 / Math.max(p, 1e-6)]], '#fb923c', 1.8, [7, 5]);
              c.curve([[0, 1], [1 / Math.max(q, 1e-6), 0]], INK.other, 1.8, [7, 5]);
            }
            if (border) c.curve(border, INK.exact, 2.2);
            c.curve(path, INK.path, 3);
            c.inside(() => rests.forEach(([a, b]) => restMark(ctx, c.X(a), c.Y(b), kind(a, b), 7)));
          }}
          overlay={(w, h) => {
            const l = layout(w, h, AXES);
            return <Grip x={l.X(x)} y={l.Y(y)} colour={INK.start} name="First numbers" value={`${fmt(x, 2)} red, ${fmt(y, 2)} grey`} onMove={(a, b) => set(l.atX(a), l.atY(b))} onNudge={(a, b) => set(x + 0.02 * a, y + 0.02 * b)} />;
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>what happens from your start</Key>
          <RestKeys centre={false} />
          {lines && <Key colour="#fb923c" dashed>red numbers stand still</Key>}
          {lines && <Key colour={INK.other} dashed>grey numbers stand still</Key>}
          {border && <Key colour={INK.exact}>the watershed</Key>}
        </Legend>
        <LabeledSlider label="How much a grey one takes from the red" value={p} min={0.2} max={2.5} step={0.05} displayValue={fmt(p, 2)} onValueChange={setP} />
        <LabeledSlider label="How much a red one takes from the grey" value={q} min={0.2} max={2.5} step={0.05} displayValue={fmt(q, 2)} onValueChange={setQ} />
        <KeepPair name="first numbers" x={[0, TOP]} y={[0, TOP]} value={at} onRestore={setAt} />
        <Row>
          <ActionButton onClick={() => { setP(1.6); setQ(1.4); }}>Fierce rivals</ActionButton>
          <ActionButton onClick={() => { setP(0.6); setQ(0.5); }}>Good neighbours</ActionButton>
          <ActionButton onClick={() => { setP(1.6); setQ(0.6); setAt([0.95, 0.02]); }}>A few newcomers</ActionButton>
        </Row>
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ToggleButton pressed={lines} onPressedChange={setLines}>Lines of no change</ToggleButton>
        </PlayButtons>
        <Callout>
          {p === 1 || q === 1
            ? 'You are exactly on a border between two kinds of portrait, where the smallest change decides. Real species never sit just there.'
            : p > 1 && q > 1
              ? `Each species harms the other more than itself, so they cannot share the place for long. ${winner === 'red' ? 'From your start the red ones win.' : winner === 'grey' ? 'From your start the grey ones win.' : 'Your start lies so close to the watershed that the outcome is still open.'} The white line is the watershed: a start a hair to its other side ends the other way.`
              : p < 1 && q < 1
                ? `Each species holds itself back more than it does the other. From any start with both present they end up side by side, ${fmt(both[0], 2)} of the red and ${fmt(both[1], 2)} of the grey, measured by what each would reach alone.`
                : p > 1
                  ? 'The grey ones harm the red more than themselves, and the red cannot pay them back. Even a handful of grey newcomers takes over in the end, however many red ones there are.'
                  : 'The red ones harm the grey more than themselves, and the grey cannot pay them back. The red ones take over from every start with both present.'}
        </Callout>
        <DemoNote>x′ = x(1 − x − py), y′ = {GROW} y(1 − y − qx). The names are only for fun. In Britain grey squirrels did replace most of the red ones, but a virus carried by the grey ones had a large part in it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
