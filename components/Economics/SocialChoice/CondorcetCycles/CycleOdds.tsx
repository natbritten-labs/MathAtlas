'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { condorcetWinner, randomProfile, seededRandom, type Culture } from '@/lib/economics/social-choice/profiles';
import { CANDIDATE, SMALL_FONT, TINY_FONT } from '../shared/palette';

/**
 * How often is there no Condorcet winner? Elections stream past as tiles:
 * coloured by the Condorcet winner when there is one, glowing rose when
 * the majority goes round in a cycle. Underneath, the running estimate for
 * every electorate size draws the curve; under the impartial culture it
 * climbs toward a limit that grows with the number of candidates.
 */

const HEIGHT = 440;
const N_OPTIONS = [3, 5, 7, 9, 15, 25, 51, 101, 201, 501];
/** Probability of no Condorcet winner as voters → ∞ under the impartial culture (Gehrlein and Fishburn). */
const LIMIT: Record<number, number> = { 3: 0.0877, 4: 0.1755, 5: 0.2513, 6: 0.3152, 7: 0.3692 };
const MAX_TRIALS = 4000;
const BUDGET_MS = 9;

interface Estimates {
  trials: number[];
  none: number[];
}

export function CycleOdds() {
  const [m, setM] = useState(3);
  const [nIndex, setNIndex] = useState(0);
  const [culture, setCulture] = useState<Culture>('impartial');
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  const rand = useRef(seededRandom(2024));
  const store = useRef(new Map<string, Estimates>());
  const tiles = useRef<number[]>([]);
  const key = `${m}-${culture}`;
  if (!store.current.has(key)) store.current.set(key, { trials: N_OPTIONS.map(() => 0), none: N_OPTIONS.map(() => 0) });
  const est = store.current.get(key)!;
  const n = N_OPTIONS[nIndex];
  const frames = useRef(0);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      // mosaic of recent elections
      const cell = 11;
      const cols = Math.floor((width - 20) / cell);
      const rows = 12;
      const x0 = (width - cols * cell) / 2;
      const y0 = 14;
      const show = tiles.current.slice(-cols * rows);
      show.forEach((w, i) => {
        const x = x0 + (i % cols) * cell;
        const y = y0 + Math.floor(i / cols) * cell;
        if (w < 0) {
          ctx.save();
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 8;
          ctx.fillStyle = '#fb7185';
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
          ctx.restore();
        } else {
          ctx.fillStyle = w < CANDIDATE.length ? CANDIDATE[w] : '#94a3b8';
          ctx.globalAlpha = 0.28;
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
          ctx.globalAlpha = 1;
        }
      });
      const mosaicBottom = y0 + rows * cell;
      drawScreenText(ctx, `latest elections with ${n} voters: tile colour = Condorcet winner, bright rose = cycle`, x0, mosaicBottom + 4, { color: ECON.muted, font: TINY_FONT });
      // chart of the estimate against the number of voters (log scale)
      const left = 48;
      const right = width - 16;
      const top = mosaicBottom + 34;
      const bottom = height - 30;
      const yMax = culture === 'impartial' ? Math.max(0.12, (LIMIT[m] ?? 0.4) * 1.25) : 0.12;
      const lx = (v: number) => left + ((Math.log(v) - Math.log(3)) / (Math.log(501) - Math.log(3))) * (right - left);
      const ly = (p: number) => bottom - (p / yMax) * (bottom - top);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const step = yMax > 0.3 ? 0.1 : yMax > 0.15 ? 0.05 : 0.02;
      for (let p = 0; p <= yMax + 1e-9; p += step) {
        ctx.moveTo(left, ly(p));
        ctx.lineTo(right, ly(p));
        drawScreenText(ctx, `${Math.round(p * 100)}%`, left - 6, ly(p), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
      }
      ctx.stroke();
      N_OPTIONS.forEach((v) => drawScreenText(ctx, String(v), lx(v), bottom + 6, { color: v === n ? ECON.text : ECON.muted, align: 'center', font: TINY_FONT }));
      drawScreenText(ctx, 'number of voters', right, bottom + 18, { color: ECON.muted, align: 'right', font: TINY_FONT });
      drawScreenText(ctx, 'chance of no Condorcet winner', left, top - 18, { color: ECON.text, font: SMALL_FONT });
      if (culture === 'impartial' && LIMIT[m]) {
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.6)';
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(left, ly(LIMIT[m]));
        ctx.lineTo(right, ly(LIMIT[m]));
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, `limit for huge electorates ≈ ${(LIMIT[m] * 100).toFixed(1)}%`, right, ly(LIMIT[m]) - 16, { color: ECON.equilibrium, align: 'right', font: TINY_FONT });
      }
      // estimates with a ±2 standard error band
      const pts = N_OPTIONS.map((v, i) => ({ v, t: est.trials[i], p: est.trials[i] ? est.none[i] / est.trials[i] : NaN }));
      ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
      ctx.beginPath();
      const ok = pts.filter((q) => q.t > 20);
      ok.forEach((q, i) => {
        const se = Math.sqrt((q.p * (1 - q.p)) / q.t);
        const y = ly(Math.min(yMax, q.p + 2 * se));
        if (i) ctx.lineTo(lx(q.v), y);
        else ctx.moveTo(lx(q.v), y);
      });
      for (let i = ok.length - 1; i >= 0; i--) {
        const q = ok[i];
        const se = Math.sqrt((q.p * (1 - q.p)) / q.t);
        ctx.lineTo(lx(q.v), ly(Math.max(0, q.p - 2 * se)));
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      ok.forEach((q, i) => (i ? ctx.lineTo(lx(q.v), ly(Math.min(yMax, q.p))) : ctx.moveTo(lx(q.v), ly(Math.min(yMax, q.p)))));
      ctx.stroke();
      ok.forEach((q) => {
        ctx.beginPath();
        ctx.arc(lx(q.v), ly(Math.min(yMax, q.p)), q.v === n ? 6 : 3.5, 0, 2 * Math.PI);
        ctx.fillStyle = q.v === n ? '#f8fafc' : '#fb7185';
        ctx.fill();
      });
    },
    [m, n, culture, key]
  );

  useAnimationFrame(() => {
    // settle once every estimate is precise enough
    if (est.trials[nIndex] >= 20000 && Math.min(...est.trials) >= MAX_TRIALS) return;
    const t0 = performance.now();
    const r = rand.current;
    // most of the time goes to the selected electorate size, the rest fills in the curve
    while (performance.now() - t0 < BUDGET_MS) {
      const focus = est.trials[nIndex] < MAX_TRIALS * 2 || frames.current % 3 === 0;
      let i = nIndex;
      if (!focus) {
        i = est.trials.indexOf(Math.min(...est.trials));
        if (est.trials[i] >= MAX_TRIALS) i = nIndex;
      }
      const w = condorcetWinner(randomProfile(m, N_OPTIONS[i], r, culture));
      est.trials[i]++;
      if (w === null) est.none[i]++;
      if (i === nIndex) tiles.current.push(w ?? -1);
      frames.current++;
    }
    if (tiles.current.length > 2000) tiles.current = tiles.current.slice(-1000);
    redraw();
    setTick((k) => (k + 1) % 1000000);
  }, running);

  const trials = est.trials[nIndex];
  const p = trials ? est.none[nIndex] / trials : 0;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Simulated elections with ${m} candidates and ${n} voters: ${trials ? (p * 100).toFixed(1) : '0'} percent have no Condorcet winner after ${trials} elections.`}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={trials ? `${(p * 100).toFixed(1)}%` : '…'} label="elections with no Condorcet winner" tone="rose" />
          <DemoStat value={trials.toLocaleString('en-US')} label="elections simulated at this size" />
          <DemoStat value={culture === 'impartial' && LIMIT[m] ? `${(LIMIT[m] * 100).toFixed(1)}%` : '—'} label="limit for very many voters" tone="amber" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Voters" value={nIndex} displayValue={n} min={0} max={N_OPTIONS.length - 1} step={1} onValueChange={(v) => { setNIndex(v); tiles.current = []; }} />
          <LabeledSlider label="Candidates" value={m} min={3} max={7} step={1} onValueChange={(v) => { setM(v); tiles.current = []; }} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="How voters' rankings are generated"
            options={[
              { value: 'impartial', label: 'Random rankings' },
              { value: 'spatial', label: 'Voters on an issue map' },
            ]}
            value={culture}
            onValueChange={(v) => { setCulture(v); tiles.current = []; }}
          />
          <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Resume'}</ActionButton>
        </div>
        <DemoCallout>
          {culture === 'impartial' ? (
            <>
              With every ranking equally likely, cycles are not a curiosity: with {m} candidates and {n} voters about{' '}
              {trials ? Math.round(p * 100) : '…'}% of elections have no Condorcet winner, and more candidates make it worse.
            </>
          ) : (
            <>
              When voters and candidates sit on a two-dimensional map of issues and voters prefer nearby candidates, cycles become rare. Real
              electorates are somewhere in between, which is why actual cycles are uncommon but not unknown.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          “Random rankings” is the impartial culture: each voter’s ranking is drawn uniformly and independently. “Voters on an issue map” draws
          voters and candidates from a two-dimensional normal distribution and ranks candidates by distance. The shaded band is about two
          standard errors either side of each estimate.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
