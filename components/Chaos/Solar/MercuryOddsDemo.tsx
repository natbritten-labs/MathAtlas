'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, Panel, SMALL, Stage } from '../shared/kit';

/** Laskar and Gastineau (Nature 459, 817, 2009): 2,501 runs, and how those ended in which Mercury's orbit became very long. */
const RUNS = 2501;
const ENDS = [{ n: 6, name: 'Mercury hits Venus' }, { n: 9, name: 'Mercury falls into the Sun' }, { n: 5, name: 'Mercury survives on a wild orbit' }];
const WILD = 20;
const ACROSS = 61;
/** Lyapunov time of the inner planets, in millions of years, and one astronomical unit in metres. */
const LYAPUNOV = 5;
const AU = 1.495978707e11;
const SIZES = [
  { v: 4, name: '10 km' }, { v: 3, name: '1 km' }, { v: 2, name: '100 m' }, { v: 1, name: '10 m' }, { v: 0, name: '1 m' }, { v: -3, name: '1 mm' }, { v: -6, name: 'a thousandth of a millimetre' }, { v: -10, name: 'an atom' }, { v: -15, name: 'a proton' }, { v: -35, name: 'the Planck length' },
];
/** The same scattered handful at every visit. */
function firstDraws(count: number): number[] {
  const { int } = makeRng(7);
  const out = new Set<number>();
  while (out.size < count) out.add(int(RUNS));
  return [...out];
}
/** Draw one of the 2,501 futures that were really computed. */
export function MercuryOddsDemo() {
  const [drawn, setDrawn] = useState<number[]>(() => firstDraws(60));
  const [size, setSize] = useState(3);
  const deck = useMemo(() => {
    // The order of the futures on the board is mixed; the numbers of each kind are those of the study.
    const kinds = new Int8Array(RUNS).fill(-1);
    let k = 0;
    ENDS.forEach((e, j) => { for (let i = 0; i < e.n; i++) kinds[k++] = j; });
    const { int } = makeRng(2009);
    for (let i = RUNS - 1; i > 0; i--) {
      const j = int(i + 1);
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    return kinds;
  }, []);
  const seen = new Set(drawn);
  const draw = (n: number) => setDrawn((d) => {
    const left = Array.from({ length: RUNS }, (_, i) => i).filter((i) => !d.includes(i));
    const out = d.slice();
    for (let i = 0; i < n && left.length; i++) out.push(...left.splice(Math.floor(Math.random() * left.length), 1));
    return out;
  });
  const wild = drawn.filter((i) => deck[i] >= 0).length;
  const last = drawn.length ? drawn[drawn.length - 1] : null;
  const s = SIZES[size];
  const until = (v: number) => LYAPUNOV * Math.log(AU / 10 ** v);
  return (
    <DemoFrame>
      <Panel title="2,501 computed futures, each five billion years long">
        <Stage
          label="A board with 2,501 futures of the solar system, of which those drawn are uncovered"
          height={(w) => (w / ACROSS) * Math.ceil(RUNS / ACROSS) + 8}
          draw={(ctx, w) => {
            const c = w / ACROSS;
            for (let i = 0; i < RUNS; i++) {
              const [x, y] = [(i % ACROSS + 0.5) * c, (Math.floor(i / ACROSS) + 0.5) * c + 4];
              const open = seen.has(i);
              if (!open) disc(ctx, x, y, c * 0.2, 'rgba(148,163,184,0.35)');
              else if (deck[i] < 0) disc(ctx, x, y, c * 0.34, INK.calm);
              else {
                disc(ctx, x, y, Math.max(5, c * 0.62), INK.limit);
                disc(ctx, x, y, Math.max(2, c * 0.25), INK.background);
              }
              if (i === last) {
                ctx.strokeStyle = INK.theory;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(x, y, Math.max(8, c), 0, 2 * Math.PI);
                ctx.stroke();
              }
            }
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.calm} dot>the planets keep to their lanes</Key>
          <Key colour={INK.limit} dot>Mercury’s orbit is stretched beyond 0.9 (drawn as a ring)</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => draw(1)} disabled={drawn.length >= RUNS} primary>Draw a future</ActionButton>
          <ActionButton onClick={() => draw(100)} disabled={drawn.length >= RUNS}>Draw 100</ActionButton>
          <ActionButton onClick={() => draw(RUNS)} disabled={drawn.length >= RUNS}>Uncover all</ActionButton>
          <ActionButton onClick={() => setDrawn([])} disabled={!drawn.length}>Cover</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={drawn.length.toLocaleString('en-US')} label="futures drawn" />
          <DemoStat value={wild} label={`wild ones among them (there are ${WILD})`} />
        </div>
        <Callout>
          {last === null
            ? 'All of these futures fit what we know today. The starts differ by less than a millimetre from one to the next. Draw one.'
            : drawn.length >= RUNS
              ? `All are uncovered: ${WILD} of ${RUNS.toLocaleString('en-US')}, a little under 1%. In ${ENDS[0].n} of them Mercury hits Venus, in ${ENDS[1].n} it falls into the Sun, and in ${ENDS[2].n} it is still there at the end.`
              : deck[last] < 0
                ? 'In this future nothing dramatic happens for five billion years. Mercury’s orbit breathes in and out and stays clear of Venus.'
                : `This is one of the rare ones: ${ENDS[deck[last]].name}.`}
        </Callout>
      </DemoControls>
      <Panel title="How long until an error is as large as the distance to the Sun?">
        <Stage
          label="Years until an error in the position of a planet has grown to one astronomical unit"
          height={(w) => clamp(w * 0.36, 210, 280)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [-36, 6], y: [0, 600], xTicks: [-30, -20, -10, 0], xText: (v) => (v === 0 ? '1 m' : `10${v === -30 ? '⁻³⁰' : v === -20 ? '⁻²⁰' : '⁻¹⁰'} m`), yTicks: [0, 200, 400, 600], xName: 'error today', yName: 'millions of years', left: 36 });
            c.curve([[-36, until(-36)], [6, until(6)]], INK.one, 2.2);
            c.dot(s.v, until(s.v), INK.two, 6.5);
            label(ctx, s.name, clamp(c.X(s.v) + 12, 50, w - 120), c.Y(until(s.v)) - 14, INK.two, 'left', SMALL);
          }}
        />
      </Panel>
      <DemoControls>
        <LabeledSlider label="Error in the position of a planet today" value={size} min={0} max={SIZES.length - 1} displayValue={s.name} onValueChange={setSize} />
        <Callout>
          {`An error of ${s.name} takes about ${fmt(until(s.v), 0)} million years to become as large as the distance from the Earth to the Sun. ${s.v <= -35 ? 'No smaller length is thought to mean anything. So no one will ever say where the planets stand in a billion years.' : 'The Sun has five billion years left. No measurement will ever reach so far.'}`}
        </Callout>
        <DemoNote>Counts from Jacques Laskar and Mickaël Gastineau (Nature 459, 817, 2009; arXiv 2105.14976); only the places on the board are made up. The second chart assumes that errors grow at the average pace of the inner planets, by a factor e in {LYAPUNOV} million years.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
