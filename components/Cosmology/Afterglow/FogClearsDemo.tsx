'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { indexAt, PLANCK, saha, thermal } from '@/lib/cosmology/recombination';
import { Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, layout, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const BOX = 60;
const N = 70;
const AXES = { x: [1800, 700] as [number, number], y: [1e-4, 2] as [number, number], logY: true, xTicks: [1800, 1500, 1200, 900], yTicks: [1, 0.1, 0.01, 0.001, 1e-4], yText: (v: number) => (v >= 0.01 ? `${Math.round(100 * v)}%` : v >= 0.001 ? '0.1%' : '0.01%'), xName: 'redshift: time runs this way →', yName: 'electrons still free', left: 44 };
interface Photon { x: number; y: number; q: number; left: number; trail: [number, number][] }
const drawn = () => -Math.log(1 - Math.random());
/** The universe turns transparent: electrons are caught by nuclei, and light runs free. */
export function FogClearsDemo() {
  const t = useMemo(() => thermal({ ...PLANCK, tau: 0 }), []);
  const [z, setZ] = useState(1400);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const photons = useRef<Photon[]>([]);
  const at = useMemo(() => {
    const index = (zz: number) => clamp((-Math.log(1 + zz) - t.x0) / t.dx, 0, t.n - 1.001);
    const read = (a: Float64Array, zz: number) => { const f = index(zz); const i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); };
    return { read, zOf: (eta: number) => Math.exp(-(t.x0 + indexAt(t, eta) * t.dx)) - 1 };
  }, [t]);
  const curves = useMemo(() => {
    const zs = Array.from({ length: 111 }, (_, i) => 1800 - 10 * i);
    // Hydrogen nuclei per cubic metre today: critical density × Ω_b × (1 − helium) / m_H.
    const n0 = 11.236 * PLANCK.baryons * (1 - PLANCK.helium);
    const heliumPerH = PLANCK.helium / (4 * (1 - PLANCK.helium));
    return { real: zs.map((v) => [v, at.read(t.free, v)] as [number, number]), rest: zs.map((v) => [v, Math.max(1e-6, saha(PLANCK.temperature * (1 + v), n0 * (1 + v) ** 3, heliumPerH))] as [number, number]) };
  }, [t, at]);
  const free = Math.min(1, at.read(t.free, z));
  const flight = 1 / at.read(t.rate, z);
  const gone = Math.exp(-at.read(t.depth, z));
  const T = PLANCK.temperature * (1 + z);
  const years = useMemo(() => {
    const top = clamp((-Math.log(1 + z) - t.x0) / t.dx, 1, t.n - 1);
    let s = 0;
    for (let i = 1; i <= top; i++) s += (t.eta[i] - t.eta[i - 1]) * Math.exp(t.x0 + (i - 0.5) * t.dx);
    return s * 3.261564e6;
  }, [t, z]);
  useSimLoop((dt) => {
    if (!photons.current.length) photons.current = Array.from({ length: 34 }, () => ({ x: Math.random() * BOX, y: Math.random() * BOX, q: 6.283 * Math.random(), left: drawn(), trail: [] }));
    // Light covers 18 Mpc of today's lengths per second here, and the universe ages to match.
    const step = 18 * dt;
    for (const p of photons.current) {
      let go = step;
      for (let hits = 0; hits < 400 && go > 1e-6; hits++) {
        const d = Math.min(go, p.left * flight);
        p.x += d * Math.cos(p.q);
        p.y += d * Math.sin(p.q);
        p.left -= d / flight;
        go -= d;
        if (p.left < 1e-9) {
          p.q = 6.283 * Math.random();
          p.left = drawn();
          p.trail.push([p.x, p.y]);
        }
      }
      p.trail.push([p.x, p.y]);
      if (p.trail.length > 90) p.trail.splice(0, p.trail.length - 90);
      if (p.x < 0 || p.x > BOX || p.y < 0 || p.y > BOX) {
        p.x = (p.x + BOX) % BOX;
        p.y = (p.y + BOX) % BOX;
        p.trail = [];
      }
    }
    const next = at.zOf(at.read(t.eta, z) + step);
    if (next <= 700) setRunning(false);
    setZ(Math.max(700, next));
    tick((k) => (k + 1) % 1e6);
  }, running, box);
  const drag = (x: number, w: number, h: number) => setZ(clamp(Math.round(layout(w, h, AXES).atX(x)), 700, 1800));
  const heat = clamp((T - 1900) / 3000, 0, 1);
  const glow = `rgb(255, ${Math.round(120 + 95 * heat)}, ${Math.round(40 + 130 * heat)})`;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Light among electrons and nuclei">
            <Stage
              label="Rays of light scattering off free electrons, which are caught one after another"
              height={(w) => clamp(w * 0.9, 300, 400)}
              draw={(ctx, w, h) => {
                ctx.globalAlpha = 0.08 + 0.3 * free;
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, w, h);
                ctx.globalAlpha = 1;
                for (let i = 0; i < N; i++) {
                  const [x, y] = [((i * 0.7548777 + 0.1) % 1) * w, ((i * 0.5698403 + 0.3) % 1) * h];
                  const bound = (i + 0.5) / N > free;
                  disc(ctx, x, y, 3.2, '#fb7185');
                  const q = i * 2.4 + z * 0.05 * (1 + (i % 3));
                  if (bound) {
                    ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
                    ctx.beginPath();
                    ctx.arc(x, y, 8, 0, 2 * Math.PI);
                    ctx.stroke();
                  }
                  const r = bound ? 8 : 19 + 7 * Math.sin(i);
                  disc(ctx, x + r * Math.cos(q), y + r * Math.sin(q), 2, '#22d3ee');
                }
                const k = w / BOX;
                ctx.lineWidth = 1.6;
                ctx.strokeStyle = '#fef08a';
                for (const p of photons.current) {
                  ctx.beginPath();
                  p.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x * k, y * k) : ctx.moveTo(x * k, y * k)));
                  ctx.globalAlpha = 0.55;
                  ctx.stroke();
                  ctx.globalAlpha = 1;
                  disc(ctx, p.x * k, p.y * k, 2.6, '#fff');
                }
              }}
            />
          </Panel>
          <Panel title="Electrons that are still free">
            <Stage<true>
              label="Share of free electrons against redshift"
              height={(w) => clamp(w * 0.9, 300, 400)}
              pointer={{ start: (x, _y, w, h) => (drag(x, w, h), true), move: (x, _y, _s, w, h) => drag(x, w, h) }}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, AXES);
                c.curve(curves.rest, INK.old, 2, [6, 4]);
                c.curve(curves.real, INK.model, 2.8);
                c.upright(z, INK.here, [], 1.4);
                c.dot(z, at.read(t.free, z), INK.model, 5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#fef08a">light</Key>
          <Key colour="#22d3ee" dot>electrons</Key>
          <Key colour="#fb7185" dot>nuclei</Key>
          <Key colour={INK.old} dashed>if atoms formed as fast as the cooling allows</Key>
        </Legend>
        <LabeledSlider label="Redshift" value={1800 - z} min={0} max={1100} step={1} displayValue={`z = ${fmt(z, 0)}`} onValueChange={(v) => setZ(1800 - v)} />
        <PlayButtons running={running} onToggle={() => { if (!running && z <= 701) setZ(1500); setRunning(!running); }}>
          <ActionButton onClick={() => { setZ(1500); setRunning(true); }}>Watch it clear</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(years / 1000, 0)},000 years`} label="after the bang" />
          <DemoStat value={`${fmt(T, 0)} K`} label="temperature" />
          <DemoStat value={flight * 3.2616e6 / (1 + z) > 1e6 ? `${fmt((flight * 3.2616) / (1 + z), 1)} m ly` : `${fmt(Math.round((flight * 3.2616e6) / (1 + z) / 10) * 10, 0)} ly`} label="light goes this far between hits" />
          <DemoStat value={`${fmt(100 * gone, 0)}%`} label="of light flying now would reach us unscattered" />
        </div>
        <Callout>
          {free > 0.9 ? <>A glowing fog. Light bounces off free electrons and gets nowhere, just as in the Sun. Nothing from this time can be seen directly.</> : gone < 0.5 ? <>The electrons are being caught, one by one, and light flies farther and farther between hits. It takes a while: each new atom sends out a photon that can break up another one, so the change lags behind the dashed line.</> : <>Clear. The electrons sit in atoms, which hardly touch this light. What flies here will still be flying 13.8 billion years later, stretched about 1,100 times, and some of it will end in our telescopes.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">The first picture is a slab 200 million light years wide in today’s lengths. The distances that light flies are true to scale, the particles are only signs. Helium holds on to its electrons earlier and is counted in the curve.</p>
      </DemoControls>
    </DemoFrame>
  );
}
