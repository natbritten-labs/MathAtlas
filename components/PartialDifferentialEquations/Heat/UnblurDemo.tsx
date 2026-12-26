'use client';

import { useMemo, useState } from 'react';
import { blur, growthBack, rounded, waysBack } from '@/lib/pdes/heat';
import { EMBER } from '../shared/colours';
import { HELLO, inked, type Stroke } from '../shared/strokes';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, label, LabeledSlider, paintGrid, Panel, Row, sci, Scale, Sliders, Stage, Stats } from '../shared/kit';

const N = 128;
/** A message melts away. What can be brought back depends on how exactly the blur was measured. */
export function UnblurDemo() {
  const [strokes, setStrokes] = useState<Stroke[]>(HELLO);
  const [t, setT] = useState(4);
  const [digits, setDigits] = useState(4);
  const [keep, setKeep] = useState(16);
  const time = t * 1e-4;
  const message = useMemo(() => inked(strokes, N, 0.035), [strokes]);
  const melted = useMemo(() => rounded(blur(message, N, time), digits), [message, time, digits]);
  const back = useMemo(() => blur(melted, N, -time, keep), [melted, time, keep]);
  const miss = useMemo(() => Math.sqrt(back.reduce((s, v, i) => s + (v - message[i]) ** 2, 0) / (N * N)), [back, message]);
  const limit = waysBack(digits, time);
  const wild = back.reduce((s, v) => Math.max(s, Math.abs(v)), 0);
  const show = (ctx: CanvasRenderingContext2D, w: number, h: number, p: Float64Array) => paintGrid(ctx, N, N, (i) => 0.06 + 0.86 * clamp(p[i], -0.06, 1.1), EMBER, { x: 0, y: 0, w, h });
  return (
    <DemoFrame>
      <div className="grid gap-px bg-border sm:grid-cols-3">
        <Panel title="1. Your message, in heat: draw on it" tone={INK.text}>
          <Stage<{ line: [number, number][] }>
            label="A plate to write on with heat"
            height={(w) => w}
            pointer={{
              start: (x, y, w, h) => {
                const line: [number, number][] = [[x / w, y / h]];
                setStrokes((s) => [...s.slice(-60), line]);
                return { line };
              },
              move: (x, y, s, w, h) => {
                s.line = [...s.line, [x / w, y / h]];
                setStrokes((all) => [...all.slice(0, -1), s.line]);
              },
            }}
            draw={(ctx, w, h) => {
              show(ctx, w, h, message);
              if (!strokes.length) label(ctx, 'write something', w / 2, h / 2, INK.dim, 'center');
            }}
          />
        </Panel>
        <Panel title={`2. A little later, measured to ${digits} decimals`} tone={INK.text}>
          <Stage label="The message after it has spread" height={(w) => w} draw={(ctx, w, h) => show(ctx, w, h, melted)} />
        </Panel>
        <Panel title="3. The second picture, run backwards" tone={INK.text}>
          <Stage label="The message as it is brought back" height={(w) => w} draw={(ctx, w, h) => show(ctx, w, h, back)} />
        </Panel>
      </div>
      <DemoControls>
        <Row>
          <Scale colours={EMBER} from="cold" to="hot" />
          <ActionButton onClick={() => setStrokes([])}>Wipe</ActionButton>
          <ActionButton onClick={() => setStrokes(HELLO)}>First message</ActionButton>
          <ActionButton primary onClick={() => setKeep(clamp(Math.floor(limit), 1, 64))}>Best cut-off for this blur</ActionButton>
        </Row>
        <Sliders>
          <LabeledSlider label="How long it melts" value={t} min={0.5} max={20} step={0.5} displayValue={`${fmt(100 * Math.sqrt(2 * time), 1)}% of the width`} onValueChange={setT} />
          <LabeledSlider label="Decimals in the measurement" value={digits} min={1} max={14} step={1} onValueChange={setDigits} />
          <LabeledSlider label="Finest ripples to bring back" value={keep} min={1} max={64} step={1} displayValue={`${keep} across`} onValueChange={setKeep} />
        </Sliders>
        <Stats>
          <DemoStat value={sci(growthBack(keep, time), 1)} label="factor by which the finest ripple is enlarged" />
          <DemoStat value={fmt(Math.min(64, limit), 0)} label="ripples across that these decimals can carry" />
          <DemoStat value={wild > 100 ? 'enormous' : fmt(miss, 2)} label="average error of picture 3" alarming={keep > limit * 1.08} />
        </Stats>
        <Callout tone={keep > limit * 1.08 ? 'rose' : undefined}>
          {keep > limit * 1.08
            ? `Ripples finer than about ${fmt(limit, 0)} across have shrunk below the last decimal. What stands there is rounding error, and running backwards enlarges it until it drowns the message.`
            : keep < 0.75 * limit && limit < 80
              ? 'The picture is calm but soft. These decimals still hold finer ripples: raise the cut-off.'
              : 'This is about the best that anyone can do with these numbers. For finer letters you need more decimals, and each further decimal buys less than the one before.'}
        </Callout>
        <DemoNote>Nothing is iterated here: the heat equation shrinks a ripple with k waves across by exactly exp(−4π<sup>2</sup>k<sup>2</sup>t), and the way back divides by the same factor. The plate wraps round at its edges.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
