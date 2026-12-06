'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { citySummary, randomSchoolMarket, type SchoolMechanism } from '@/lib/auctions-and-market-design/matching';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';

/**
 * A whole city: six schools, families who partly agree on which are best,
 * walk-zone priorities and a lottery. Run Boston, deferred acceptance and
 * top trading cycles on the same applications and compare.
 */

const MECHS: { id: SchoolMechanism; name: string; color: string }[] = [
  { id: 'boston', name: 'Boston', color: '#fb923c' },
  { id: 'da', name: 'Deferred acceptance', color: '#38bdf8' },
  { id: 'ttc', name: 'Top trading cycles', color: '#a78bfa' },
];
const APPEAL = [1, 0.8, 0.6, 0.4, 0.2, 0];
const HEIGHT = 300;

export function CitySimulation() {
  const [students, setStudents] = useState(60);
  const [agreement, setAgreement] = useState(0.6);
  const [listLength, setListLength] = useState(3);
  const [seed, setSeed] = useState(1);
  const params = useDeferredValue({ students, agreement, listLength, seed });

  const results = useMemo(() => {
    const cap = Math.ceil(params.students / 6);
    // agreement 1 → identical tastes (no noise); 0 → tastes swamp the common ranking
    const noise = 0.05 + (1 - params.agreement) * 1.5;
    const m = randomSchoolMarket(mulberry32(params.seed * 7 + params.students), params.students, APPEAL.map(() => cap), APPEAL, noise, params.listLength);
    const stride = Math.max(1, Math.ceil(params.students / 12));
    return MECHS.map((mm) => ({ ...mm, s: citySummary(mm.id, m, stride, 2) }));
  }, [params]);

  const metrics: { label: string; get: (r: (typeof results)[number]) => number }[] = [
    { label: 'got 1st choice', get: (r) => r.s.firstChoice },
    { label: 'got a top-3 choice', get: (r) => r.s.topThree },
    { label: 'no school on their list', get: (r) => r.s.unassigned },
    { label: 'could gain by gaming', get: (r) => (r.s.checked ? r.s.couldGain / r.s.checked : 0) },
  ];

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // round joins keep the text halo from growing spikes on small digits
      ctx.lineJoin = 'round';
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Share of families', { padLeft: 36, padBottom: 34 });
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const y = b.y + b.h - t * b.h;
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(b.x, y);
        ctx.lineTo(b.x + b.w, y);
        ctx.stroke();
        drawScreenText(ctx, `${Math.round(t * 100)}%`, b.x - 4, y, { color: INK.muted, align: 'right', baseline: 'middle', font: TINY });
      }
      const groupW = b.w / metrics.length;
      const barW = Math.min(28, (groupW - 14) / MECHS.length);
      metrics.forEach((mt, g) => {
        const gx = b.x + g * groupW + (groupW - barW * MECHS.length) / 2;
        results.forEach((r, k) => {
          const v = Math.max(0, Math.min(1, mt.get(r)));
          const h = v * b.h;
          ctx.fillStyle = r.color;
          ctx.fillRect(gx + k * barW + 1, b.y + b.h - h, barW - 2, h);
          if (barW > 18) drawScreenText(ctx, `${Math.round(v * 100)}`, gx + k * barW + barW / 2, b.y + b.h - h - 2, { color: INK.text, align: 'center', baseline: 'bottom', font: TINY });
        });
        const words = mt.label.split(' ');
        const mid = Math.ceil(words.length / 2);
        drawScreenText(ctx, words.slice(0, mid).join(' '), b.x + g * groupW + groupW / 2, b.y + b.h + 4, { color: INK.muted, align: 'center', font: TINY });
        drawScreenText(ctx, words.slice(mid).join(' '), b.x + g * groupW + groupW / 2, b.y + b.h + 16, { color: INK.muted, align: 'center', font: TINY });
      });
      // legend, right-aligned, with short names on narrow screens
      let lx = b.x + b.w;
      ctx.font = FONT;
      for (const r of [...results].reverse()) {
        const name = width < 520 ? { boston: 'Boston', da: 'DA', ttc: 'TTC' }[r.id] : r.name;
        lx -= ctx.measureText(name).width + 24;
        ctx.fillStyle = r.color;
        ctx.fillRect(lx, 12, 10, 10);
        drawScreenText(ctx, name, lx + 14, 11, { color: INK.text, font: FONT });
      }
    },
    [results]
  );

  const [bo, da, ttc] = results;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label="Bar chart comparing Boston, deferred acceptance and top trading cycles" />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={bo.s.justifiedEnvy} label="Boston: justified-envy pairs" alarming={bo.s.justifiedEnvy > 0} />
          <DemoStat value={da.s.justifiedEnvy} label="DA: justified-envy pairs" />
          <DemoStat value={ttc.s.justifiedEnvy} label="TTC: justified-envy pairs" />
        </div>
        <DemoCallout>
          {bo.s.firstChoice > da.s.firstChoice + 0.02 ? (
            <>
              Boston seats more families at their stated first choice ({Math.round(bo.s.firstChoice * 100)}% against{' '}
              {Math.round(da.s.firstChoice * 100)}%), which is how it looked good in official statistics. But those are reported
              choices: {bo.s.couldGain} of the {bo.s.checked} families checked could do better by lying, and {bo.s.justifiedEnvy}{' '}
              child–school pairs have justified envy. Under deferred acceptance both numbers are zero.
            </>
          ) : (
            <>
              With these settings the mechanisms seat similar shares at their first choice. The differences are in the
              incentives: {bo.s.couldGain} of {bo.s.checked} families checked could game Boston, none can game DA or TTC. TTC
              trades priorities to make everyone as well off as possible, which leaves {ttc.s.justifiedEnvy} justified-envy pairs.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Families" value={students} min={12} max={120} step={12} onValueChange={setStudents} />
          <LabeledSlider
            label="How much families agree on the best school"
            value={agreement}
            displayValue={`${Math.round(agreement * 100)}%`}
            min={0}
            max={1}
            step={0.05}
            onValueChange={setAgreement}
          />
          <LabeledSlider label="Schools each family may list" value={listLength} min={1} max={6} onValueChange={setListLength} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Draw a new city</ActionButton>
        <DemoNote>
          Six schools with seats for every family. Everyone reports truthfully; shares are judged by true rankings. Gaming is
          checked for about a dozen families per mechanism by trying every ranking of one or two schools. Families who list fewer
          schools risk ending up with none.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
