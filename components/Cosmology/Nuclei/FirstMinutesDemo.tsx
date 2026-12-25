'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { cook, MASS_NUMBER, NUCLEI, STANDARD_NUCLEI } from '@/lib/cosmology/nuclei';
import { Callout, clamp, chart, disc, fmt, INK, Key, LabeledSlider, layout, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const LOOK = [
  { name: 'neutrons', colour: '#94a3b8' },
  { name: 'protons (hydrogen)', colour: '#fb7185' },
  { name: 'deuterium', colour: '#22d3ee' },
  { name: 'tritium', colour: '#a3e635' },
  { name: 'helium-3', colour: '#fb923c' },
  { name: 'helium-4', colour: '#fde047' },
  { name: 'lithium-7', colour: '#a78bfa' },
  { name: 'beryllium-7', colour: '#f0abfc' },
] as const;
const AXES = { x: [0.1, 4e4] as [number, number], y: [1e-12, 3] as [number, number], logX: true, logY: true, xTicks: [0.1, 1, 10, 100, 1000, 1e4], yTicks: [1, 1e-3, 1e-6, 1e-9, 1e-12], xText: (t: number) => (t === 0.1 ? '0.1 s' : t === 1 ? '1 s' : t === 100 ? '100 s' : t === 1e4 ? '3 h' : ''), yText: (v: number) => (v === 1 ? 'all' : `10${{ '-3': '⁻³', '-6': '⁻⁶', '-9': '⁻⁹', '-12': '⁻¹²' }[String(Math.round(Math.log10(v)))]}`), xName: 'time since the bang', yName: 'share of the mass', left: 38 };
const COLS = 9;
const CELLS = COLS * 7;
/** A fixed shuffle, so that helium appears here and there and not in rows. */
const ORDER = Array.from({ length: CELLS }, (_, i) => i).sort((a, b) => ((a * 37 + 11) % 64) - ((b * 37 + 11) % 64) || a - b);
const RANK = ORDER.reduce<number[]>((r, c, i) => ((r[c] = i), r), []);
const clockText = (t: number) => (t < 100 ? `${fmt(t, t < 10 ? 1 : 0)} s` : t < 7200 ? `${fmt(t / 60, 1)} min` : `${fmt(t / 3600, 1)} h`);
/** Nuclei cooking while the universe cools: eight kinds, eleven reactions, solved as you change the recipe. */
export function FirstMinutesDemo() {
  const [log, setLog] = useState(2.45);
  const [logEta, setLogEta] = useState(Math.log10(STANDARD_NUCLEI.eta10));
  const [families, setFamilies] = useState(3);
  const [running, setRunning] = useRunning(false);
  const [beat, setBeat] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const eta10 = 10 ** logEta;
  const h = useMemo(() => cook({ ...STANDARD_NUCLEI, eta10, families }), [eta10, families]);
  const curves = useMemo(() => NUCLEI.map((_, q) => h.steps.filter((s, i) => i % 3 === 0 && s.t > 0.06 && s.t < 4.4e4).map((s) => [s.t, Math.max(1e-14, s.y[q] * MASS_NUMBER[q])] as [number, number])), [h]);
  useSimLoop((dt) => {
    setBeat((b) => b + dt);
    setLog((l) => {
      if (l + dt * 0.45 < 4.6) return l + dt * 0.45;
      setRunning(false);
      return 4.6;
    });
  }, running, box);
  const t = 10 ** log;
  const now = useMemo(() => {
    let [lo, hi] = [0, h.steps.length - 1];
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (h.steps[m].t > t) hi = m;
      else lo = m;
    }
    return h.steps[lo];
  }, [h, t]);
  const share = (q: number) => now.y[q] * MASS_NUMBER[q];
  const T = now.T9;
  const drag = (x: number, w: number, hh: number) => { setRunning(false); setLog(clamp(Math.log10(layout(w, hh, AXES).atX(x)), -1, 4.6)); };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="What the ordinary matter is made of">
            <Stage<true>
              label="Shares of eight kinds of nuclei against time"
              height={(w) => clamp(w * 0.92, 310, 410)}
              pointer={{ start: (x, _y, w, hh) => (drag(x, w, hh), true), move: (x, _y, _s, w, hh) => drag(x, w, hh) }}
              draw={(ctx, w, hh) => {
                const c = chart(ctx, w, hh, AXES);
                curves.forEach((pts, q) => c.curve(pts, LOOK[q].colour, q === 5 || q < 2 ? 2.8 : 1.8));
                c.upright(t, INK.here, [], 1.4);
                NUCLEI.forEach((_, q) => { if (share(q) > 1e-12) c.dot(t, share(q), LOOK[q].colour, 4); });
              }}
            />
          </Panel>
          <Panel title={`${CELLS * 4} particles of it, ${clockText(t)} after the bang`}>
            <Stage
              label="Protons and neutrons, free or joined to helium"
              height={(w) => clamp(w * 0.92, 310, 410)}
              draw={(ctx, w, hh) => {
                const glow = ctx.createRadialGradient(w / 2, hh / 2, 0, w / 2, hh / 2, w * 0.7);
                const heat = clamp((Math.log10(T) + 1.5) / 2.8, 0, 1);
                glow.addColorStop(0, `rgba(${Math.round(255 - 90 * heat)}, ${Math.round(120 + 90 * heat)}, ${Math.round(60 + 195 * heat)}, ${0.06 + 0.32 * heat})`);
                glow.addColorStop(1, 'rgba(10, 10, 26, 0)');
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, w, hh);
                const helium = Math.round(CELLS * share(5));
                const loose = Math.max(1, CELLS - helium) * 4;
                const free = share(0) / Math.max(1e-9, share(0) + share(1));
                const neutrons = Math.round(loose * free);
                const [cw, ch] = [(w - 24) / COLS, (hh - 24) / 7];
                const wob = 1.5 + 4 * heat;
                for (let i = 0; i < CELLS; i++) {
                  const [cx, cy] = [12 + ((i % COLS) + 0.5) * cw, 12 + (Math.floor(i / COLS) + 0.5) * ch];
                  const bound = RANK[i] < helium;
                  if (bound) disc(ctx, cx, cy, 11, 'rgba(253, 224, 71, 0.2)');
                  for (let j = 0; j < 4; j++) {
                    const id = (RANK[i] - helium) * 4 + j;
                    // Spread the free neutrons evenly over the loose particles.
                    const n = bound ? j < 2 : Math.floor(((id + 1) * neutrons) / loose) > Math.floor((id * neutrons) / loose);
                    const r = bound ? 4 : Math.min(cw, ch) * 0.3;
                    const q = (j * Math.PI) / 2 + 0.6 + (bound ? beat * 0.8 : i);
                    const dx = bound ? 0 : wob * Math.sin(beat * (2 + (i % 5)) + 7 * j + i);
                    const dy = bound ? 0 : wob * Math.cos(beat * (2.3 + (i % 4)) + 5 * j + i);
                    disc(ctx, cx + r * Math.cos(q) + dx, cy + r * Math.sin(q) + dy, 3.6, n ? LOOK[0].colour : LOOK[1].colour);
                  }
                }
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>{LOOK.map((l) => <Key key={l.name} colour={l.colour}>{l.name}</Key>)}</Legend>
        <LabeledSlider label="Time since the bang" value={log} min={-1} max={4.6} step={0.01} displayValue={clockText(t)} onValueChange={(v) => { setRunning(false); setLog(v); }} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Ordinary matter: protons and neutrons for every 10 billion photons" value={logEta} min={-0.5} max={1.7} step={0.01} displayValue={fmt(eta10, 1)} onValueChange={setLogEta} />
          <LabeledSlider label="Kinds of neutrino" value={families} min={1} max={8} step={1} onValueChange={setFamilies} />
        </div>
        <PlayButtons running={running} onToggle={() => { if (!running && log >= 4.59) setLog(-1); setRunning(!running); }}>
          <ActionButton onClick={() => { setLog(-1); setRunning(true); }}>From the first tenth of a second</ActionButton>
          <ActionButton onClick={() => { setLogEta(Math.log10(STANDARD_NUCLEI.eta10)); setFamilies(3); }}>Our universe</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={T > 1 ? fmt(T, 1) : fmt(T * 1000, 0)} label={T > 1 ? 'billion degrees' : 'million degrees'} />
          <DemoStat value={`${fmt(100 * share(0), 1)}%`} label="free neutrons now" />
          <DemoStat value={`${fmt(100 * share(5), 1)}%`} label="helium now, by mass" />
          <DemoStat value={`${fmt(100 * h.final.helium, 1)}%`} label="helium in the end" />
        </div>
        <Callout>
          {share(5) < 0.01 ? (T > 9 ? <>Too hot. Neutrons and protons change into each other all the time, and anything they build is smashed at once.</> : <>Cool enough for helium, one would think, but there is a queue. The first step is deuterium, a proton with one neutron, and photons break it as fast as it forms. Meanwhile neutrons decay.</>) : share(5) < 0.97 * (h.final.helium - 0.0045) ? <>The queue is moving. Deuterium survives at last, and within minutes nearly every neutron is locked up in helium.</> : <>It is over: {fmt(100 * share(5), 0)}% helium, nearly all the rest hydrogen, and traces of deuterium, helium-3 and lithium. Two charged nuclei now need more speed to touch than the heat gives them. Heavier elements will have to wait for stars.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Solved in your browser with measured reaction rates. The neutron has a mean lifetime of 878.4 seconds. The last figure includes a small correction to the final helium, 0.45%, from more exact calculations.</p>
      </DemoControls>
    </DemoFrame>
  );
}
