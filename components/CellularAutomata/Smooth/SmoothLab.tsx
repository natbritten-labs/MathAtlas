'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { blob, CREATURE, creature, CREATURE_RULE, newSmooth, push, quarterTurns, ring, stamp, weigh, type SmoothRule, type SmoothWorld } from '@/lib/cellular-automata/lenia';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, LabeledSlider, OptionGroup, PlayButtons, Stats, ToggleButton, share, useSimLoop, useStill, useTick, useWide } from '../shared/Kit';
import { cpuEngine, gpuEngine, type SmoothEngine } from '../shared/smoothGpu';
import { paintSmooth } from './colours';

const addCreatures = (s: SmoothWorld, n: number, seed: number) => {
  const random = mulberry(seed);
  // One creature to each strip of the world, so that they do not start on top of one another.
  for (let k = 0; k < n; k++) stamp(s, quarterTurns(creature(), Math.floor(random() * 4)), CREATURE, ((k + 0.5) / n) * s.width, (0.25 + 0.5 * random()) * s.height);
};
type Start = 'creatures' | 'noise' | 'empty';

export function SmoothLab() {
  const wide = useWide();
  const [w, h] = wide ? [240, 136] : [130, 130];
  const [rule, setRule] = useState<SmoothRule>(CREATURE_RULE);
  const [start, setStart] = useState<Start>('creatures');
  const [again, setAgain] = useState(0);
  const [rub, setRub] = useState(false);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const engine = useRef<SmoothEngine>(cpuEngine);
  const [kind, setKind] = useState<SmoothEngine['kind']>('processor');
  const [card, setCard] = useState(true);
  const [able, setAble] = useState(true);
  useEffect(() => {
    if (!card) {
      engine.current = cpuEngine;
      setKind('processor');
      return;
    }
    const e = gpuEngine(() => {
      engine.current = cpuEngine;
      setKind('processor');
      setAble(false);
    });
    if (!e) setAble(false);
    engine.current = e ?? cpuEngine;
    setKind(engine.current.kind);
    return () => {
      e?.close();
      engine.current = cpuEngine;
    };
  }, [card]);
  const tag = [start, again, w].join();
  const make = () => {
    const s = newSmooth(w, h);
    if (start === 'creatures') addCreatures(s, wide ? 4 : 2, 3 + again);
    if (start === 'noise') for (let k = 0; k < (w * h) / 900; k++) {
      const r = mulberry(k * 7 + again * 131 + 2);
      stamp(s, blob(34, k + again * 100 + 1), 34, r() * w, r() * h);
    }
    return { tag, s, steps: 0 };
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  useSimLoop(
    () => {
      const n = engine.current.kind === 'processor' ? 1 : 2;
      engine.current.step(r.s, rule, n);
      r.steps += n;
      redraw();
    },
    running,
    box,
  );
  const mass = weigh(r.s).mass;
  const full = mass / (w * h);
  const curve = useMemo(() => Array.from({ length: 241 }, (_, i): [number, number] => [i * 0.00125, push(i * 0.00125, rule.middle, rule.spread)]), [rule]);
  const rings = useMemo(() => Array.from({ length: 101 }, (_, i): [number, number] => [(i / 100) * rule.radius, ring(i / 100)]), [rule.radius]);
  return (
    <DemoFrame>
      <CellBoard width={w} height={h} read={() => r.s.cells} colours={paintSmooth} smooth redraw={[tick, tag].join()} label="A smooth world. Draw to add matter." boxRef={box} onPaint={(x, y) => {
        for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
          const d = Math.hypot(i, j) / 7;
          if (d >= 1) continue;
          const at = ((y + j + h) % h) * w + ((x + i + w) % w);
          r.s.cells[at] = rub ? r.s.cells[at] * d * d : Math.max(r.s.cells[at], 0.75 * (1 - d * d));
        }
        redraw();
      }} />
      <DemoControls>
        <OptionGroup aria-label="Start from" value={start} onValueChange={(v) => { setStart(v); setAgain(again + 1); }} options={[{ value: 'creatures', label: 'Swimmers' }, { value: 'noise', label: 'Random blobs' }, { value: 'empty', label: 'Empty' }]} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setAgain(again + 1)} resetLabel="Start again">
          <ActionButton onClick={() => { stamp(r.s, creature(), CREATURE, w / 2, h / 2); redraw(); }}>Add a swimmer</ActionButton>
          <ToggleButton pressed={rub} onPressedChange={setRub}>Rub out</ToggleButton>
        </PlayButtons>
        <LabeledSlider label="Middle: the crowding a cell likes best" min={0.05} max={0.3} step={0.001} value={rule.middle} displayValue={rule.middle.toFixed(3)} onValueChange={(middle) => setRule({ ...rule, middle })} />
        <LabeledSlider label="Spread: how fussy it is" min={0.005} max={0.05} step={0.001} value={rule.spread} displayValue={rule.spread.toFixed(3)} onValueChange={(spread) => setRule({ ...rule, spread })} />
        <LabeledSlider label="Size of a step in time" min={0.02} max={0.5} step={0.01} value={rule.dt} displayValue={rule.dt.toFixed(2)} onValueChange={(dt) => setRule({ ...rule, dt })} />
        <ActionButton onClick={() => setRule(CREATURE_RULE)}>The swimmers’ rule</ActionButton>
        <div className="grid overflow-hidden rounded-lg sm:grid-cols-2">
          <Chart label="Weight of a neighbour against its distance" x={[0, rule.radius]} y={[0, 1.05]} height={180} xName="distance in cells" yName="how much a neighbour counts" series={[{ points: rings, colour: INK.other, width: 2.5 }]} />
          <Chart label="Growth or decay against crowding" x={[0, 0.3]} y={[-1.05, 1.05]} height={180} xName="crowding" yName="grow (above 0) or fade" series={[{ points: [[0, 0], [0.3, 0]], colour: INK.wall, width: 1 }, { points: curve, colour: INK.live, width: 2.5 }]} />
        </div>
        <Stats>
          <DemoStat value={share(full, 1)} label="of the most matter there could be" />
          <DemoStat value={kind} label="does the work" />
        </Stats>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={card && able} onPressedChange={setCard} disabled={!able}>Use the graphics card</ToggleButton>
          {!able && <span className="text-xs text-muted-foreground">Not available here, so the processor does the same steps, one by one.</span>}
        </div>
        <DemoCallout>
          {mass < 1
            ? 'The world is empty. Draw some matter, or add a swimmer.'
            : full > 0.12
              ? 'Matter has filled the world and settled into a texture. Make the cells fussier, or change the middle, to thin it out.'
              : rule === CREATURE_RULE || (Math.abs(rule.middle - 0.15) < 0.004 && Math.abs(rule.spread - 0.015) < 0.002)
                ? 'Nothing in the rule says “creature” or “swim”. The small shapes hold together and glide. Draw in front of one and see whether it survives.'
                : 'A small change of the rule is enough to make the swimmers dissolve or grow without end.'}
        </DemoCallout>
        <DemoNote>Opposite edges are joined. A cell looks at a ring of neighbours up to {rule.radius} cells away. The rule is a member of Bert Chan’s family Lenia (2019), and the swimmer is the one Chan named Orbium; our own search found it in random blobs.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
