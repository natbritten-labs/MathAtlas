'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { finderNames, RECORD_TRIPLES } from '@/lib/abc/records';
import { discoveriesByYear } from '@/lib/abc/search-stats';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * When the 241 good triples (q > 1.4) were found, from the dates on de Smit’s list, with the
 * milestones of the search. Drag the year and watch the list grow.
 */

const GROUPS = [
  { code: 'AN', colour: '#fb923c', name: 'Nitaj' },
  { code: 'JB JB', colour: '#38bdf8', name: 'Browkin–Brzeziński' },
  { code: 'TD', colour: '#a78bfa', name: 'Dokchitser' },
  { code: 'FR', colour: '#34d399', name: 'Rubin' },
  { code: 'BdW', colour: '#fbbf24', name: 'de Weger' },
] as const;
const OTHER = '#94a3b8';

function groupOf(code: string): string {
  if (code.startsWith('JB JB')) return 'JB JB';
  const g = GROUPS.find((x) => x.code === code);
  return g ? g.code : 'other';
}

const MILESTONES: { year: number; text: string }[] = [
  { year: 1985, text: 'Oesterlé and Masser state the conjecture; de Weger finds 11² + 3²·5⁶·7³ = 2²¹·23 (q 1.626).' },
  { year: 1987, text: 'Eric Reyssat finds 2 + 3¹⁰·109 = 23⁵ (q 1.6299), still the record.' },
  { year: 1993, text: 'Abderrahmane Nitaj’s tables: dozens of new good triples at once.' },
  { year: 1994, text: 'Browkin and Brzeziński find 19·1307 + 7·29²·31⁸ = 2⁸·3²²·5⁴ (q 1.6235).' },
  { year: 2003, text: 'Tim Dokchitser’s search adds dozens of triples with 15 to 25 digits.' },
  { year: 2006, text: 'ABC@Home launches at Leiden: volunteers’ computers enumerate every hit by size.' },
  { year: 2007, text: 'Jeroen Demeyer’s run shows the list of good triples up to 20 digits is complete; Reken mee met ABC opens to the public.' },
  { year: 2008, text: 'Ismael Jiménez Calvo finds a new good triple using the project’s published data.' },
  { year: 2011, text: 'ABC@Home completes the list of all 14,482,065 hits with c below 10¹⁸.' },
  { year: 2015, text: 'By 2015 ABC@Home had found 9,345,651 more hits with c below 2⁶³; the project is no longer active.' },
];

const YEAR_MIN = 1985;
const YEAR_MAX = 2019;

export function SearchHistory() {
  const [year, setYear] = useState(2007);
  const years = useMemo(() => discoveriesByYear(), []);
  const dated = useMemo(() => RECORD_TRIPLES.filter((r) => r.date), []);
  const known = dated.filter((r) => Number(r.date.slice(0, 4)) <= year);
  const best = known.reduce<(typeof RECORD_TRIPLES)[number] | null>((m, r) => (!m || r.quality > m.quality ? r : m), null);
  const milestone = MILESTONES.filter((m) => m.year <= year).slice(-1)[0];
  const maxCount = Math.max(...years.map((y) => y.count));

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [YEAR_MIN - 0.5, YEAR_MAX + 0.5], [0, maxCount * 1.1], { left: 40, right: 12, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [1985, 1990, 1995, 2000, 2005, 2010, 2015], [0, Math.round(maxCount / 2), maxCount], { xLabel: 'year found' });
      const w = Math.max(2, plot.width / (YEAR_MAX - YEAR_MIN + 1) - 2);
      for (const y of years) {
        let base = 0;
        const parts: [string, number][] = [...GROUPS.map((g) => [g.code, 0] as [string, number]), ['other', 0]];
        for (const [code, n] of Object.entries(y.byFinder)) {
          const g = groupOf(code);
          const slot = parts.find((p) => p[0] === g)!;
          slot[1] += n;
        }
        for (const [g, n] of parts) {
          if (!n) continue;
          const colour = GROUPS.find((x) => x.code === g)?.colour ?? OTHER;
          ctx.globalAlpha = y.year <= year ? 1 : 0.25;
          ctx.fillStyle = colour;
          const top = plot.y(base + n);
          ctx.fillRect(plot.x(y.year) - w / 2, top, w, plot.y(base) - top);
          base += n;
        }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK.c;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(plot.x(year + 0.5), plot.top);
      ctx.lineTo(plot.x(year + 0.5), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, String(year), plot.x(year + 0.5) + 4, plot.top + 10, INK.c);
    },
    [years, year, maxCount]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <canvas ref={ref} className="h-[260px] w-full rounded" role="img" aria-label="Good abc triples found each year, by finder" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={known.length} label={`good triples known by ${year} (of ${dated.length} dated)`} tone="orange" />
          <DemoStat value={best ? best.quality.toFixed(4) : '—'} label="best quality known" />
          <DemoStat value={best ? `#${best.rank}` : '—'} label={best ? finderNames(best.finders) : ''} />
          <DemoStat value={RECORD_TRIPLES.length - dated.length} label="listed without a date" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="year" min={YEAR_MIN} max={YEAR_MAX} value={year} onValueChange={(v) => setYear(Math.round(v))} />
        <Legend>
          {GROUPS.map((g) => (
            <Key key={g.code} colour={g.colour}>
              {g.name}
            </Key>
          ))}
          <Key colour={OTHER}>others</Key>
        </Legend>
        <DemoCallout tone="orange">
          {milestone ? `${milestone.year}: ${milestone.text} ` : ''}
          {`By the end of ${year}, ${known.length} of the dated good triples were known${best ? (best.rank === 1 ? ', the best still Reyssat’s' : `, the best ${finderNames(best.finders)}’s`) : ''}. ${year < 1993 ? 'Before 1993 only a few dozen at most were known.' : year < 2003 ? 'Between 1993 and 2003 most good triples came in batches from systematic searches.' : 'Later finds are mostly large: the list up to 20 digits was complete by 2007.'}`}
        </DemoCallout>
        <DemoNote>
          Dates and finders from Bart de Smit’s list of the 241 known triples with q &gt; 1.4 (updated 2 March 2019). Some entries carry no date and
          are left out of the bars. Milestones from de Smit’s project page and the Wikipedia article on ABC@Home.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
