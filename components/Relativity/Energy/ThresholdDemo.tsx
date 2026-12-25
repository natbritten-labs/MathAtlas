'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { availableEnergy, burst, PARTICLES, thresholdKinetic } from '@/lib/relativity/particles';
import { BOLD, Callout, clamp, disc, drawCurve, fmt, Grip, INK, Key, label, LabeledSlider, Legend, line, makePlot, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const mp = PARTICLES.proton.mass;
const GOALS = {
  antiproton: { name: 'an antiproton', need: 4 * mp, why: 'It must come with an extra proton, so four particles of proton mass leave.' },
  z: { name: 'a Z boson', need: 2 * mp + PARTICLES.z.mass, why: 'The two protons are counted among the products.' },
  higgs: { name: 'a Higgs boson', need: 2 * mp + PARTICLES.higgs.mass, why: 'The two protons are counted among the products.' },
  top: { name: 'a pair of top quarks', need: 2 * mp + 2 * PARTICLES.top.mass, why: 'The heaviest particle known, and it comes in pairs.' },
};
/** Proton machines and one cosmic ray: energy per beam particle in GeV. */
const PIECES: Record<keyof typeof GOALS, readonly { name: string; mass: number; made?: boolean }[]> = {
  antiproton: [{ name: 'p̄', mass: mp, made: true }, { name: 'p', mass: mp, made: true }, { name: 'p', mass: mp }, { name: 'p', mass: mp }],
  z: [{ name: 'Z', mass: PARTICLES.z.mass, made: true }, { name: 'p', mass: mp }, { name: 'p', mass: mp }],
  higgs: [{ name: 'H', mass: PARTICLES.higgs.mass, made: true }, { name: 'p', mass: mp }, { name: 'p', mass: mp }],
  top: [{ name: 't', mass: PARTICLES.top.mass, made: true }, { name: 't̄', mass: PARTICLES.top.mass, made: true }, { name: 'p', mass: mp }, { name: 'p', mass: mp }],
};
const BUMP = [{ name: 'p', mass: mp }, { name: 'p', mass: mp }] as const;
const MACHINES = [
  { name: 'Bevatron 1954', e: 6.2, both: false },
  { name: 'Tevatron', e: 980, both: true },
  { name: 'LHC', e: 6800, both: true },
  { name: 'cosmic ray 1991', e: 3.2e11, both: false },
];
const LO = 0;
const HI = 12;
/** 938 MeV, 6.2 GeV, 14 TeV: energies as they are said. */
const say = (gev: number): string => {
  for (const [u, n] of [[1e9, 'EeV'], [1e6, 'PeV'], [1e3, 'TeV']] as const) if (gev >= u) return `${fmt(gev / u, gev / u < 10 ? 1 : 0)} ${n}`;
  return `${fmt(gev, gev < 10 ? 2 : gev < 100 ? 1 : 0)} GeV`;
};
const M = { left: 48, right: 16, top: 26, bottom: 42 };

/** How much of a beam's energy can become new mass: against a target at rest, or head-on. */
export function ThresholdDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState(0.72);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setQ((v) => (v + dt / 3.4) % 1), running, box);
  const [logE, setLogE] = useState(1.6);
  const [how, setHow] = useState<'target' | 'headon'>('target');
  const [goal, setGoal] = useState<keyof typeof GOALS>('antiproton');
  const E = 10 ** logE + mp;
  const fixed = (e: number) => availableEnergy(mp, e, mp);
  const headOn = (e: number) => 2 * e;
  const got = how === 'target' ? fixed(E) : headOn(E);
  const { need, name, why } = GOALS[goal];
  const beamForTarget = thresholdKinetic(mp, mp, need);
  const beamForHeadOn = need / 2 - mp;
  const enough = got >= need;
  const beam = Math.sqrt(Math.max(0, E * E - mp * mp)) / E;
  // The centre of the collision drifts along with a beam that hits a target.
  const drift = how === 'target' ? Math.sqrt(Math.max(0, E * E - mp * mp)) / (E + mp) : 0;
  const pieces: readonly { name: string; mass: number; made?: boolean }[] = enough ? PIECES[goal] : BUMP;
  const out = burst(got, pieces.map((p) => p.mass), drift, enough ? 1.1 : 0.7);
  const plot = (w: number, h: number) => makePlot(w, h, [LO, HI], [0, 6.5], M);
  const curve = (f: (e: number) => number) => Array.from({ length: 121 }, (_, i) => LO + ((HI - LO) * i) / 120).map((l) => [l, Math.log10(f(10 ** l + mp))] as [number, number]);
  const set = (l: number) => setLogE(clamp(Math.round(l * 100) / 100, LO, HI));

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={enough ? `The collision: ${name} flies out` : 'The collision: two protons bounce off each other'}
          height={() => 190}
          draw={(ctx, w, h) => {
            const [cx, cy] = [w * (how === 'target' ? 0.32 : 0.5), h / 2 + 4];
            // The fastest piece just reaches the edge of the picture.
            const reach = Math.min((w - cx - 16) / 0.6, (h / 2 - 34) / (0.6 * Math.max(0.05, ...out.map((v) => Math.abs(v.y)))));
            const s = q - 0.4;
            const ball = (x: number, y: number, n: string, colour: string, r: number) => {
              disc(ctx, x, y, r, colour);
              // Plain text: the usual dark rim would fill the ball.
              ctx.fillStyle = INK.background;
              ctx.font = BOLD;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(n, x, y + 1);
            };
            if (s < 0) {
              ball(cx + s * reach * beam - 9, cy, 'p', INK.mover, 10);
              ball(cx + (how === 'target' ? 9 : 9 - s * reach * beam), cy, 'p', how === 'target' ? INK.home : INK.mover, 10);
            } else {
              if (s < 0.1) disc(ctx, cx, cy, 12 + 200 * s, `rgba(253,224,71,${0.5 - 5 * s})`);
              pieces.forEach((p, i) => {
                const [x, y] = [cx + s * reach * out[i].x, cy - s * reach * out[i].y + (i - (pieces.length - 1) / 2) * 7];
                line(ctx, cx, cy, x, y, INK.grid, 1.5);
                ball(x, y, p.name, p.made ? INK.mass : INK.mover, p.mass > 10 ? 14 : 10);
              });
            }
            label(ctx, how === 'target' ? 'beam onto a proton at rest' : 'two equal beams', 8, 13, INK.dim, 'left', SMALL);
            label(ctx, s < 0 ? '' : !enough ? 'no new particle: they only bounce' : how === 'target' ? 'everything flies on' : 'nothing has to fly on', w - 8, h - 10, enough ? INK.mass : INK.data, 'right', SMALL);
          }}
        />
      </div>
      <Stage
        label="Energy available for new particles against beam energy, both logarithmic"
        height={(w) => (w < 560 ? 340 : 400)}
        draw={(ctx, w, h) => {
          const p = plot(w, h);
          for (let k = LO; k <= HI; k += 3) {
            line(ctx, p.x(k), p.top, p.x(k), p.top + p.height, INK.grid);
            label(ctx, `1 ${['GeV', 'TeV', 'PeV', 'EeV', 'ZeV'][k / 3]}`, p.x(k), p.top + p.height + 13, INK.dim, k === HI ? 'right' : 'center', SMALL);
          }
          for (const [k, n] of [[0, '1 GeV'], [1, '10'], [2, '100'], [3, '1 TeV'], [4, '10'], [5, '100'], [6, '1 PeV']] as const) {
            line(ctx, p.left, p.y(k), p.left + p.width, p.y(k), INK.grid);
            label(ctx, n, p.left - 5, p.y(k), INK.dim, 'right', SMALL);
          }
          label(ctx, 'available for new particles', 8, 11, INK.dim, 'left', SMALL);
          label(ctx, 'energy of each beam proton', p.left + p.width / 2, h - 9, INK.text, 'center', SMALL);
          ctx.save();
          ctx.beginPath();
          ctx.rect(p.left, p.top, p.width, p.height);
          ctx.clip();
          drawCurve(ctx, p, curve(headOn), INK.mover, how === 'headon' ? 3.2 : 1.8);
          drawCurve(ctx, p, curve(fixed), INK.home, how === 'target' ? 3.2 : 1.8);
          ctx.restore();
          line(ctx, p.left, p.y(Math.log10(need)), p.left + p.width, p.y(Math.log10(need)), INK.mass, 2, [7, 4]);
          label(ctx, `needed for ${name}`, p.left + p.width - 4, p.y(Math.log10(need)) + 11, INK.mass, 'right', SMALL);
          MACHINES.forEach((m) => {
            const y = Math.log10(m.both ? headOn(m.e) : fixed(m.e + mp));
            disc(ctx, p.x(Math.log10(m.e)), p.y(y), 4.5, INK.event);
            label(ctx, m.name, p.x(Math.log10(m.e)) + (m.both ? -8 : m.e > 1e6 ? -8 : 9), p.y(y) + (m.both ? -7 : m.e > 1e6 ? -11 : 11), INK.event, m.both || m.e > 1e6 ? 'right' : 'left', SMALL);
          });
        }}
        overlay={(w, h) => {
          const p = plot(w, h);
          return <Grip x={p.x(logE)} y={p.y(clamp(Math.log10(got), 0, 6.5))} colour={enough ? INK.exact : INK.data} size={20} name="Energy of the beam" value={say(10 ** logE)} onMove={(x) => set(p.xInv(x))} onNudge={(a, b) => set(logE + 0.05 * (a + b))} />;
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>onto a proton at rest</Key>
          <Key colour={INK.mover}>two beams head-on</Key>
          <Key colour={INK.mass} dashed>energy the products need</Key>
          <Key colour={INK.event} dot>real machines, and one particle from space</Key>
        </Legend>
        <OptionGroup aria-label="Try to make" value={goal} onValueChange={setGoal} options={[{ value: 'antiproton', label: 'Antiproton' }, { value: 'z', label: 'Z boson' }, { value: 'higgs', label: 'Higgs boson' }, { value: 'top', label: 'Top quarks' }]} />
        <OptionGroup aria-label="Arrangement" value={how} onValueChange={setHow} options={[{ value: 'target', label: 'Beam onto a target' }, { value: 'headon', label: 'Two beams head-on' }]} />
        <LabeledSlider label="Energy of motion of each beam proton" value={logE} min={LO} max={HI} step={0.01} displayValue={say(10 ** logE)} onValueChange={setLogE} />
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => set(Math.ceil(100 * Math.log10(how === 'target' ? beamForTarget : beamForHeadOn)) / 100)}>Just enough</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={say(got)} label="available" alarming={!enough} />
          <DemoStat value={say(need)} label={`needed for ${name}`} />
          <DemoStat value={say(beamForTarget)} label="beam needed on a target at rest" />
          <DemoStat value={say(beamForHeadOn)} label="beam needed head-on" />
        </div>
        <Callout>
          {how === 'target' ? (
            enough ? (
              <>
                Enough. A beam of {say(10 ** logE)} on a proton at rest leaves {say(got)} for new particles. {got / (E + mp) < 0.01 ? 'Nearly all of it is locked up:' : `The remaining ${fmt(100 * (1 - got / (E + mp)), 0)}% is locked up:`} momentum must be kept, so whatever is made has to fly on. {why}
              </>
            ) : (
              <>
                Not enough for {name}. On a target at rest the available energy grows only like the square root of the beam’s: a hundred times the beam buys ten times as much. This one needs {say(beamForTarget)}.
              </>
            )
          ) : enough ? (
            <>Head-on, the momenta cancel and everything, {say(got)}, can become new mass. The same feat on a target at rest would take a beam {fmt(beamForTarget / Math.max(1e-9, beamForHeadOn), 0)} times as energetic as the least that is enough here.</>
          ) : (
            <>Head-on nothing is wasted, but {say(got)} is still short of {say(need)}. Raise the beam to {say(beamForHeadOn)}.</>
          )}
        </Callout>
        <DemoNote>
          The picture of the collision shows one simple way for the pieces to part, at their true speeds as shares of c. Inside a proton each quark carries only a share of the energy, so real machines need more than this minimum. The Bevatron at Berkeley was designed for {say(thresholdKinetic(mp, mp, 4 * mp))} and a little over, and found the antiproton in 1955. The cosmic ray, recorded in Utah on 15 October 1991, had about 320 EeV.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
