'use client';

import { useMemo, useState } from 'react';
import { makeRng } from '@/lib/mechanics/numerics';
import { newYard, plume, suspects } from '@/lib/pdes/sources';
import { EMBER, REEF } from '../shared/colours';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, arrow, disc, fmt, INK, Key, label, LabeledSlider, Legend, OptionGroup, paintGrid, Row, Scale, Sliders, Stage, Stats } from '../shared/kit';

const [NX, NY] = [72, 46];
const SOLID = Uint8Array.from({ length: NX * NY }, (_, i) => {
  const [x, y] = [i % NX, Math.floor(i / NX)];
  return (x > 17 && x < 25 && y > 8 && y < 20) || (x > 30 && x < 42 && y > 27 && y < 35) || (x > 50 && x < 56 && y > 10 && y < 26) || (x > 12 && x < 20 && y > 32 && y < 38) ? 1 : 0;
});
const HIDDEN = [[13, 25], [29, 13], [10, 9], [27, 40], [36, 22], [6, 30], [44, 8]];
const FIRST = [30 * NX + 48, 8 * NX + 46];
/** A few sensors downwind, and the question where the gas comes from. */
export function FindTheLeakDemo() {
  const [round, setRound] = useState(0);
  const [turn, setTurn] = useState(5);
  const [noise, setNoise] = useState(3);
  const [sensors, setSensors] = useState<number[]>(FIRST);
  const [guess, setGuess] = useState<number | null>(null);
  const [tool, setTool] = useState<'sensor' | 'dig'>('sensor');
  const [lx, ly] = HIDDEN[round % HIDDEN.length];
  const leak = ly * NX + lx;
  const angle = (turn * Math.PI) / 180;
  const yard = useMemo(() => newYard(NX, NY, SOLID, [0.9 * Math.cos(angle), 0.9 * Math.sin(angle)], 0.55, 0.004), [angle]);
  const smell = useMemo(() => plume(yard, leak), [yard, leak]);
  // Each sensor asks the equation backwards, once, and is remembered while the wind stays.
  const asked = useMemo(() => new Map<number, Float64Array>(), [yard]); // eslint-disable-line react-hooks/exhaustive-deps
  const map = useMemo(() => {
    if (!sensors.length) return null;
    const answers = sensors.map((s) => {
      if (!asked.has(s)) asked.set(s, plume(yard, s, true));
      return asked.get(s)!;
    });
    const rng = makeRng(17 + round);
    const scale = Math.max(...sensors.map((s) => smell[s]), 1e-9);
    const readings = sensors.map((s) => {
      const luck = Math.sqrt(-2 * Math.log(1 - rng.uniform())) * Math.cos(2 * Math.PI * rng.uniform());
      return Math.max(0, smell[s] + 0.01 * noise * scale * luck);
    });
    return { likely: suspects(answers, readings, Math.max(0.01, 0.012 * noise) * scale, SOLID), readings };
  }, [sensors, yard, asked, smell, noise, round]);
  const left = map ? map.likely.reduce((s, v) => s + (v > 0.135 ? 1 : 0), 0) / (NX * NY) : 1;
  const miss = guess === null ? 0 : Math.hypot((guess % NX) - lx, Math.floor(guess / NX) - ly);
  const tap = (i: number) => {
    if (SOLID[i]) return;
    if (tool === 'dig') return setGuess(i);
    setGuess(null);
    setSensors((s) => (s.some((q) => Math.hypot((q % NX) - (i % NX), Math.floor(q / NX) - Math.floor(i / NX)) < 2) ? s.filter((q) => Math.hypot((q % NX) - (i % NX), Math.floor(q / NX) - Math.floor(i / NX)) >= 2) : [...s.slice(-5), i]));
  };
  const [cursor, setCursor] = useState<number | null>(null);
  const most = Math.max(1e-9, ...(map?.readings ?? [0]));
  return (
    <DemoFrame>
      <div data-keyboard-scope="">
        <Stage
          label="A yard with buildings, sensors and a map of where the leak may be. Arrow keys move a cursor, Enter taps"
          height={(w) => w * (NY / NX)}
          onKeyDown={(e) => {
            const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -NX, ArrowDown: NX }[e.key];
            const here = cursor ?? 23 * NX + 36;
            if (d) setCursor(clamp(here + d, 0, NX * NY - 1));
            else if (e.key === 'Enter' || e.key === ' ') tap(here);
            else return;
            e.preventDefault();
          }}
          pointer={{ start: (x, y, w, h) => { setCursor(null); tap(clamp(Math.floor((y / h) * NY), 0, NY - 1) * NX + clamp(Math.floor((x / w) * NX), 0, NX - 1)); return {}; }, move: () => {} }}
          draw={(ctx, w, h) => {
            const s = w / NX;
            if (guess !== null) paintGrid(ctx, NX, NY, (i) => 1 - Math.exp(-9 * smell[i]), EMBER, { x: 0, y: 0, w, h });
            else if (map) paintGrid(ctx, NX, NY, (i) => 0.04 + 0.9 * map.likely[i], REEF, { x: 0, y: 0, w, h });
            ctx.fillStyle = '#64748b';
            SOLID.forEach((q, i) => q && ctx.fillRect((i % NX) * s, Math.floor(i / NX) * s, s + 0.6, s + 0.6));
            const put = (i: number): [number, number] => [((i % NX) + 0.5) * s, (Math.floor(i / NX) + 0.5) * s];
            sensors.forEach((q, k) => {
              const [x, y] = put(q);
              disc(ctx, x, y, 7, INK.background);
              disc(ctx, x, y, 5, INK.start);
              label(ctx, map ? fmt((100 * map.readings[k]) / most, 0) : '', x, y - 14, INK.start, 'center');
            });
            if (guess !== null) {
              const [x, y] = put(leak);
              disc(ctx, x, y, 9, INK.background);
              disc(ctx, x, y, 6.5, INK.warn);
              const [a, b] = put(guess);
              ctx.strokeStyle = INK.exact;
              ctx.lineWidth = 2;
              ctx.strokeRect(a - 7, b - 7, 14, 14);
            }
            if (cursor !== null) {
              const [a, b] = put(cursor);
              ctx.strokeStyle = INK.exact;
              ctx.lineWidth = 2;
              ctx.strokeRect(a - 6, b - 6, 12, 12);
            }
            const [ox, oy] = [w - 46, 30];
            arrow(ctx, ox - 20 * Math.cos(angle), oy - 20 * Math.sin(angle), ox + 20 * Math.cos(angle), oy + 20 * Math.sin(angle), INK.exact, 2.4);
            label(ctx, 'wind', ox, oy + 24, INK.exact, 'center');
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dot>sensors, with their readings</Key>
          {guess === null ? <Scale colours={REEF} from="leak hardly possible here" to="fits best" /> : <Scale colours={EMBER} from="no gas" to="much gas" />}
          {guess !== null && <Key colour={INK.warn} dot>the leak</Key>}
        </Legend>
        <Row>
          <OptionGroup aria-label="A tap" options={[{ value: 'sensor', label: 'Place or remove a sensor' }, { value: 'dig', label: 'Dig here!' }]} value={tool} onValueChange={(v) => { setTool(v); setGuess(null); }} />
          <ActionButton onClick={() => { setRound(round + 1); setSensors(FIRST); setGuess(null); setTool('sensor'); }}>Another leak</ActionButton>
        </Row>
        <Sliders>
          <LabeledSlider label="Direction of the wind" value={turn} min={-60} max={60} step={5} displayValue={`${turn}°`} onValueChange={(v) => { setTurn(v); setGuess(null); }} />
          <LabeledSlider label="Error of the sensors" value={noise} min={0} max={20} step={1} displayValue={`${noise}%`} onValueChange={(v) => { setNoise(v); setGuess(null); }} />
        </Sliders>
        <Stats>
          <DemoStat value={String(sensors.length)} label="sensors, at most 6" />
          <DemoStat value={map ? `${fmt(100 * left, left < 0.01 ? 2 : 0)}%` : 'all'} label="of the yard still under suspicion" />
        </Stats>
        <Callout>
          {guess !== null
            ? miss < 2.5
              ? 'Found it. Now you see the gas as well, which the sensors had only touched at a few points.'
              : `That is ${fmt(miss, 0)} cells off. The gas is shown now. Try another leak with one more sensor.`
            : sensors.length === 0
              ? 'Without a reading, every place is as good as any other.'
              : most <= 1e-8
                ? 'The sensors smell nothing. That is news too: the leak is not upwind of them.'
                : left > 0.08
                  ? 'Many places fit these readings. A sensor upwind or to one side tells you more than another one beside the first.'
                  : left > 0.015
                    ? 'The leak lies somewhere along this bright streak. One more sensor would shorten it, or take a chance and dig.'
                    : 'The bright patch is small. Switch to digging and tap it.'}
        </Callout>
        <DemoNote>For each sensor the equation is solved once, backwards: the wind reversed, with the sensor as the source. That one answer says what the sensor would read for a leak anywhere. Solving forwards from every possible place would take {(NX * NY - SOLID.reduce((a, b) => a + b, 0)).toLocaleString('en-US')} solutions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
