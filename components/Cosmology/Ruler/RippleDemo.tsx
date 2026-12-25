'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { PLANCK } from '@/lib/cosmology/recombination';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, PlayButtons, SMALL, Stage, tags, useRunning, useSimLoop, useTask, years } from '../shared/kit';

const FRAMES = 60;
const PARTS = [
  { key: 'dark', colour: INK.dark, rgb: '167, 139, 250' },
  { key: 'light', colour: INK.light, rgb: '253, 224, 71' },
  { key: 'gas', colour: INK.gas, rgb: '251, 146, 60' },
] as const;
/** What becomes of one extra-dense spot in the young universe. */
export function RippleDemo() {
  const [baryons, setBaryons] = useState(PLANCK.baryons);
  const [now, setNow] = useState(24);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const { result } = useTask('ripple', { recipe: { ...PLANCK, baryons }, width: 5, frames: FRAMES }, String(baryons));
  useSimLoop((dt) => setNow((v) => (v + 7 * dt > FRAMES + 10 ? 0 : v + 7 * dt)), running && !!result, box);
  const i = clamp(Math.floor(now), 0, FRAMES - 1);
  const f = result?.frames[i];
  // Where the outermost bump of the gas is.
  const crest = (() => {
    if (!result || !f) return 0;
    let b = 0;
    for (let j = 3; j < result.r.length; j++) if (f.gas[j] > (b ? f.gas[b] : 0) && (j > 6 || i < 12)) b = j;
    let out = b;
    for (let j = result.r.length - 2; j > 2; j--) if (f.gas[j] > f.gas[j - 1] && f.gas[j] > f.gas[j + 1] && f.gas[j] > 0.12 * f.gas[b]) { out = j; break; }
    return result.r[out];
  })();
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="A cut through the ripple">
            <Stage
              label="Rings of light, gas and dark matter round one dense spot"
              height={(w) => clamp(w * 0.95, 320, 410)}
              draw={(ctx, w, h) => {
                const k = Math.min(w, h) / 2 / 185;
                if (!result || !f) return label(ctx, 'Computing…', w / 2, h / 2, INK.dim, 'center', SMALL);
                ctx.globalCompositeOperation = 'lighter';
                for (const p of PARTS) {
                  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 200 * k);
                  // Profiles are r² × density: show them so that the thin shell stays visible.
                  for (let j = 0; j <= 100; j++) {
                    const v = Math.max(0, f[p.key][j]) * (p.key === 'light' && f.z < 700 ? 0 : 1);
                    g.addColorStop(j / 100, `rgba(${p.rgb}, ${clamp((0.95 * v ** 0.75) / (0.5 + result.r[j] / 120), 0, 0.62)})`);
                  }
                  ctx.fillStyle = g;
                  ctx.fillRect(0, 0, w, h);
                }
                ctx.globalCompositeOperation = 'source-over';
                ctx.setLineDash([4, 5]);
                ctx.strokeStyle = 'rgba(248, 250, 252, 0.4)';
                ctx.beginPath();
                ctx.arc(w / 2, h / 2, result.ruler * k, 0, 2 * Math.PI);
                ctx.stroke();
                ctx.setLineDash([]);
              }}
            />
          </Panel>
          <Panel title="Extra matter in shells round the spot">
            <Stage
              label="Extra mass of each kind against distance"
              height={(w) => clamp(w * 0.95, 320, 410)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 215], y: [-0.25, 1.1], xTicks: [0, 50, 100, 150, 200], yTicks: [0], xName: 'distance in today’s lengths, Mpc', yName: 'extra matter', left: 20 });
                if (!result || !f) return;
                c.level(0, INK.axis);
                for (const p of PARTS) if (p.key !== 'light' || f.z > 700) c.curve(f[p.key].map((v, j) => [result.r[j], v]), p.colour, 2.5);
                c.upright(result.ruler, INK.here, [4, 5], 1.2);
                tags(ctx, w)(`${fmt(result.ruler, 0)} Mpc`, c.X(result.ruler) + 6, c.top + 12, INK.here);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.dark}>dark matter</Key>
          <Key colour={INK.gas}>ordinary matter</Key>
          <Key colour={INK.light}>light</Key>
          <Key colour={INK.here} dashed>how far sound got</Key>
        </Legend>
        <LabeledSlider label="Time" value={i} min={0} max={FRAMES - 1} step={1} displayValue={f ? years(f.age) : '…'} onValueChange={(v) => { setRunning(false); setNow(v); }} />
        <LabeledSlider label="Ordinary matter: more of it makes sound slower" value={baryons} min={0.008} max={0.05} step={0.001} displayValue={`${fmt(baryons / PLANCK.baryons, 2)} × real`} onValueChange={setBaryons} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { setNow(0); setRunning(true); }}>From the start</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={f ? `z = ${fmt(f.z, 0)}` : '…'} label="redshift" />
          <DemoStat value={f ? `${fmt(crest * 3.2616, 0)} m ly` : '…'} label="the outer crest of the gas is here" />
          <DemoStat value={result ? `${fmt(result.ruler * 3.2616, 0)} m ly` : '…'} label="the ruler, in today’s lengths" />
        </div>
        <Callout>
          {!f || !result ? 'Following the ripple…' : f.z > 1.35 * result.dragZ ? <>Light and gas run outwards together as one wave of sound, at more than half the speed of light. The dark matter does not feel the light. It stays, and draws in more.</> : f.z > 700 ? <>The electrons are being caught. Light slips out of the gas and leaves it standing where it is.</> : f.z > 150 ? <>No more pressure, no more sound. The gas rests in a shell, {fmt(result.ruler * 3.2616, 0)} million light years in radius once it has grown to today’s size. Gravity takes over.</> : <>The two have pulled on each other: gas has fallen to the middle, and dark matter towards the shell. A small extra share of galaxies will form at this distance from the middle.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Computed from the same equations as the microwave sky, by adding up waves of all lengths into one round spot. Each moment is drawn with its tallest curve at full height. Light is left out once it has gone its way.</p>
      </DemoControls>
    </DemoFrame>
  );
}
