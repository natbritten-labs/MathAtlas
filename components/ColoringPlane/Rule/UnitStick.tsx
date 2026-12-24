'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { seeded } from '@/lib/coloring-plane/near';
import { Board, fillBy, PaintKey, Plane, Stick, whole } from '../shared/Kit';
import { paintName } from '../shared/palette';
import { colorIn, drawTiles, sevenPatch, tiling } from '../shared/pictures';

const mod = (a: number, n: number) => ((a % n) + n) % n;
const PICTURES = {
  stripes: { label: 'Three stripes', count: 3, color: (x: number) => mod(Math.floor(x / 0.55), 3) },
  squares: { label: 'Four squares', count: 4, color: (x: number, y: number) => mod(Math.floor(x / 0.6), 2) + 2 * mod(Math.floor(y / 0.6), 2) },
  hexagons: { label: 'Seven hexagons', count: 7, color: colorIn(tiling('hexagons', 0.9), sevenPatch()) },
} as const;
type Name = keyof typeof PICTURES;
const TRIES = 2000;

/** Drop a unit stick on a painted plane. The rule: its two ends may never match. */
export function UnitStick() {
  const [name, setName] = useState<Name>('stripes');
  const [at, setAt] = useState<[number, number]>([-0.6, -0.4]);
  const [turn, setTurn] = useState(35);
  const { color, count } = PICTURES[name];
  const end: [number, number] = [at[0] + Math.cos((turn * Math.PI) / 180), at[1] + Math.sin((turn * Math.PI) / 180)];
  const [a, b] = [color(...at), color(...end)];
  const survey = useMemo(() => {
    const random = seeded(1950);
    let hits = 0;
    let example: { at: [number, number]; turn: number } | null = null;
    for (let i = 0; i < TRIES; i++) {
      const p: [number, number] = [(random() - 0.5) * 3.4, (random() - 0.5) * 2.2];
      const deg = Math.floor(random() * 360);
      if (color(...p) !== color(p[0] + Math.cos((deg * Math.PI) / 180), p[1] + Math.sin((deg * Math.PI) / 180))) continue;
      hits++;
      example ??= { at: p, turn: deg };
    }
    return { hits, example };
  }, [color]);
  return (
    <DemoFrame>
      <Board>
        <Plane span={[5.2, 3.6]} label={`A plane painted in ${count} colors, with a stick one unit long whose ends are on color ${paintName(a)} and color ${paintName(b)}`} onPoint={(x, y) => setAt([Math.max(-2, Math.min(2, x)), Math.max(-1.4, Math.min(1.4, y))])} paint={(ctx, v) => (name === 'hexagons' ? drawTiles(ctx, v, tiling('hexagons', 0.9), (i, j) => sevenPatch()[mod(j, 7) * 7 + mod(i, 7)]) : fillBy(ctx, v, color))}>
          {(v) => <Stick v={v} a={at} b={end} clash={a === b} />}
        </Plane>
        <PaintKey count={count} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Painting" value={name} onValueChange={setName} options={(Object.keys(PICTURES) as Name[]).map((k) => ({ value: k, label: PICTURES[k].label }))} />
        <LabeledSlider label="Turn the stick" value={turn} min={0} max={359} displayValue={`${turn}°`} onValueChange={setTurn} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Move across" value={Math.round(at[0] * 100) / 100} min={-2} max={2} step={0.01} onValueChange={(x) => setAt([x, at[1]])} />
          <LabeledSlider label="Move up and down" value={Math.round(at[1] * 100) / 100} min={-1.4} max={1.4} step={0.01} onValueChange={(y) => setAt([at[0], y])} />
        </div>
        {survey.example && <ActionButton onClick={() => { setAt(survey.example!.at); setTurn(survey.example!.turn); }}>Show me a match</ActionButton>}
        <DemoStat value={survey.hits ? `${whole(survey.hits)} of ${whole(TRIES)}` : 'none'} label={`random sticks that landed with matching ends${survey.hits ? '' : `, out of ${whole(TRIES)}`}`} alarming={survey.hits > 0} />
        <DemoCallout tone={a === b ? 'rose' : undefined}>
          {a === b
            ? <>Both ends are on color {paintName(a)}. One match like this is enough to spoil the whole painting.</>
            : <>Color {paintName(a)} at one end, {paintName(b)} at the other: this stick is fine. {survey.hits ? 'Others are not, and the rule covers every position and every direction.' : 'No random stick matched either. That is only evidence. The proof is in the sizes of the hexagons and the gaps between them.'}</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
