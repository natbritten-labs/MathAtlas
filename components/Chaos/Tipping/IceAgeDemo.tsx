'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { iceLatitude, meanTemperature, restingPlanet, stepPlanetHeat, sunLoop } from '@/lib/chaos/tipping';
import { Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, useSimLoop } from '../shared/kit';

const [LO, HI] = [0.8, 1.45];
/** A planet whose ice throws sunlight back: dim the Sun and brighten it again. */
export function IceAgeDemo() {
  const [sun, setSun] = useState(1);
  const heat = useRef<Float64Array | null>(null);
  heat.current ??= restingPlanet(1, 15);
  const [trail, setTrail] = useState<[number, number][]>([[1, meanTemperature(heat.current)]]);
  const box = useRef<HTMLDivElement>(null);
  const loop = useMemo(() => sunLoop(LO, HI, 130), []);
  const goal = useRef(1);
  const step = (years: number) => {
    const T = heat.current!;
    for (let k = 0; k < years; k++) stepPlanetHeat(T, goal.current, 1);
    const m = meanTemperature(T);
    setTrail((t) => {
      const [b, v] = t[t.length - 1];
      return Math.abs(b - goal.current) < 1e-9 && Math.abs(v - m) < 0.02 ? t : [...t.slice(-900), [goal.current, m]];
    });
  };
  // Without animation the planet still has to follow the slider.
  useSimLoop(() => step(1), true, box);
  useEffect(() => void (goal.current = sun), [sun]);
  const T = heat.current;
  const [mean, ice] = [meanTemperature(T), iceLatitude(T)];
  const jump = (p: [number, number][]) => p[Math.max(1, p.findIndex((v, i) => i > 0 && Math.abs(v[1] - p[i - 1][1]) > 20))][0];
  const [freeze, thaw] = [jump(loop.down), jump(loop.up)];
  const between = sun > freeze && sun < thaw;
  const frozen = ice < 1;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The planet">
            <Stage
              label={`A planet with ice down to latitude ${Math.round(ice)} degrees`}
              height={(w) => clamp(w * 0.8, 260, 340)}
              draw={(ctx, w, h) => {
                const R = Math.min(w, h) * 0.36;
                const [cx, cy] = [w / 2 + 14, h / 2];
                const glow = ctx.createRadialGradient(8, cy, 0, 8, cy, w * 0.5);
                glow.addColorStop(0, `rgba(253, 224, 71, ${clamp((sun - 0.55) * 0.75, 0.1, 0.75)})`);
                glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, w, h);
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, R, 0, 2 * Math.PI);
                ctx.clip();
                ctx.fillStyle = '#1d4ed8';
                ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
                ctx.fillStyle = 'rgba(34, 197, 94, 0.55)';
                for (const [x, y, a, b] of [[-0.35, -0.3, 0.3, 0.26], [0.25, 0.12, 0.26, 0.42], [-0.1, 0.55, 0.2, 0.14], [0.55, -0.45, 0.2, 0.18]]) {
                  ctx.beginPath();
                  ctx.ellipse(cx + x * R, cy + y * R, a * R, b * R, 0.4, 0, 2 * Math.PI);
                  ctx.fill();
                }
                const edge = R * Math.sin((ice * Math.PI) / 180);
                ctx.fillStyle = '#e2f1fb';
                if (ice < 89.5) {
                  ctx.fillRect(cx - R, cy - R, 2 * R, R - edge);
                  ctx.fillRect(cx - R, cy + edge, 2 * R, R - edge);
                }
                const shade = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
                shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
                shade.addColorStop(0.55, 'rgba(0, 0, 0, 0.1)');
                shade.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
                ctx.fillStyle = shade;
                ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
                ctx.restore();
              }}
            />
          </Panel>
          <Panel title="Where it has been">
            <Stage
              label="Average temperature against the brightness of the Sun"
              height={(w) => clamp(w * 0.8, 260, 340)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [LO, HI], y: [-60, 70], xTicks: [0.8, 1, 1.2, 1.4], yTicks: [-50, -25, 0, 25, 50], xName: 'brightness of the Sun (ours = 1)', yName: 'average temperature, °C' });
                c.curve(loop.down, INK.crowd, 1.6, [5, 4]);
                c.curve(loop.up, INK.limit, 1.6, [2, 4]);
                c.curve(trail, INK.one, 2.4);
                disc(ctx, c.X(goal.current), c.Y(mean), 6, INK.one);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>your planet</Key>
          <Key colour={INK.crowd} dashed>slowly dimmed from the bright end</Key>
          <Key colour={INK.limit} dashed>slowly brightened from the frozen end</Key>
        </Legend>
        <LabeledSlider label="Brightness of the Sun" value={sun} min={LO} max={HI} step={0.005} displayValue={fmt(sun, 3)} onValueChange={setSun} />
        <ActionButton onClick={() => { heat.current = restingPlanet(1, 15); setSun(1); goal.current = 1; setTrail([[1, meanTemperature(heat.current)]]); }}>Back to today</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(mean, 1)} °C`} label="average temperature" />
          <DemoStat value={frozen ? 'everywhere' : ice > 89 ? 'none' : `beyond ${fmt(ice, 0)}°`} label="latitudes covered with ice" />
        </div>
        <Callout>
          {frozen
            ? between
              ? `Frozen over, although with this much sunlight an open planet could be warm. White ground throws the light back and keeps itself cold. It takes a Sun about ${fmt(100 * (thaw - 1), 0)}% brighter than ours to break out again.`
              : sun >= thaw
                ? 'Still white, but this much light is enough to break the ice. Wait and see how fast it goes.'
                : 'With so little light the ice reaches the equator from any start.'
            : between
              ? `Two climates are possible at this brightness, and history decides between them: your planet is the ${ice > 89 ? 'ice-free' : 'open'} one. Dim the Sun below about ${fmt(freeze, 2)} and it will freeze over, and turning the light back up to here will not thaw it.`
              : sun >= thaw
                ? 'This much light melts every kind of ice. Only the warm climate is left.'
                : 'The ice is on its way to the equator. Bring the light back quickly if you want to stop it.'}
        </Callout>
        <DemoNote>Gerald North’s energy balance of 1981, after Mikhail Budyko and William Sellers (1969): light in, heat out, and heat carried from warm bands to cold ones. No clouds, seas, winds or volcanoes, so the numbers are only a guide. Rocks show that the real Earth has been frozen over, or nearly so, more than once, most recently a little over 630 million years ago.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
