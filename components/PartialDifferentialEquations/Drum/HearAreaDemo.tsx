'use client';

import { useMemo, useState } from 'react';
import { hearShape, lowestOfRound, makeDrum, SHAPES, SPACING, weyl } from '@/lib/pdes/drums';
import { area, outline, perimeter, type P2 } from '@/lib/pdes/mesh';
import { ShapePad } from '../shared/ShapePad';
import { Callout, chart, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Pair, Panel, Stage, Stats, ToggleButton, trace } from '../shared/kit';

const COUNT = 60;
/** Fits the shape into a disc of radius 1.5 and nothing else. */
const ellipse = (s: number): P2[] => outline(Array.from({ length: 160 }, (_, i) => [Math.sqrt(s) * 0.95 * Math.cos((i * Math.PI) / 80), (0.95 / Math.sqrt(s)) * Math.sin((i * Math.PI) / 80)] as P2), SPACING) as P2[];
/** Counting notes gives away the area of a drum and the length of its rim. */
export function HearAreaDemo() {
  const [shape, setShape] = useState<P2[]>(() => SHAPES.find((s) => s.id === 'star')!.shape(SPACING));
  const [name, setName] = useState('star');
  const [used, setUsed] = useState(40);
  const [reveal, setReveal] = useState(false);
  const [stretch, setStretch] = useState(1);
  const drum = useMemo(() => makeDrum(shape, COUNT), [shape]);
  const heard = hearShape(drum.values.slice(0, used));
  const [size, rim] = [area(shape), perimeter(shape)];
  const top = drum.values[COUNT - 1];
  const show = (s: P2[], id: string) => {
    setShape(s);
    setName(id);
  };
  const lowest = drum.values[0] / lowestOfRound(size);
  return (
    <DemoFrame>
      <Pair>
        <Panel title={reveal ? 'The drum: draw another if you like' : 'The drum is hidden. Only its notes are known.'}>
          {reveal ? (
            <ShapePad name="The drum" shape={shape} onShape={(s) => show(s, '')} spacing={SPACING} height={() => 300} />
          ) : (
            <Stage label="A hidden drum" height={() => 300} draw={(ctx, w, h) => {
              ctx.fillStyle = INK.wall;
              ctx.font = '600 72px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('?', w / 2, h / 2);
            }} />
          )}
        </Panel>
        <Panel title="How many notes lie below each frequency squared">
          <Stage
            label="A staircase of notes and the curve that fits it"
            height={() => 300}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, top], y: [0, COUNT], xTicks: [0, 100, 200, 300, 400, 600, 800].filter((v) => v < top), yTicks: [0, 20, 40, 60], xName: 'frequency squared', yName: 'number of notes' });
              c.curve(drum.values.flatMap((v, i) => [[v, i], [v, i + 1]] as const), INK.now, 2.2);
              c.curve(trace((v) => weyl(heard.area, 0, v), 0, top), INK.wall, 1.4, [3, 5]);
              c.curve(trace((v) => weyl(heard.area, heard.rim, v), 0, top), INK.other, 2, [7, 4]);
              c.upright(drum.values[used - 1], INK.start);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.now}>notes, counted</Key>
          <Key colour={INK.other} dashed>best fit with area and rim</Key>
          <Key colour={INK.wall} dashed>its area term alone</Key>
          <Key colour={INK.start} dashed>last note used</Key>
        </Legend>
        <ToggleButton aria-label="Show the drum" pressed={reveal} onPressedChange={setReveal}>Show the drum</ToggleButton>
        <OptionGroup aria-label="Hidden drum" options={SHAPES.map((s, i) => ({ value: s.id, label: reveal ? s.name : `Drum ${i + 1}` }))} value={name} onValueChange={(id) => show(SHAPES.find((s) => s.id === id)!.shape(SPACING), id)} />
        <LabeledSlider label="Notes you listen to" value={used} min={6} max={COUNT} step={1} onValueChange={setUsed} />
        <LabeledSlider label="Or stretch a circle, keeping its area" value={stretch} min={1} max={2.4} step={0.05} displayValue={`${fmt(stretch, 2)} times`} onValueChange={(v) => { setStretch(v); show(ellipse(v), 'ellipse'); setReveal(true); }} />
        <Stats>
          <DemoStat value={fmt(heard.area, 2)} label="area, heard from the notes" />
          <DemoStat value={reveal ? fmt(size, 2) : '?'} label="true area" />
          <DemoStat value={fmt(heard.rim, 1)} label="length of the rim, heard" />
          <DemoStat value={reveal ? fmt(rim, 1) : '?'} label="true length" />
        </Stats>
        <Callout>
          {name === 'ellipse'
            ? stretch < 1.04
              ? 'A circle. No drum of this area has a lower lowest note. Stretch it and the note can only rise.'
              : `Stretched like this, the lowest note is ${fmt(100 * (Math.sqrt(lowest) - 1), 1)}% higher than that of a circle with the same area.`
            : Math.abs(heard.area / size - 1) < 0.05
              ? `From ${used} notes the area comes out within ${fmt(Math.max(0.1, 100 * Math.abs(heard.area / size - 1)), 1)}% of the truth. The rim is harder: it only bends the curve a little.`
              : 'With so few notes the steps of the staircase are too rough for a good guess. Listen to more.'}
        </Callout>
        <DemoNote>The fit is least squares with area, rim and a constant left free. The notes themselves are right to within about one per cent. The guess is less exact because it rests on a finite number of them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
