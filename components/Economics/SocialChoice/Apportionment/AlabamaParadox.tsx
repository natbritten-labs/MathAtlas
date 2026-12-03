'use client';

import { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { CENSUS_1880, METHOD_NAMES, alabamaEvents, apportion, quotas, type ApportionmentMethod } from '@/lib/economics/social-choice/apportionment';
import { SMALL_FONT, TINY_FONT } from '../shared/palette';
import { METHODS, METHOD_COLOUR } from './shared';

/**
 * The Alabama paradox with the real 1880 census. The House is drawn as a
 * hemicycle, one dot per seat, each state a wedge. Grow the House one
 * seat at a time: under Hamilton's method Alabama holds 8 seats at 299 and
 * drops to 7 at 300, while Texas and Illinois each gain. Below, Alabama's
 * seats are plotted against House size beside its steadily rising quota.
 */

const HEIGHT = 470;
const MIN_HOUSE = 275;
const MAX_HOUSE = 350;
const POPS = CENSUS_1880.map((s) => s.population);
const AL = CENSUS_1880.findIndex((s) => s.abbr === 'AL');
const TX = CENSUS_1880.findIndex((s) => s.abbr === 'TX');
const IL = CENSUS_1880.findIndex((s) => s.abbr === 'IL');
const FEATURED: Record<number, string> = { [AL]: '#fbbf24', [TX]: '#22d3ee', [IL]: '#fb7185' };

function stateColour(i: number): string {
  if (FEATURED[i]) return FEATURED[i];
  const hue = 220 + ((i * 47) % 80);
  return `hsla(${hue}, 22%, ${34 + ((i * 13) % 14)}%, 1)`;
}

/** Seat positions for a hemicycle of n seats, ordered left to right by angle. */
function hemicycle(n: number, cx: number, cy: number, r0: number, r1: number): [number, number][] {
  const rows = 9;
  const radii = Array.from({ length: rows }, (_, k) => r0 + ((r1 - r0) * k) / (rows - 1));
  const sum = radii.reduce((a, b) => a + b, 0);
  const exact = radii.map((r) => (n * r) / sum);
  const per = exact.map(Math.floor);
  let left = n - per.reduce((a, b) => a + b, 0);
  exact.map((x, k) => [x - Math.floor(x), k]).sort((a, b) => b[0] - a[0]).forEach(([, k]) => {
    if (left-- > 0) per[k]++;
  });
  const seats: { a: number; p: [number, number] }[] = [];
  radii.forEach((r, k) => {
    for (let j = 0; j < per[k]; j++) {
      const a = Math.PI - (Math.PI * (j + 0.5)) / per[k];
      seats.push({ a, p: [cx + r * Math.cos(a), cy - r * Math.sin(a)] });
    }
  });
  return seats.sort((x, y) => y.a - x.a).map((s) => s.p);
}

export function AlabamaParadox() {
  const [house, setHouse] = useState(298);
  const [method, setMethod] = useState<ApportionmentMethod>('hamilton');
  const [playing, setPlaying] = useState(false);
  const seats = useMemo(() => apportion(method, POPS, house, 1), [method, house]);
  const prev = useMemo(() => (house > MIN_HOUSE ? apportion(method, POPS, house - 1, 1) : seats), [method, house, seats]);
  const series = useMemo(() => Array.from({ length: MAX_HOUSE - MIN_HOUSE + 1 }, (_, k) => apportion(method, POPS, MIN_HOUSE + k, 1)[AL]), [method]);
  const events = useMemo(() => alabamaEvents(method, POPS, MIN_HOUSE, MAX_HOUSE, 1), [method]);
  const q = quotas(POPS, house);
  const alDropped = seats[AL] < prev[AL];

  useEffect(() => {
    if (!playing) return;
    if (house >= MAX_HOUSE) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setHouse((h) => h + 1), 380);
    return () => clearTimeout(id);
  }, [playing, house]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const hemiH = height * 0.58;
      const cx = width / 2;
      const cy = hemiH - 8;
      const r1 = Math.min(width / 2 - 16, hemiH - 24);
      const r0 = r1 * 0.38;
      const pos = hemicycle(house, cx, cy, r0, r1);
      const dot = Math.max(2.2, Math.min(5.5, (r1 - r0) / 9 / 2.6));
      let k = 0;
      seats.forEach((s, i) => {
        for (let j = 0; j < s; j++, k++) {
          const [x, y] = pos[k];
          ctx.save();
          if (FEATURED[i]) {
            ctx.shadowColor = FEATURED[i];
            ctx.shadowBlur = 10;
          }
          ctx.fillStyle = stateColour(i);
          ctx.beginPath();
          ctx.arc(x, y, dot, 0, 2 * Math.PI);
          ctx.fill();
          ctx.restore();
        }
      });
      drawScreenText(ctx, `${house}`, cx, cy - 34, { color: ECON.text, align: 'center', font: '600 28px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, 'seats in the House', cx, cy - 4, { color: ECON.muted, align: 'center', baseline: 'bottom', font: SMALL_FONT });
      if (alDropped) drawScreenText(ctx, `Alabama ${prev[AL]} → ${seats[AL]}`, cx, cy + 8, { color: '#fbbf24', align: 'center', font: '600 13px ui-sans-serif, system-ui, sans-serif' });
      // Alabama's seats against house size
      const left = 44;
      const right = width - 16;
      const top = hemiH + 36;
      const bottom = height - 26;
      const X = (h: number) => left + ((h - MIN_HOUSE) / (MAX_HOUSE - MIN_HOUSE)) * (right - left);
      const yLo = 6.5;
      const yHi = 9.5;
      const Y = (v: number) => bottom - ((v - yLo) / (yHi - yLo)) * (bottom - top);
      for (let v = 7; v <= 9; v++) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.beginPath();
        ctx.moveTo(left, Y(v));
        ctx.lineTo(right, Y(v));
        ctx.stroke();
        drawScreenText(ctx, String(v), left - 6, Y(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
      }
      // quota line
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(X(MIN_HOUSE), Y(quotas(POPS, MIN_HOUSE)[AL]));
      ctx.lineTo(X(MAX_HOUSE), Y(quotas(POPS, MAX_HOUSE)[AL]));
      ctx.stroke();
      ctx.setLineDash([]);
      // seats step plot
      ctx.strokeStyle = METHOD_COLOUR[method];
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      series.forEach((s, i) => {
        const h = MIN_HOUSE + i;
        if (i === 0) ctx.moveTo(X(h), Y(s));
        else {
          ctx.lineTo(X(h), Y(series[i - 1]));
          ctx.lineTo(X(h), Y(s));
        }
      });
      ctx.lineTo(X(MAX_HOUSE), Y(series[series.length - 1]));
      ctx.stroke();
      for (const e of events.filter((ev) => ev.state === AL)) {
        ctx.save();
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(X(e.house), Y(e.to + 0.5), 9, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(X(house), Y(seats[AL]), 5, 0, 2 * Math.PI);
      ctx.fill();
      drawScreenText(ctx, 'Alabama’s seats (solid) and quota (dashed) as the House grows', left, top - 20, { color: '#fbbf24', font: SMALL_FONT });
      drawScreenText(ctx, String(MIN_HOUSE), X(MIN_HOUSE), bottom + 6, { color: ECON.muted, align: 'center', font: TINY_FONT });
      drawScreenText(ctx, String(MAX_HOUSE), X(MAX_HOUSE), bottom + 6, { color: ECON.muted, align: 'center', font: TINY_FONT });
      drawScreenText(ctx, '300', X(300), bottom + 6, { color: ECON.muted, align: 'center', font: TINY_FONT });
    },
    [house, seats, prev, series, events, method, alDropped]
  );

  const otherEvents = events.filter((e) => e.state !== AL);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`A House of ${house} seats apportioned by ${METHOD_NAMES[method]} using the 1880 census. Alabama has ${seats[AL]} seats, Texas ${seats[TX]}, Illinois ${seats[IL]}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={seats[AL]} label={`Alabama’s seats (quota ${q[AL].toFixed(3)})`} tone="amber" alarming={alDropped} />
          <DemoStat value={seats[TX]} label={`Texas (quota ${q[TX].toFixed(3)})`} tone="cyan" />
          <DemoStat value={seats[IL]} label={`Illinois (quota ${q[IL].toFixed(3)})`} tone="rose" />
          <DemoStat value={events.length} label={`seat losses as the House grows from ${MIN_HOUSE} to ${MAX_HOUSE}`} alarming={events.length > 0} />
        </div>
        <LabeledSlider label="House size" value={house} min={MIN_HOUSE} max={MAX_HOUSE} step={1} onValueChange={(v) => { setPlaying(false); setHouse(v); }} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Method" options={METHODS.map((m) => ({ value: m, label: METHOD_NAMES[m] }))} value={method} onValueChange={setMethod} />
          <ActionButton primary onClick={() => { if (house >= MAX_HOUSE) setHouse(MIN_HOUSE); setPlaying((p) => !p); }}>
            {playing ? 'Pause' : 'Grow the House'}
          </ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setHouse(house === 299 ? 300 : 299); }}>{house === 299 ? 'Add the 300th seat' : 'Go to 299 seats'}</ActionButton>
        </div>
        <DemoCallout tone={alDropped ? 'rose' : 'indigo'}>
          {alDropped
            ? `One more seat in the House, and Alabama loses one. Its quota rose from ${quotas(POPS, house - 1)[AL].toFixed(3)} to ${q[AL].toFixed(3)}, but every state’s quota rose, and the bigger states’ fractional parts grew faster and overtook Alabama’s in the queue for leftover seats.`
            : method === 'hamilton'
              ? `Under Hamilton’s method, ${events.length} times between ${MIN_HOUSE} and ${MAX_HOUSE} a bigger House costs some state a seat${otherEvents.length ? `, including ${[...new Set(otherEvents.map((e) => CENSUS_1880[e.state].name))].slice(0, 4).join(', ')}` : ''}. Step from 299 to 300 to watch Alabama’s turn.`
              : `${METHOD_NAMES[method]}’s method never takes a seat away as the House grows: a divisor method only ever adds seats. Its price is that a state can occasionally end up outside its quota band.`}
        </DemoCallout>
        <DemoNote>
          Populations are the 1880 census totals for the 38 states. Every state is guaranteed one seat: states whose quota is below one (Nevada, and
          at the smaller sizes Delaware and Oregon) get it first, and the remaining seats are divided by the chosen method. Congress settled on 325 seats, where Hamilton’s and Webster’s methods agreed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
