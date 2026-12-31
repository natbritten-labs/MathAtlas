'use client';

import type { MouseEvent } from 'react';
import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A Japanese garden from above on a clear morning, with three ponds joined by channels and about a thousand koi. Each fish stands for 250,000 people in the United States: '
  + 'the great pond holds people in work, the small pond people looking for work, and the third everyone else aged 16 and over. The fish cross between the ponds at the published monthly rates since 1990. '
  + 'Left and right arrow keys go back or on by a month, up and down by a year, Enter follows a fish, and Escape lets it go. A timeline and a gate stand below the picture.';

const NOTE = 'how-the-ponds-work';

export function MacroeconomicsRoom() {
  /** The frame's link leads to the lessons; here the note on the ponds comes before them */
  const toNote = (e: MouseEvent) => {
    if (!(e.target as HTMLElement).closest('a[href="#lessons"]')) return;
    e.preventDefault();
    document.getElementById(NOTE)?.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <div onClickCapture={toNote}>
      <RoomFrame title="Macroeconomics" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />
      <div id={NOTE} className="container mx-auto max-w-2xl scroll-mt-4 px-4 pt-16 text-foreground/80">
        <h2 className="text-xl font-semibold text-foreground">How the ponds work</h2>
        <p className="mt-3">
          The numbers come from the Current Population Survey of the US Bureau of Labor Statistics, seasonally adjusted, from
          January 1990 to November 2026. A fish is 250,000 people of the civilian population aged 16 and over, which leaves out the armed
          forces on active duty and people in institutions such as prisons and nursing homes. To count as unemployed, a person has no job, is available,
          and has looked for work in the past four weeks or is waiting to be called back from a layoff. The unemployment rate is the small pond divided by the
          small and the great pond together. The third pond is left out of it.
        </p>
        <p className="mt-3">
          Every month the ponds hold the published numbers, rounded to whole fish, and the fish cross at the published monthly flows. The survey says
          how many cross, and chance decides which. The opening chooses the fish that it follows. The published flows do not quite add up to the changes in
          the numbers, because people turn 16, arrive or die, population estimates are revised each January, and a survey has errors. Here the
          numbers win: a change in the total shows as fish rising or sinking in the third pond, and what is left over is shared between the crossings to and from it. October 2025
          was not collected, so the ponds stand halfway between September and November, and the crossings of those two months use the average rates of the year before.
        </p>
        <p className="mt-3">
          A month lasts four seconds. When the opening hurries through several years, it draws every fish that changes the numbers, and only a share of those that merely swap places. The gate stands at the actual chance of finding a job within a month, averaged over the 12 months up to the date shown,
          until you set it. The other five chances stay at their average for the same 12 months. The settled rate is worked out from
          those six chances. In life they would not stay fixed for so long.
        </p>
      </div>
    </div>
  );
}
