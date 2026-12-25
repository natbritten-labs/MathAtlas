'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import type { Box } from '@/lib/cosmology/nbody';
import { grownToday, ripple, transfer } from '@/lib/cosmology/structure';
import { OURS } from '@/lib/cosmology/universe';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, PlayButtons, SMALL, Stage, trace } from '../shared/kit';
import { useBox } from './useBox';
import { paintBox } from './paintBox';

const SIDE = 20;
const COLD = { matter: 0.315, baryons: 0.049, h: 0.674, streaming: 0 };
/**
 * Length in Mpc/h that enters the cutoff for a particle of the given mass, keV, that was once in
 * balance with the rest: M. Viel et al., Phys. Rev. D 71, 063534 (2005), equation 7.
 */
const streaming = (keV: number) => (0.049 * keV ** -1.11 * (0.266 / 0.25) ** 0.11 * (0.674 / 0.7) ** 1.22) / 0.35;
/** The same ripples with slow and with fast dark matter. */
export function ColdOrWarmDemo() {
  const [log, setLog] = useState(-0.6);
  const [seed, setSeed] = useState(3);
  const keV = 10 ** log;
  const box = useRef<HTMLDivElement>(null);
  const grown = useMemo(() => grownToday(OURS), []);
  const warm = { ...COLD, streaming: streaming(keV) };
  const sim = useBox(() => [COLD, warm].map((mix) => ({ dim: 2, side: 256, mesh: 256, width: SIDE, u: OURS, mix, loud: 1, seed })), `${log}|${seed}`, box);
  const pictures = useRef<{ v: number; cv: HTMLCanvasElement[] }>({ v: -1, cv: [] });
  const draw = (i: 0 | 1) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    if (!sim.ready) return label(ctx, 'Growing…', w / 2, h / 2, INK.dim, 'center', SMALL);
    if (pictures.current.v !== sim.version) {
      pictures.current = { v: sim.version, cv: sim.boxes.map((b: Box, j) => { const cv = pictures.current.cv[j] ?? document.createElement('canvas'); paintBox(b, cv); return cv; }) };
    }
    const side = Math.max(w, h);
    ctx.drawImage(pictures.current.cv[i], (w - side) / 2, (h - side) / 2, side, side);
  };
  // Scale on which half of the ripples' strength is gone, and the mass inside a ball of half that wavelength.
  const half = useMemo(() => {
    let k = 0.01;
    while (k < 1e4 && (transfer(k, { ...COLD, streaming: streaming(keV) }) / transfer(k, COLD)) ** 2 > 0.25) k *= 1.01;
    return k;
  }, [keV]);
  const mass = ((4 / 3) * Math.PI * (Math.PI / half) ** 3 * 2.775e11 * 0.315) / 0.674;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Cold: heavy, slow particles"><Stage label="Web of cold dark matter" height={(w) => clamp(w * 0.85, 280, 400)} draw={draw(0)} /></Panel>
          <Panel title={`Your particles: ${keV < 1 ? `${fmt(keV * 1000, 0)} eV` : `${fmt(keV, 1)} keV`}`}><Stage label="Web of the chosen dark matter" height={(w) => clamp(w * 0.85, 280, 400)} draw={draw(1)} /></Panel>
        </Pair>
      </div>
      <Stage
        label="Strength of the ripples on each scale for both kinds of dark matter"
        height={() => 210}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [100, 0.05], y: [0.003, 300], logX: true, logY: true, xTicks: [100, 10, 1, 0.1], xText: (v) => String(v), yTicks: [0.01, 1, 100], xName: 'size of the ripples, Mpc', yName: 'how strong they would be today', left: 42 });
          const k = (size: number) => Math.PI / (size * 0.674);
          c.curve(trace((s) => ripple(k(s), COLD, grown), 0.05, 100, 160, true), INK.dark, 2.6);
          c.curve(trace((s) => Math.max(1e-5, ripple(k(s), { ...COLD, streaming: streaming(keV) }, grown)), 0.05, 100, 160, true), INK.model, 2.6);
          c.upright(Math.PI / half / 0.674, INK.here, [4, 5], 1.2);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.dark}>cold</Key>
          <Key colour={INK.model}>your particles</Key>
          <Key colour={INK.here} dashed>ripples cut to a quarter</Key>
        </Legend>
        <LabeledSlider label="Weight of a dark matter particle" value={log} min={-1.3} max={1} step={0.02} displayValue={keV < 1 ? `${fmt(keV * 1000, 0)} eV` : `${fmt(keV, 1)} keV`} onValueChange={setLog} />
        <PlayButtons running={sim.playing} onToggle={sim.toggle}>
          <ActionButton onClick={sim.replay}>Grow both from the start</ActionButton>
          <ActionButton onClick={sim.finish}>Jump to today</ActionButton>
          <ActionButton onClick={() => setSeed((s) => (s % 999) + 1)}>Other ripples</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt((Math.PI / half / 0.674) * 3.2616, Math.PI / half < 3 ? 1 : 0)} m ly`} label="smaller ripples than this are mostly gone" />
          <DemoStat value={mass > 1e12 ? `${fmt(mass / 1e12, mass > 1e13 ? 0 : 1)} trillion` : mass > 1e9 ? `${fmt(mass / 1e9, mass > 1e10 ? 0 : 1)} billion` : `${fmt(mass / 1e6, 0)} million`} label="suns: lighter objects hardly form on their own" />
        </div>
        <Callout>
          {keV < 0.12 ? <>Fast particles run out of every small hollow before it can grow. Known neutrinos are far lighter still, at least a hundred times. A universe filled with them would have had to form great clusters first, and galaxies late, by breaking up. We see the opposite.</> : keV < 1.5 ? <>The large threads are the same in both, but the beads on them are missing in the second. The Milky Way has dozens of small companions, and they would hardly exist.</> : keV < 5.7 ? <>Now the difference is hard to see here. Astronomers look for it in the thinnest gas, in the light of distant quasars. In 2023 this ruled out such particles lighter than 5.7 keV.</> : <>To the eye there is no difference, and so far no measurement has found one either. Dark matter may be as cold as this or colder. That is all we know about its speed.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Both squares are 97 million light years wide and begin with the same ripples, apart from the ones that fast particles wash out. The weight holds for particles that were once in balance with ordinary matter; others may be lighter and still cold. An electron has 511 keV. Limit: V. Iršič and colleagues, 95% confidence.</p>
      </DemoControls>
    </DemoFrame>
  );
}
