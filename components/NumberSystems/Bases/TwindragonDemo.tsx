'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { dragonIndex, dragonPoint, dragonPower, inTwindragon } from '@/lib/number-systems/bases';
import { arrow, arrowKey, Callout, clamp, comma, fade, INK, Key, label, LabeledSlider, Legend, paste, picture, PlayButtons, sgn, SMALL, Stage, useSimLoop } from '../shared/kit';

type Paint = 'length' | 'age' | 'low';
const TOP = 14;
const HUES: [number, number, number][] = [[34, 211, 238], [251, 191, 36], [232, 121, 249], [163, 230, 53], [167, 139, 250], [251, 113, 133], [56, 189, 248], [253, 224, 71]];
/** The cells of all numbers with up to `levels` digits, found once. */
const ALL = (() => {
  let made: { x: Int16Array; y: Int16Array } | null = null;
  return () => {
    if (!made) {
      made = { x: new Int16Array(2 ** TOP), y: new Int16Array(2 ** TOP) };
      for (let k = 0; k < 2 ** TOP; k++) { const [a, b] = dragonPoint(k); made.x[k] = a; made.y[k] = b; }
    }
    return made;
  };
})();
function bounds(count: number) {
  const { x, y } = ALL();
  let [x0, x1, y0, y1] = [0, 0, 0, 0];
  for (let k = 0; k < count; k++) { x0 = Math.min(x0, x[k]); x1 = Math.max(x1, x[k]); y0 = Math.min(y0, y[k]); y1 = Math.max(y1, y[k]); }
  return { x0: x0 - 1, x1: x1 + 1, y0: y0 - 1, y1: y1 + 1 };
}
const name = (a: number, b: number) => (b === 0 ? sgn(a) : `${a ? `${sgn(a)} ${b < 0 ? '−' : '+'} ` : b < 0 ? '−' : ''}${Math.abs(b) === 1 ? '' : Math.abs(b)}i`);
export function TwindragonDemo() {
  const [count, setCount] = useState(1024);
  const [paint, setPaint] = useState<Paint>('length');
  const [cell, setCell] = useState<[number, number]>([-4, 3]);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLCanvasElement>(null);
  const live = useRef(1024);
  useSimLoop((dt) => {
    live.current = Math.min(2 ** TOP, live.current * Math.exp(0.55 * dt) + 5 * dt);
    setCount(Math.floor(live.current));
    if (live.current >= 2 ** TOP) setRunning(false);
  }, running, box);
  const level = Math.ceil(Math.log2(Math.max(2, count)));
  const frame = useMemo(() => bounds(2 ** level), [level]);
  const [cols, rows] = [frame.x1 - frame.x0 + 1, frame.y1 - frame.y0 + 1];
  const image = useMemo(() => picture(cols, rows, (d) => {
    const { x, y } = ALL();
    for (let k = 0; k < count; k++) {
      const len = k ? Math.floor(Math.log2(k)) + 1 : 0;
      const c = paint === 'length' ? HUES[len % HUES.length] : paint === 'low' ? HUES[k % 4] : (() => { const t = k / count; return [Math.round(34 + 200 * t), Math.round(211 - 90 * t), Math.round(238 + 10 * t)] as const; })();
      const o = 4 * ((frame.y1 - y[k]) * cols + (x[k] - frame.x0));
      d.set([c[0], c[1], c[2], 255], o);
    }
  }), [cols, rows, count, paint, frame]);
  const fit = (w: number, h: number) => { const u = Math.min((w - 16) / cols, (h - 16) / rows); return { u, X: (v: number) => w / 2 + (v - frame.x0 - cols / 2 + 0.5) * u, Y: (v: number) => h / 2 + (frame.y1 - v - rows / 2 + 0.5) * u }; };
  const [a, b] = cell;
  const digits = inTwindragon(cell);
  const index = dragonIndex(cell);
  const reached = index < count;
  const at = (x: number, y: number, w: number, h: number) => { const f = fit(w, h); setCell([clamp(Math.round((x - w / 2) / f.u + frame.x0 + cols / 2 - 0.5), frame.x0, frame.x1), clamp(Math.round(frame.y1 - rows / 2 + 0.5 - (y - h / 2) / f.u), frame.y0, frame.y1)]); };
  const jump = (k: number) => { setRunning(false); live.current = k; setCount(k); };
  return (
    <DemoFrame>
      <Stage
        canvasRef={box}
        height={(w) => Math.min(460, Math.max(320, w * 0.75))}
        label={`The first ${count} rows of 0s and 1s, each drawn as the square of the complex number that it stands for in base i minus 1.`}
        pointer={{ start: (x, y, w, h) => { at(x, y, w, h); return true; }, move: (x, y, _s, w, h) => at(x, y, w, h) }}
        onKeyDown={(e) => { const d = arrowKey(e); if (d) setCell([clamp(a + d[0], frame.x0, frame.x1), clamp(b + d[1], frame.y0, frame.y1)]); }}
        draw={(ctx, w, h) => {
          const f = fit(w, h);
          paste(ctx, image, f.X(frame.x0) - f.u / 2, f.Y(frame.y1) - f.u / 2, cols * f.u, rows * f.u);
          ctx.strokeStyle = INK.background;
          if (f.u > 9) { const { x, y } = ALL(); ctx.lineWidth = 1; for (let k = 0; k < count; k++) ctx.strokeRect(f.X(x[k]) - f.u / 2, f.Y(y[k]) - f.u / 2, f.u, f.u); }
          let p: [number, number] = [0, 0];
          digits.digits.forEach((d, i) => {
            if (!d) return;
            const s = dragonPower(digits.places[i]);
            const q: [number, number] = [p[0] + s[0], p[1] + s[1]];
            arrow(ctx, f.X(p[0]), f.Y(p[1]), f.X(q[0]), f.Y(q[1]), '#0a0a1a', 5, 9);
            arrow(ctx, f.X(p[0]), f.Y(p[1]), f.X(q[0]), f.Y(q[1]), INK.exact, 2.2, 8);
            p = q;
          });
          const s = Math.max(8, f.u);
          ctx.strokeStyle = INK.exact;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(f.X(a) - s / 2, f.Y(b) - s / 2, s, s);
          ctx.fillStyle = 'rgba(10, 10, 26, 0.75)';
          ctx.fillRect(4, 4, 150, 20);
          label(ctx, `${comma(count)} numbers drawn`, 10, 14, INK.text, 'left', SMALL);
        }}
      />
      <Legend>
        <Key colour={INK.exact}>the number you picked, and the steps that lead to it</Key>
        <Key colour={fade(INK.one, 0.9)}>{paint === 'length' ? 'a new colour for each further digit' : paint === 'age' ? 'cyan first, pink last' : 'a colour for each choice of the last two digits'}</Key>
      </Legend>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => { if (live.current >= 2 ** TOP) jump(1); setRunning(!running); }} onReset={() => jump(1)} resetLabel="Start from one">
          <ActionButton onClick={() => jump(2 ** Math.min(TOP, level + (count === 2 ** level ? 1 : 0)))} disabled={count >= 2 ** TOP}>{count === 2 ** level ? 'One more digit' : 'Finish this size'}</ActionButton>
        </PlayButtons>
        <LabeledSlider label="How many numbers" value={count} min={1} max={2 ** TOP} displayValue={comma(count)} onValueChange={jump} />
        <OptionGroup aria-label="Colours" value={paint} onValueChange={setPaint} options={[{ value: 'length' as Paint, label: 'Colour by length' }, { value: 'age' as Paint, label: 'By order' }, { value: 'low' as Paint, label: 'By last two digits' }]} />
        <Callout>
          <strong>{name(a, b)} is <span className="break-all font-mono">{digits.digits.join('')}</span></strong> in base i − 1. Read as an ordinary binary number, that row is {comma(index)}, {reached ? 'so this square has been filled already.' : 'so this square is still waiting for its turn.'} Every square of the plane gets its turn, and none gets two.
        </Callout>
        <DemoNote>Tap the picture to read off a number. All rows with at most k digits together fill 2<sup>k</sup> squares, and two copies of one size, one of them moved over, make the next. The outline comes closer and closer to a fractal called the twindragon. The demo stops at {TOP} digits.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
