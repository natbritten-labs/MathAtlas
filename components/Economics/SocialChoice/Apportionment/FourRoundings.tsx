'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { METHOD_NAMES, apportion, quotaViolations, quotas } from '@/lib/economics/social-choice/apportionment';
import { SMALL_FONT, TINY_FONT } from '../shared/palette';
import { METHODS, METHOD_COLOUR, people } from './shared';

/**
 * Four ways to round. Each row is a state: the white tick is its exact
 * quota, the shaded band runs from the quota rounded down to rounded up,
 * and the four coloured beads are the seats each method gives it. A bead
 * outside the band is a quota violation, flagged with a rose halo.
 */

const NAMES = ['Ashford', 'Birchland', 'Cedaria', 'Dunmore', 'Elmstead', 'Firwick'];
const START = [5270, 2410, 1330, 560, 280, 150];
const ROW = 48;

export function FourRoundings() {
  const [pops, setPops] = useState<number[]>(START);
  const [house, setHouse] = useState(25);
  const q = useMemo(() => quotas(pops, house), [pops, house]);
  const seats = useMemo(() => METHODS.map((m) => apportion(m, pops, house)), [pops, house]);
  const violations = METHODS.map((_, k) => quotaViolations(pops, house, seats[k]));
  const total = pops.reduce((a, b) => a + b, 0);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const left = 108;
      const right = width - 20;
      const maxSeat = Math.max(4, Math.ceil(Math.max(...q, ...seats.flat())) + 1);
      const X = (s: number) => left + (s / maxSeat) * (right - left);
      const top = 30;
      // seat grid
      for (let s = 0; s <= maxSeat; s++) {
        ctx.strokeStyle = s % 5 === 0 ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.07)';
        ctx.beginPath();
        ctx.moveTo(X(s), top - 6);
        ctx.lineTo(X(s), top + ROW * pops.length);
        ctx.stroke();
        if (s % (maxSeat > 20 ? 5 : 1) === 0) drawScreenText(ctx, String(s), X(s), top - 20, { color: ECON.muted, align: 'center', font: TINY_FONT });
      }
      pops.forEach((p, i) => {
        const y = top + i * ROW + ROW / 2;
        drawScreenText(ctx, NAMES[i], 10, y - 8, { color: ECON.text, font: '12px ui-sans-serif, system-ui, sans-serif' });
        drawScreenText(ctx, `${((100 * p) / total).toFixed(1)}%`, 10, y + 6, { color: ECON.muted, font: TINY_FONT });
        // quota band
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.fillRect(X(Math.floor(q[i])), y - ROW / 2 + 6, X(Math.ceil(q[i])) - X(Math.floor(q[i])) || 2, ROW - 12);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(X(q[i]), y - ROW / 2 + 4);
        ctx.lineTo(X(q[i]), y + ROW / 2 - 4);
        ctx.stroke();
        METHODS.forEach((m, k) => {
          const s = seats[k][i];
          const by = y - 13.5 + k * 9;
          const bad = violations[k].includes(i);
          ctx.save();
          if (bad) {
            ctx.shadowColor = '#f43f5e';
            ctx.shadowBlur = 14;
          }
          ctx.fillStyle = METHOD_COLOUR[m];
          ctx.beginPath();
          ctx.arc(X(s), by, 4.2, 0, 2 * Math.PI);
          ctx.fill();
          if (bad) {
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(X(s), by, 7, 0, 2 * Math.PI);
            ctx.stroke();
          }
          ctx.restore();
        });
      });
      drawScreenText(ctx, 'seats', right, top + ROW * pops.length + 6, { color: ECON.muted, align: 'right', font: TINY_FONT });
      let lx = left;
      METHODS.forEach((m) => {
        ctx.fillStyle = METHOD_COLOUR[m];
        ctx.beginPath();
        ctx.arc(lx + 4, height - 14, 4, 0, 2 * Math.PI);
        ctx.fill();
        drawScreenText(ctx, METHOD_NAMES[m], lx + 12, height - 14, { color: METHOD_COLOUR[m], baseline: 'middle', font: SMALL_FONT });
        lx += ctx.measureText(METHOD_NAMES[m]).width + 30;
      });
      drawScreenText(ctx, '│ quota', lx, height - 14, { color: '#f8fafc', baseline: 'middle', font: SMALL_FONT });
    },
    [pops, house, q, seats, violations]
  );

  const anyViolation = violations.some((v) => v.length);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: ROW * NAMES.length + 70 }}
        role="img"
        aria-label={`Seats for six states in a house of ${house}. ${METHODS.map((m, k) => `${METHOD_NAMES[m]}: ${seats[k].join(', ')}`).join('. ')}.`}
      />
      <DemoControls>
        <LabeledSlider label="House size" value={house} min={6} max={60} step={1} onValueChange={setHouse} />
        <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {NAMES.map((name, i) => (
            <LabeledSlider
              key={name}
              label={`${name} population`}
              value={pops[i]}
              displayValue={`${people(pops[i] * 1000)}`}
              min={50}
              max={8000}
              step={10}
              onValueChange={(v) => setPops(pops.map((p, k) => (k === i ? v : p)))}
            />
          ))}
        </div>
        <DemoCallout tone={anyViolation ? 'rose' : 'indigo'}>
          {anyViolation
            ? METHODS.filter((_, k) => violations[k].length)
                .map((m) => `${METHOD_NAMES[m]} gives ${violations[METHODS.indexOf(m)].map((i) => NAMES[i]).join(' and ')} a number of seats outside its quota band`)
                .join('; ') + (violations[1].length ? '. Jefferson’s method leans toward big states, which is why small states fought it in the early republic.' : '.')
            : 'Every method keeps every state within its quota band here. Try a bigger house, or make Ashford even larger.'}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setPops(START); setHouse(25); }}>Reset</ActionButton>
          <ActionButton onClick={() => setPops(pops.map(() => 1000))}>Equal states</ActionButton>
        </div>
        <DemoNote>
          Divisor methods are computed by handing out seats one at a time to the state with the highest priority: population ÷ (seats + 1) for
          Jefferson, ÷ (seats + ½) for Webster, ÷ √(seats × (seats + 1)) for Huntington–Hill, which therefore gives every state at least one seat.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
