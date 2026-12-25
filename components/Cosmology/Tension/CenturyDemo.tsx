'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { KEY_PROJECT, OLD_VALUES } from '@/lib/cosmology/data/hubble-history';
import { flatUniverse, yearsAt } from '@/lib/cosmology/universe';
import { HUBBLE_VALUES } from '@/lib/relativity/data/hubble';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, SMALL, Stage } from '../shared/kit';

const KIND = { ladder: INK.data, ruler: INK.light, other: INK.old } as const;
const ALL = [
  ...OLD_VALUES.map((v) => ({ ...v, error: 0, colour: INK.data })),
  { ...KEY_PROJECT, source: '', colour: INK.data },
  ...HUBBLE_VALUES.map((v) => ({ year: v.year, who: v.name, value: v.value, error: v.error, colour: KIND[v.kind] as string, source: v.source })),
].sort((a, b) => a.year - b.year);
const RECENT = [...HUBBLE_VALUES].sort((a, b) => a.value - b.value);
/** Where the names go, around their points. */
const PLACE: Record<string, [number, number, 'left' | 'right' | 'center']> = {
  Lemaître: [6, -10, 'left'],
  Hubble: [0, 14, 'center'],
  'Hubble and Humason': [8, 4, 'left'],
  'Humason, Mayall, Sandage': [8, -8, 'left'],
  Sandage: [0, 14, 'center'],
  'Sandage and Tammann': [0, 14, 'center'],
  'de Vaucouleurs': [0, -12, 'center'],
  'Hubble telescope': [0, 24, 'center'],
};
const story = (year: number) =>
  year < 1952 ? 'The first distances were about seven times too small. If the universe had always grown this fast, it would be younger than the oldest rocks on Earth.'
    : year < 1958 ? 'In 1952 Walter Baade showed that there are two kinds of pulsating stars, which had been taken for one. Distances doubled overnight, and the constant fell.'
      : year < 1970 ? 'Allan Sandage finds that many of Hubble’s “brightest stars” were glowing clouds of gas. The value is now close to today’s, though nobody could be sure.'
        : year < 1999 ? 'Two camps, one near 50 and one near 100, each with small errors by its own account. They argued for twenty years.'
          : year < 2015 ? 'The Hubble Space Telescope measures pulsating stars in other galaxies and ends the quarrel in the middle: 72, give or take 8.'
            : 'Now the errors are a percent or so, and there are two camps again. Values that start from the young universe are low, and most ladders of distances are high.';
/** A hundred years of measuring one number, on one chart, with a closer look at today's. */
export function CenturyDemo() {
  const [year, setYear] = useState(2026);
  const shown = ALL.filter((v) => v.year <= year);
  const last = shown[shown.length - 1];
  const age = useMemo(() => yearsAt(flatUniverse(0.315, -1, 0, last.value), 1) / 1e9, [last]);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The Hubble constant since 1927">
          <Stage
            label={`Measured values of the Hubble constant up to ${year}`}
            height={(w) => clamp(w * 0.95, 320, 410)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [1920, 2032], y: [40, 800], logY: true, xTicks: [1930, 1950, 1970, 1990, 2010], yTicks: [50, 70, 100, 200, 500], xName: 'year', yName: 'km/s per megaparsec', left: 36 });
              c.upright(year, INK.model, [4, 4], 1.4);
              shown.forEach((v) => c.dot(v.year, v.value, v.colour, 4, v.error));
              shown.forEach((v) => {
                const [dx, dy, align] = PLACE[v.who] ?? [];
                if (align) label(ctx, v.who, c.X(v.year) + dx!, c.Y(v.value) + dy!, INK.text, align, SMALL);
              });
            }}
          />
        </Panel>
        <Panel title="A closer look at the newest">
          <Stage
            label="Recent measurements of the Hubble constant with their errors"
            height={(w) => clamp(w * 0.95, 320, 410)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [62, 77], y: [0, RECENT.length], xTicks: [62, 64, 66, 68, 70, 72, 74, 76], yTicks: [], xName: 'km/s per megaparsec', left: 12, top: 14 });
              RECENT.forEach((v, i) => {
                const y = c.Y(RECENT.length - i - 0.35);
                const on = v.year <= year;
                ctx.globalAlpha = on ? 1 : 0.12;
                line(ctx, c.X(v.value - v.error), y, c.X(v.value + v.error), y, KIND[v.kind], 3);
                c.dot(v.value, RECENT.length - i - 0.35, KIND[v.kind], 5);
                ctx.fillStyle = INK.text;
                ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
                const right = v.value < 70;
                ctx.textAlign = right ? 'left' : 'right';
                ctx.textBaseline = 'middle';
                ctx.fillText(`${v.name} ${v.year}`, right ? c.X(v.value + v.error) + 8 : c.X(v.value - v.error) - 8, y);
                ctx.globalAlpha = 1;
              });
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>from ladders of distances</Key>
          <Key colour={INK.light} dot>from the young universe</Key>
          <Key colour={INK.old} dot>neither</Key>
        </Legend>
        <LabeledSlider label="Year" value={year} min={1927} max={2026} step={1} displayValue={String(year)} onValueChange={setYear} />
        <div className="flex flex-wrap gap-2">
          {[1931, 1956, 1980, 2001, 2026].map((y) => <ActionButton key={y} onClick={() => setYear(y)}>{y}</ActionButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(last.value, last.year > 2010 ? 1 : 0)}${last.error ? ` ± ${fmt(last.error, 1)}` : ''}`} label={`latest on the chart: ${last.who}, ${last.year}`} />
          <DemoStat value={`${fmt(age, 1)} bn years`} label="age of the universe if so, with today’s recipe" />
        </div>
        <Callout>{story(year)}</Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Before 2001 hardly anybody gave an error, so none is drawn. The values of 1975 and 1979 stand for many papers of the same two groups. Lines are one standard error.</p>
      </DemoControls>
    </DemoFrame>
  );
}
