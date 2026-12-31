'use client';

import type { MouseEvent } from 'react';
import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { mpdSourcesFor } from '@/lib/economic-growth/data/maddison-sources';
import { COUNTRIES, INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A dark stone hall crossed by one low shaft of late sun. Six great polished slabs cut from trees stand upright in bronze cradles, one each for Japan, China, Britain, India, South Korea and the United States, all to one scale. '
  + 'The distance of a ring from the heart of a tree is income per person in that year, and its colour shows the time: almost black up to 1800, then red-brown, copper, honey and pale gold. The dark hearts are tiny, and nearly all the wood is recent. '
  + 'Left and right arrow keys step from ring to ring through time. Up and down, or Enter, go to another tree. A button draws 50 more years of steady growth.';

const NOTE = 'how-the-rings-work';

export function EconomicGrowthRoom() {
  /** The frame's link leads to the lessons; here the note on the rings comes before them */
  const toNote = (e: MouseEvent) => {
    if (!(e.target as HTMLElement).closest('a[href="#lessons"]')) return;
    e.preventDefault();
    document.getElementById(NOTE)?.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <div onClickCapture={toNote}>
      <RoomFrame title="Economic Growth" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />
      <div id={NOTE} className="container mx-auto max-w-2xl scroll-mt-4 px-4 pt-16 text-foreground/80">
        <h2 className="text-xl font-semibold text-foreground">How the rings work</h2>
        <p className="mt-3">
          The mean distance of a ring from the heart is income per person, or GDP per capita, in that year, in 2011 dollars of the same buying power. All six trees have one scale, which starts
          at zero. A tree cannot shrink, so the wood reaches as far as the highest income so far, and resin marks the years below it. The bark, the cracks and the wavering
          of the rings are only decoration, and leave the mean distances as they are.
        </p>
        <p className="mt-3">
          Figures for early centuries are estimates, and often lie ten years or more apart. The fainter rings between them assume steady growth from one estimate to the next.
          For Britain, the yearly estimates begin in 1252. The database has one older figure, for the year 1000, which is left out here. The series covers England until 1700,
          Great Britain until 1870, and then the United Kingdom.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Data: Maddison Project Database 2023, Bolt and van Zanden (2024), CC BY 4.0. {mpdSourcesFor(COUNTRIES.map(({ code }) => code))}
        </p>
      </div>
    </div>
  );
}
