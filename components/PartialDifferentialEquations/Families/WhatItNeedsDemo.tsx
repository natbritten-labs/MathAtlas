'use client';

import { useMemo, useState } from 'react';
import { between, march, worstDivision, type Law } from '@/lib/pdes/families';
import { SWING } from '../shared/colours';
import { CurvePad } from '../shared/CurvePad';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, paintGrid, Panel, Row, Scale, sci, Sliders, Stage, Stats } from '../shared/kit';

const N = 128;
const ROWS = 90;
const wrap = (f: (a: number) => number) => Float64Array.from({ length: N }, (_, i) => f((2 * Math.PI * i) / N));
const BOTTOM = wrap((a) => 0.55 * Math.exp(-3 * (1 - Math.cos(a - 2))) - 0.4 * Math.exp(-6 * (1 - Math.cos(a - 4.4))));
const TOP = wrap((a) => 0.4 * Math.sin(2 * a));
/** The same data, given to three kinds of equation. Each kind has its own idea of enough. */
export function WhatItNeedsDemo() {
  const [law, setLaw] = useState<Law>('laplace');
  const [data, setData] = useState<'one' | 'both'>('one');
  const [bottom, setBottom] = useState(BOTTOM);
  const [top, setTop] = useState(TOP);
  const [far, setFar] = useState(2);
  const [error, setError] = useState(3);
  const [fine, setFine] = useState(12);
  const slip = 10 ** -error;
  const { rows, off } = useMemo(() => {
    const solve = (f: Float64Array) => (data === 'one' ? march(f, law, ROWS, far, fine) : between(f, top, law, ROWS, far, fine));
    const rows = solve(bottom);
    const other = solve(bottom.map((v, i) => v + slip * Math.sin((2 * Math.PI * fine * i) / N + 0.4)));
    let off = 0;
    rows.forEach((r, k) => r.forEach((v, i) => (off = Math.max(off, Math.abs(v - other[k][i])))));
    return { rows: other, off };
  }, [law, data, bottom, top, far, fine, slip]);
  const grows = off / slip;
  const missed = data === 'both' && law === 'heat' ? Math.max(...rows[ROWS - 1].map((v, i) => Math.abs(v - top[i]))) : 0;
  const bad = grows > 50 || missed > 0.05;
  const text: Record<Law, Record<'one' | 'both', string>> = {
    laplace: {
      one: 'Laplace’s equation cannot be marched away from one side. A ripple in the data grows like e^{ky}, so an error in the third decimal soon covers the picture, and finer ripples are worse.',
      both: 'With one value given all along the edge, Laplace’s equation is at peace: exactly one answer, and an error at the edge stays as small as it was.',
    },
    wave: {
      one: 'Waves are happy with the start alone, here with the height drawn and the speed zero. An error keeps its size for ever.',
      both: grows > 50
        ? 'Waves asked to begin and end as you wish run into trouble: some ripple fits almost a whole number of times between start and end. Its answer is divided by nearly zero. Move the end a little and another ripple takes its place.'
        : 'It looks harmless for this moment and these ripples. Move the end, or let finer ripples in, and it will blow up: there are endless ripples, and some come as close to trouble as you like.',
    },
    heat: {
      one: 'Heat is content with the start alone, and even forgives errors: they shrink.',
      both: `Heat does not listen to your wish for the end. The start has already settled what happens there, and it misses your curve by ${fmt(missed, 2)}.`,
    },
  };
  return (
    <DemoFrame>
      {data === 'both' && <CurvePad label="Values wished for at the top" values={top} onChange={setTop} colour={INK.other} axes={{ x: [0, 1], y: [-1, 1], left: 0, right: 0, top: 22, bottom: 6, yTicks: [0], yName: 'top edge: draw what you want there' }} height={() => 100} />}
      <Panel title={law === 'laplace' ? 'The answer: place across, second place upwards' : 'The answer: place across, time upwards'}>
        <Stage
          label={`Solution of the ${law} equation${bad ? ', which has gone wrong' : ''}`}
          height={(w) => clamp(w * 0.4, 200, 320)}
          draw={(ctx, w, h) => paintGrid(ctx, N, ROWS, (_, x, y) => 0.5 + 0.5 * clamp(rows[ROWS - 1 - y][x], -1, 1), SWING, { x: 0, y: 0, w, h })}
        />
      </Panel>
      <CurvePad label="Values at the bottom" values={bottom} onChange={setBottom} axes={{ x: [0, 1], y: [-1, 1], left: 0, right: 0, top: 22, bottom: 6, yTicks: [0], yName: 'bottom edge: draw on it' }} height={() => 110} />
      <DemoControls>
        <Row>
          <OptionGroup aria-label="Equation" options={[{ value: 'laplace', label: 'Laplace' }, { value: 'heat', label: 'Heat' }, { value: 'wave', label: 'Waves' }]} value={law} onValueChange={setLaw} />
          <OptionGroup aria-label="What is given" options={[{ value: 'one', label: 'Only the bottom' }, { value: 'both', label: 'Bottom and top' }]} value={data} onValueChange={setData} />
        </Row>
        <Legend>
          <Scale colours={SWING} from="below −1" to="above 1" />
          <Key colour={INK.start}>given at the bottom</Key>
          {data === 'both' && <Key colour={INK.other}>wished for at the top</Key>}
        </Legend>
        <Sliders>
          <LabeledSlider label="Error in the drawing at the bottom" value={error} min={1} max={9} step={1} displayValue={fmt(slip, error)} onValueChange={setError} />
          <LabeledSlider label="Finest ripples in the data" value={fine} min={2} max={40} step={1} displayValue={`${fine} across`} onValueChange={setFine} />
          <LabeledSlider label="Distance from bottom to top" value={far} min={0.5} max={6} step={0.05} displayValue={fmt(far, 2)} onValueChange={setFar} />
        </Sliders>
        <ActionButton onClick={() => { setBottom(BOTTOM); setTop(TOP); }}>First curves</ActionButton>
        <Stats>
          <DemoStat value={grows > 1e5 ? sci(grows, 0) : fmt(grows, grows < 10 ? 2 : 0)} label="how many times the error has grown, at worst" alarming={grows > 50} />
          <DemoStat value={bad ? 'no' : law === 'wave' && data === 'both' ? 'not in general' : 'yes'} label="a fair question?" alarming={bad} />
          {law === 'wave' && data === 'both' && <DemoStat value={fmt(worstDivision(far, fine), 0)} label="largest factor among these ripples" />}
        </Stats>
        <Callout tone={bad ? 'rose' : undefined}>{text[law][data]}</Callout>
        <DemoNote>The strip is closed into a ring from side to side. Each ripple is treated exactly, up to the finest one allowed. Where only the bottom is given for waves and for Laplace, the slope upwards is zero there.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
