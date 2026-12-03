'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type Rule, type Trial, ISING_TC, createLattice, flipCost, heatBathChance, metropolisChance, neighbourSum, tryFlip, uniform } from '@/lib/thermo/ising';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { UNITS, UP, squareIn } from './shared';

/** One spin and its four neighbours: the whole rule, with its numbers. */

const L = 10;
const DOWN_ARROW = INK.cold;
const RULES: { value: Rule; label: string }[] = [
  { value: 'metropolis', label: 'Metropolis' },
  { value: 'heat-bath', label: 'Heat bath' },
];
const CASES = [4, 3, 2, 1, 0];

function chanceOf(rule: Rule, cost: number, T: number): number {
  return rule === 'metropolis' ? metropolisChance(cost, T) : heatBathChance(cost, T);
}

/** How many of the four neighbours agree with the spin. */
const agreeing = (s: number, sum: number) => (4 + s * sum) / 2;

export function RulePanel() {
  const [T, setT] = useState(2);
  const [h, setH] = useState(0);
  const [rule, setRule] = useState<Rule>('metropolis');
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(0);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const lat = useRef<ReturnType<typeof createLattice> | null>(null);
  if (!lat.current) {
    lat.current = createLattice(L, 5, 'up');
    // A patch to begin with, so that every case can be found.
    for (let y = 3; y < 7; y++) for (let x = 2; x < 6; x++) lat.current.s[x + L * y] = -1;
    lat.current.s[7 + L * 8] = -1;
  }
  const lattice = lat.current;
  const state = useRef({ site: 2 + L * 3, last: null as (Trial & { site: number; agree: number }) | null, clock: 0 });
  /** Tries and flips by [spin up or down] and number of agreeing neighbours, for a given setting. */
  const counts = useRef({ key: '', tries: new Float64Array(10), flips: new Float64Array(10) });
  const key = `${T} ${h} ${rule}`;
  if (counts.current.key !== key) counts.current = { key, tries: new Float64Array(10), flips: new Float64Array(10) };

  const attempt = (site: number) => {
    const spin = lattice.s[site];
    const agree = agreeing(spin, neighbourSum(lattice, site));
    const trial = tryFlip(lattice, site, { T, h }, rule);
    const k = (spin > 0 ? 5 : 0) + agree;
    counts.current.tries[k]++;
    if (trial.flipped) counts.current.flips[k]++;
    state.current.last = { ...trial, site, agree };
    state.current.site = site;
  };
  const random = () => attempt(Math.floor(uniform(lattice) * lattice.N));
  useAnimationLoop((dt) => {
    if (fast) for (let k = 0; k < 400; k++) random();
    else {
      state.current.clock += dt * 2.5;
      if (state.current.clock < 1) return;
      state.current.clock = 0;
      random();
    }
    redraw();
  }, running && visible);

  const { site, last } = state.current;
  const spin = lattice.s[site];
  const sum = neighbourSum(lattice, site);
  const agree = agreeing(spin, sum);
  const cost = flipCost(spin, sum, 1, h);
  const chance = chanceOf(rule, cost, T);
  const just = last && last.site === site ? last : null;

  const gridRef = useCanvas(
    (ctx, w, hh) => {
      const f = squareIn(w, hh, 14);
      const p = f.side / L;
      const centre = (i: number): [number, number] => [f.x + ((i % L) + 0.5) * p, f.y + (Math.floor(i / L) + 0.5) * p];
      const [sx, sy] = centre(site);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(sx - p / 2, sy - p / 2, p, p);
      for (let k = 4 * site; k < 4 * site + 4; k++) {
        const j = lattice.nb[k];
        const [nx, ny] = centre(j);
        // The bond, drawn out of the far edge when the neighbour is round the back.
        const dx = k % 4 === 0 ? p : k % 4 === 1 ? -p : 0;
        const dy = k % 4 === 2 ? p : k % 4 === 3 ? -p : 0;
        const like = lattice.s[j] === spin;
        line(ctx, sx + dx * 0.28, sy + dy * 0.28, sx + dx * 0.72, sy + dy * 0.72, like ? INK.free : INK.pressure, 4);
        ctx.strokeStyle = like ? INK.free : INK.pressure;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(nx - p / 2 + 2, ny - p / 2 + 2, p - 4, p - 4);
      }
      for (let i = 0; i < lattice.N; i++) {
        const [cx, cy] = centre(i);
        const up = lattice.s[i] > 0;
        arrow(ctx, cx, cy + (up ? 1 : -1) * p * 0.3, 0, (up ? -1 : 1) * p * 0.6, up ? UP : DOWN_ARROW, i === site ? 3.5 : 2);
      }
    },
    [tick, T, h, rule],
  );

  const chanceRef = useCanvas(
    (ctx, w, hh) => {
      const plot = makePlot(w, hh, [-0.6, 4.6], [0, 1.06], { left: 54, right: 12, top: 30, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4], [0, 0.5, 1], { xLabel: 'neighbours that agree with it', yLabel: 'chance to turn over', fmtY: (v) => fixed(v, 1) });
      const signs = h === 0 ? [spin] : [1, -1];
      for (const up of signs) {
        const colour = h === 0 ? INK.exact : up > 0 ? UP : DOWN_ARROW;
        const pts = [0, 1, 2, 3, 4].map((a): [number, number] => [a, chanceOf(rule, flipCost(1, 2 * a - 4, 1, h * up), T)]);
        drawCurve(ctx, plot, pts, colour, 1.5, [5, 4]);
        for (const [a, c] of pts) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(plot.x(a), plot.y(c), 6, 0, 2 * Math.PI);
          ctx.stroke();
          // What has actually happened, so far.
          const ks = h === 0 ? [a, 5 + a] : [up > 0 ? 5 + a : a];
          const tries = ks.reduce((t, k) => t + counts.current.tries[k], 0);
          const flips = ks.reduce((t, k) => t + counts.current.flips[k], 0);
          if (tries >= 10) errorDot(ctx, plot, a, flips / tries, Math.sqrt((flips / tries) * (1 - flips / tries) / tries), INK.measured, 3);
        }
      }
      disc(ctx, plot.x(agree), plot.y(chance), 5, INK.accent);
      label(ctx, 'rings: the rule; dots: what has happened', plot.left, 14, INK.dim, 'left', SMALL);
    },
    [tick, T, h, rule],
  );

  const drawRef = useCanvas(
    (ctx, w, hh) => {
      // The throw: a number between 0 and 1, and the stretch of it that means “turn over”.
      const x0 = 16;
      const width = w - 32;
      const y = hh - 34;
      const c = just ? just.chance : chance;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(x0, y - 12, width, 24);
      ctx.fillStyle = INK.accentSoft;
      ctx.fillRect(x0, y - 12, width * c, 24);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(x0, y - 12, width, 24);
      label(ctx, '0', x0, y + 22, INK.dim, 'center', SMALL);
      label(ctx, '1', x0 + width, y + 22, INK.dim, 'center', SMALL);
      label(ctx, 'random number drawn', x0 + width / 2, y + 22, INK.dim, 'center', SMALL);
      if (just) {
        disc(ctx, x0 + width * just.draw, y, 6, just.flipped ? INK.accent : INK.measured);
        label(ctx, `drew ${fixed(just.draw, 3)}, ${just.draw < just.chance ? 'below' : 'above'} ${fixed(just.chance, 3)}: ${just.flipped ? 'it turned over' : 'it stayed'}`, x0, 18, just.flipped ? INK.accent : INK.text, 'left');
      } else label(ctx, `turns over if the number is below ${fixed(chance, 3)}`, x0, 18, INK.text, 'left');
    },
    [tick, T, h, rule],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={gridRef}
          className="h-[340px] w-full cursor-pointer sm:h-[380px]"
          role="img"
          aria-label={`Ten by ten arrows. The chosen one has ${agree} neighbours that agree. Tap another to choose it.`}
          onClick={(e) => {
            const el = e.currentTarget;
            const f = squareIn(el.clientWidth, el.clientHeight, 14);
            const [px, py] = pointerPos(e);
            const x = Math.floor(((px - f.x) / f.side) * L);
            const y = Math.floor(((py - f.y) / f.side) * L);
            if (x < 0 || y < 0 || x >= L || y >= L) return;
            state.current.site = x + L * y;
            state.current.last = null;
            setRunning(false);
            redraw();
          }}
        />
        <div>
          <canvas ref={chanceRef} className="h-[270px] w-full" role="img" aria-label="Chance to turn over against the number of agreeing neighbours, by the rule and as counted." />
          <canvas ref={drawRef} className="h-[105px] w-full" role="img" aria-label={just ? `The random number drawn was ${fixed(just.draw, 3)}; the spin ${just.flipped ? 'turned over' : 'stayed'}.` : 'No number drawn yet.'} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              attempt(site);
              redraw();
            }}
          >
            Try this spin
          </ActionButton>
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => {
              random();
              redraw();
            }}
            onReset={() => {
              lat.current = null;
              state.current.last = null;
              counts.current.key = '';
              setRunning(false);
              redraw();
            }}
          />
          <OptionGroup
            options={[
              { value: 0, label: 'One by one' },
              { value: 1, label: 'Fast' },
            ]}
            value={fast}
            onValueChange={setFast}
            aria-label="Speed"
          />
          <OptionGroup options={RULES} value={rule} onValueChange={setRule} aria-label="Rule" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature, J/k (critical: 2.269)" value={T} displayValue={fixed(T, 2)} min={0} max={6} step={0.05} onValueChange={setT} tone="rose" />
          <LabeledSlider label="Field h" value={h} displayValue={`${h > 0 ? '+' : ''}${fixed(h, 1)} J`} min={-3} max={3} step={0.1} onValueChange={setH} tone="fuchsia" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${agree} of 4`} label={`neighbours agree with the chosen spin, which is ${spin > 0 ? 'up' : 'down'}`} />
          <DemoStat value={`${cost > 0 ? '+' : ''}${sig(cost, 3)} J`} label={h === 0 ? `energy to turn it over, 2J × (${agree} agreeing − ${4 - agree} not)` : `energy to turn it over, 2J × (${agree} agreeing − ${4 - agree} not) ${spin * h >= 0 ? '+' : '−'} 2 × ${fixed(Math.abs(h), 1)} J for the field`} tone="orange" />
          <DemoStat value={fixed(chance, 4)} label={rule === 'metropolis' ? 'chance: 1 if that saves energy, or else e^{−ΔE/kT}' : 'chance: 1/(1 + e^{ΔE/kT})'} tone="teal" />
          <DemoStat value={fixed(T, 2)} label={`temperature, ${T < ISING_TC ? 'below' : 'above'} critical`} tone="rose" />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-4 font-normal">neighbours that agree</th>
                <th className="py-1 pr-4 font-normal">energy to turn over (no field)</th>
                <th className="py-1 pr-4 font-normal">chance, Metropolis</th>
                <th className="py-1 font-normal">chance, heat bath</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {CASES.map((a) => {
                const c = flipCost(1, 2 * a - 4);
                return (
                  <tr key={a} className={a === agree ? 'text-module' : ''}>
                    <td className="py-1 pr-4">{a}</td>
                    <td className="py-1 pr-4">{`${c > 0 ? '+' : ''}${fixed(c, 0)} J`}</td>
                    <td className="py-1 pr-4">{fixed(metropolisChance(c, T), 4)}</td>
                    <td className="py-1">{fixed(heatBathChance(c, T), 4)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {T === 0
            ? 'At absolute zero nothing that costs energy happens. A spin with two neighbours each way can still turn over for nothing.'
            : h !== 0
              ? `The field adds ${spin * h > 0 ? 'to the price, because this spin already points its way' : 'its weight on the other side, because this spin points against it'}. The neighbours ${agree === 2 ? 'are evenly split, so the field decides' : 'and the field together decide'}: turning over ${cost > 0 ? `costs ${sig(cost, 3)} J` : cost < 0 ? `gives back ${sig(-cost, 3)} J` : 'costs nothing'}.`
              : agree === 4
              ? `This spin is surrounded by its own kind. Turning it over would break four bonds, and at this temperature that gets through ${chance > 0.001 ? `${sig(100 * chance, 2)}% of the time` : 'hardly ever'}. All the model’s order comes from this number being small.`
              : agree < 2
                ? 'This spin disagrees with most of its neighbours, so turning it over gives energy back to the bath. Metropolis’s rule always accepts that; the heat bath nearly always.'
                : agree === 2
                  ? 'Two neighbours each way: the energy does not care. A spin at the corner of a patch is like this, and it is how patches change shape.'
                  : 'Three neighbours agree: this is a spin on the flat side of a patch. Turning it over costs 4 J, and begins a dent.'}
        </DemoCallout>
        <Legend>
          <Key colour={UP}>up</Key>
          <Key colour={DOWN_ARROW}>down</Key>
          <Key colour={INK.free}>a bond that is satisfied</Key>
          <Key colour={INK.pressure}>a bond that is broken</Key>
          <Key colour={INK.measured}>share turned over, counted from ten tries up, with its scatter</Key>
        </Legend>
        <DemoNote>
          {UNITS} Both rules make the chance to go from up to down, over the chance to come back, equal to e<sup>−ΔE/kT</sup>. That is detailed balance, and it is enough to bring the lattice to the Boltzmann distribution in the end. The spin at an edge has its
          neighbour at the opposite edge.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
