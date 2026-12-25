'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { NEAR_STARS } from '@/lib/cosmology/data/near-stars';
import { gaussians } from '@/lib/cosmology/nbody';
import { Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const PC = 3.261564;
const NAMES = ['Alpha Centauri', 'Sirius', 'Vega', 'Arcturus', 'Regulus'];
const STARS = NAMES.map((n) => ({ name: n, ly: (1000 * PC) / NEAR_STARS.find((s) => s[6] === n)![2] }));
/** Error of one measurement of an angle, in arcseconds. */
const EYES = [
  { value: 'eye', label: 'The naked eye', error: 60, note: 'even the best naked-eye instruments saw no star move. Tycho Brahe took that as evidence that the Earth stands still.' },
  { value: 'bessel', label: 'Bessel, 1838', error: 0.02, note: 'Friedrich Bessel used a telescope whose lens was cut in half, and was the first to publish a distance to a star, 61 Cygni.' },
  { value: 'hipparcos', label: 'Hipparcos, 1989', error: 0.001, note: 'above the shimmering air, this satellite measured more than 100,000 stars.' },
  { value: 'gaia', label: 'Gaia, 2013', error: 0.00002, note: 'Gaia measured more than a billion stars. For bright ones its error is like the width of a coin on the Moon.' },
] as const;
const BACK = (() => {
  const g = gaussians(23);
  return Array.from({ length: 26 }, () => [clamp(g() * 0.55, -1.2, 1.2), clamp(g() * 0.55, -1.2, 1.2), 0.8 + Math.abs(g())] as const);
})();
/** The Earth goes round the Sun, and a near star sways against the far ones. */
export function ParallaxDemo() {
  const [logd, setLogd] = useState(Math.log10(STARS[1].ly));
  const [eye, setEye] = useState('hipparcos');
  const [month, setMonth] = useState(1);
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setMonth((m) => (m + dt * 2.4) % 12), running, box);
  const e = EYES.find((q) => q.value === eye)!;
  const ly = 10 ** logd;
  const p = PC / ly;
  const q = (2 * Math.PI * month) / 12;
  // Twenty measurements over a year, spread as the instrument's error says.
  const shots = useMemo(() => {
    const g = gaussians(seed * 77);
    return Array.from({ length: 20 }, (_, i) => ({ q: (2 * Math.PI * i) / 20, x: g(), y: g() }));
  }, [seed]);
  const seen = shots.map((s) => ({ x: p * Math.cos(s.q) + e.error * s.x, y: 0.4 * p * Math.sin(s.q) + e.error * s.y, q: s.q }));
  // Least squares for the size of the sway.
  const weight = shots.reduce((s, m) => s + Math.cos(m.q) ** 2 + 0.16 * Math.sin(m.q) ** 2, 0);
  const found = seen.reduce((s, m) => s + m.x * Math.cos(m.q) + m.y * 0.4 * Math.sin(m.q), 0) / weight;
  const error = e.error / Math.sqrt(weight);
  const sure = found > 5 * error;
  const angle = (a: number) => (a >= 0.1 ? `${fmt(a, a < 10 ? 2 : 0)}″` : `${fmt(1000 * a, a < 0.001 ? 3 : 1)} thousandths of 1″`);
  // The view through the telescope is magnified until the larger of sway and error fills it.
  const field = 1.25 * Math.max(p * 1.25, Math.min(e.error * 1.6, p * 40));
  const reach = (0.1 / error) * PC;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="From above (not to scale)">
            <Stage
              label="The Earth going round the Sun, and lines of sight to a near star"
              height={(w) => clamp(w * 0.8, 270, 350)}
              draw={(ctx, w, h) => {
                const [sx, sy] = [w / 2, h - 62];
                const R = Math.min(w * 0.3, 110);
                const star = [w / 2, clamp(150 - 62 * (logd - 0.6), 34, 170)] as const;
                ctx.strokeStyle = INK.axis;
                ctx.beginPath();
                ctx.ellipse(sx, sy, R, R * 0.4, 0, 0, 2 * Math.PI);
                ctx.stroke();
                const at = [sx - R * Math.cos(q), sy + R * 0.4 * Math.sin(q)] as const;
                const other = [2 * sx - at[0], 2 * sy - at[1]] as const;
                for (const [c, [x, y]] of [['rgba(148, 163, 184, 0.35)', other], [INK.model, at]] as const) {
                  const t = (star[1] - 8 - y) / (star[1] - y || 1);
                  line(ctx, x, y, x + (star[0] - x) * t * 1.6, y + (star[1] - y) * t * 1.6, c, 1.5);
                }
                disc(ctx, sx, sy, 10, INK.light);
                label(ctx, 'Sun', sx + 14, sy + 2, INK.light, 'left', SMALL);
                disc(ctx, at[0], at[1], 6, INK.model);
                label(ctx, 'Earth', at[0], at[1] + 17, INK.model, 'center', SMALL);
                disc(ctx, star[0], star[1], 6, INK.gas);
                label(ctx, 'star', star[0] + 11, star[1], INK.gas, 'left', SMALL);
              }}
            />
          </Panel>
          <Panel title="Through the telescope (magnified to fit)">
            <Stage
              label="The near star swaying against far stars, with measured positions"
              height={(w) => clamp(w * 0.8, 270, 350)}
              draw={(ctx, w, h) => {
                const k = Math.min(w, h) / 2 / field;
                const [cx, cy] = [w / 2, h / 2];
                BACK.forEach(([x, y, r]) => disc(ctx, cx + (x * w) / 2, cy + (y * h) / 2, r, '#64748b'));
                ctx.strokeStyle = INK.standard;
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.ellipse(cx, cy, p * k, 0.4 * p * k, 0, 0, 2 * Math.PI);
                ctx.stroke();
                ctx.setLineDash([]);
                seen.forEach((m) => disc(ctx, cx + clamp(m.x * k, -w, w), cy - clamp(m.y * k, -h, h), 2.6, INK.data));
                disc(ctx, cx + p * k * Math.cos(q), cy - 0.4 * p * k * Math.sin(q), 6, INK.gas);
                const bar = 10 ** Math.floor(Math.log10(field * 0.9));
                line(ctx, 14, h - 14, 14 + bar * k, h - 14, INK.here, 2);
                label(ctx, angle(bar), 14, h - 25, INK.here, 'left', SMALL);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.standard} dashed>true path over a year</Key>
          <Key colour={INK.data} dot>twenty measurements</Key>
        </Legend>
        <OptionGroup aria-label="Instrument" value={eye} onValueChange={setEye} options={EYES.map(({ value, label: l }) => ({ value: value as string, label: l }))} />
        <LabeledSlider label="Distance of the star" value={logd} min={0.6} max={4.5} step={0.01} displayValue={`${fmt(ly, ly < 100 ? 1 : 0)} light years`} onValueChange={setLogd} />
        <div className="flex flex-wrap gap-2">
          {STARS.map((s) => <ActionButton key={s.name} onClick={() => setLogd(Math.log10(s.ly))}>{s.name}</ActionButton>)}
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => setSeed((s) => (s % 999) + 1)}>Measure again</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={angle(p)} label="sway to each side: the parallax" />
          <DemoStat value={sure ? `${fmt((PC / found), PC / found < 100 ? 1 : 0)} ly` : 'no idea'} label="distance found from the red points" alarming={!sure} />
          <DemoStat value={reach < 0.01 ? '—' : `${reach < 10 ? fmt(reach, 1) : Number(reach.toPrecision(2)).toLocaleString('en-GB')} ly`} label="farthest star good to 10% with these measurements" />
        </div>
        <Callout>
          {sure ? <>The star sways as the Earth goes round, by {fmt(found / error, 0)} times the error, so you have its distance to about {error / found < 0.005 ? 'half a per cent or better' : `${fmt(Math.max(1, (100 * error) / found), 0)}%`}. It takes only the size of the Earth’s orbit and some geometry, and that is why every other method leans on this one.</> : <>The sway is lost in the errors. With {eye === 'eye' ? 'the naked eye' : 'this instrument'} you can say only that the star is far away: {e.note}</>}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
