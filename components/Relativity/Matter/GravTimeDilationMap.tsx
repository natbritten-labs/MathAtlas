'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { BUCHDAHL, excessRadius, funnelHeight, uniformStar } from '@/lib/relativity/stars';
import { Callout, clamp, disc, drawClock, fmt, Grip, INK, KeepPoint, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, PlayButtons, polyline, sci, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const REACH = 2.6;
const NEUTRON = 0.34;
/** Squeeze a star until no pressure can hold it up. */
export function GravTimeDilationMap() {
  const box = useRef<HTMLDivElement>(null);
  const [c, setC] = useState(NEUTRON);
  const [t, setT] = useState(3.3);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setT((v) => v + 0.35 * dt), running, box);
  // Your own clock, in star radii from the middle.
  const [mine, setMine] = useState<[number, number]>([0.33, -0.36]);
  const place = Math.hypot(...mine);
  const gone = c >= BUCHDAHL;
  const lost = gone && place <= Math.max(1, c);
  const rate = (r: number) => uniformStar(Math.min(c, gone ? 0.97 : BUCHDAHL - 1e-6), r).rate;
  const geo = (w: number, h: number) => ({ u: Math.min(w, h) / 2 / 2.15, cx: w / 2, cy: h / 2 });
  const put = (x: number, y: number) => {
    const k = Math.min(1, 1.95 / Math.max(1e-9, Math.hypot(x, y)));
    setMine([x * k, y * k]);
  };
  const middle = uniformStar(Math.min(c, BUCHDAHL - 1e-6), 0);
  const surface = Math.sqrt(1 - Math.min(c, 0.999));
  const shade = (rate: number) => {
    const s = clamp(1 - rate, 0, 1);
    return `rgb(${Math.round(18 + 220 * s)}, ${Math.round(40 + 60 * s)}, ${Math.round(90 - 50 * s)})`;
  };

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="A slice through the star. Drag the white clock.">
            <Stage
              label="Clocks inside and around the star, slower towards the middle"
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, h) => {
                const { u, cx, cy } = geo(w, h);
                if (!gone) {
                  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, REACH * u);
                  for (let i = 0; i <= 40; i++) g.addColorStop(i / 40, shade(uniformStar(c, (i / 40) * REACH).rate));
                  ctx.fillStyle = g;
                  ctx.fillRect(0, 0, w, h);
                } else {
                  disc(ctx, cx, cy, c * u, '#000');
                }
                ctx.strokeStyle = gone ? INK.data : INK.mass;
                ctx.lineWidth = 2.4;
                ctx.setLineDash(gone ? [5, 5] : []);
                ctx.beginPath();
                ctx.arc(cx, cy, u, 0, 2 * Math.PI);
                ctx.stroke();
                ctx.setLineDash([]);
                for (const [x, y] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [1.35, 0], [-1.35, 0], [0, 1.35], [0, -1.35], [1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]) {
                  const r = Math.hypot(x, y);
                  if (gone && r < 1) continue;
                  drawClock(ctx, cx + x * u, cy - y * u, clamp(0.17 * u, 10, 15), t * rate(r), r <= 1 ? INK.mass : INK.home);
                }
                if (!lost) drawClock(ctx, cx + mine[0] * u, cy - mine[1] * u, 17, t * rate(place), INK.event);
              }}
              overlay={(w, h) => {
                const { u, cx, cy } = geo(w, h);
                return <Grip x={cx + mine[0] * u} y={cy - mine[1] * u} colour={INK.event} size={40} clear name="Your clock" value={lost ? 'nothing can stay here' : `${fmt(place, 2)} star radii from the middle, rate ${fmt(rate(place), 3)}`} onMove={(x, y) => put((x - cx) / u, (cy - y) / u)} onNudge={(dx, dy) => put(mine[0] + 0.05 * dx, mine[1] + 0.05 * dy)} />;
              }}
            />
          </Panel>
          <Panel title="The true shape of that slice" tone={INK.exact}>
            <Stage
              label="A surface in flat space with the same distances as the slice through the star"
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, h) => {
                const k = Math.min(c, 0.985);
                const u = Math.min(w / 5.6, h / 4.2);
                const P = (r: number, a: number): [number, number] => [w / 2 + u * r * Math.cos(a), (h - 0.95 * u * funnelHeight(k, REACH)) / 2 + u * (0.42 * r * Math.sin(a) + 0.95 * (funnelHeight(k, REACH) - funnelHeight(k, r)))];
                // Far half first, then near half.
                for (const half of [1, 0]) {
                  for (let i = 1; i <= 26; i++) {
                    const r = (i / 26) * REACH;
                    const pts = Array.from({ length: 41 }, (_, j) => P(r, Math.PI * half + (j / 40) * Math.PI));
                    const star = r <= 1.001;
                    polyline(ctx, pts, star ? (half ? 'rgba(251,146,60,0.45)' : 'rgba(251,146,60,0.9)') : half ? 'rgba(45,212,191,0.28)' : 'rgba(45,212,191,0.6)', Math.abs(r - 1) < 0.04 ? 2.6 : 1);
                  }
                  for (let j = 0; j < 12; j++) {
                    const a = Math.PI * half + ((j + 0.5) / 12) * Math.PI;
                    polyline(ctx, Array.from({ length: 53 }, (_, i) => P((i / 52) * REACH, a)), half ? 'rgba(148,163,184,0.2)' : 'rgba(148,163,184,0.42)', 1);
                  }
                }
              }}
            />
          </Panel>
        </Pair>
      </div>
      <Pair>
        <Stage
          label="Rate of a clock against its distance from the middle"
          height={() => 210}
          draw={(ctx, w, h) => {
            const p = makePlot(w, h, [0, 2], [0, 1], { left: 34, right: 14, top: 30, bottom: 40 });
            label(ctx, 'rate of a clock, far away = 1', 8, 13, INK.dim, 'left', SMALL);
            for (const v of [0, 0.5, 1]) {
              line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
              label(ctx, String(v), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
            }
            for (const v of [0, 1, 2]) label(ctx, String(v), clamp(p.x(v), 0, w - 12), p.y(0) + 12, INK.dim, 'center', SMALL);
            label(ctx, 'distance from the middle, in star radii', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
            const from = gone ? Math.max(1, c) : 0;
            ctx.fillStyle = gone ? 'rgba(251,113,133,0.14)' : INK.massSoft;
            ctx.fillRect(p.x(0), p.top, p.x(1) - p.x(0), p.height);
            if (gone) label(ctx, 'no star can rest here', p.x(0.5), p.y(0.5), INK.data, 'center', SMALL);
            polyline(ctx, Array.from({ length: 121 }, (_, i) => from + ((2 - from) * i) / 120).map((r) => [p.x(r), p.y(rate(r))]), INK.home, 2.6);
            if (!lost) {
              line(ctx, p.x(place), p.y(0), p.x(place), p.y(rate(place)), INK.event, 1, [3, 4]);
              disc(ctx, p.x(place), p.y(rate(place)), 6, INK.event);
            }
          }}
        />
      <Stage
        label="Pressure in the middle against how compact the star is"
        height={() => 210}
        draw={(ctx, w, h) => {
          const p = makePlot(w, h, [0, 1], [0, 5], { left: 34, right: 14, top: 30, bottom: 40 });
          label(ctx, 'pressure in the middle, over density × c²', 8, 13, INK.dim, 'left', SMALL);
          for (const v of [0, 1, 2, 3, 4, 5]) {
            line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
            label(ctx, String(v), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
          }
          for (const v of [0, 0.25, 0.5, 0.75, 1]) label(ctx, String(v), clamp(p.x(v), 0, w - 12), p.y(0) + 12, INK.dim, 'center', SMALL);
          label(ctx, '2GM/Rc²: 1 would be a black hole', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
          ctx.fillStyle = 'rgba(251,113,133,0.14)';
          ctx.fillRect(p.x(BUCHDAHL), p.top, p.x(1) - p.x(BUCHDAHL), p.height);
          line(ctx, p.x(BUCHDAHL), p.top, p.x(BUCHDAHL), p.y(0), INK.data, 2, [5, 4]);
          label(ctx, '8/9', (p.x(BUCHDAHL) + p.x(1)) / 2, p.y(2.5), INK.data, 'center', SMALL);
          polyline(ctx, Array.from({ length: 300 }, (_, i) => (i / 300) * 0.8888).filter((x) => uniformStar(x, 0).pressure < 5.4).map((x) => [p.x(x), p.y(Math.min(5, uniformStar(x, 0).pressure))]), INK.mass, 2.6);
          disc(ctx, p.x(c), gone ? p.top + 4 : p.y(Math.min(5, middle.pressure)), 6.5, gone ? INK.data : INK.mass);
        }}
      />
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.mass}>the star</Key>
          <Key colour={INK.home} dot>clocks outside</Key>
          <Key colour={INK.event} dot>your clock</Key>
          <Key colour={INK.exact}>empty space around it</Key>
        </Legend>
        <LabeledSlider label="How compact: 2GM/Rc²" value={c} min={0} max={0.97} step={0.001} displayValue={fmt(c, 3)} onValueChange={setC} />
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => setC(0)}>Like the Sun</ActionButton>
          <ActionButton onClick={() => setC(NEUTRON)}>Neutron star</ActionButton>
          <ActionButton onClick={() => setC(0.88)}>Nearly at the limit</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={lost ? '—' : fmt(rate(place), 3)} label="rate of your clock" />
          <DemoStat value={gone ? 'no star' : fmt(middle.rate, 3)} label="rate of a clock in the middle" alarming={gone} />
          <DemoStat value={gone ? '—' : withMath(c < 0.001 ? `${sci(excessRadius(4.24e-6) * 696000)} km` : `+${fmt(100 * excessRadius(c), 1)}%`)} label={c < 0.001 ? 'extra radius of the Sun' : 'radius longer than circumference/2π'} />
        </div>
        <Callout>
          {gone ? (
            <>No pressure, however great, can hold this star up. It would have to be infinite in the middle already at 8/9, and pressure itself adds to gravity. The star must collapse, although it is still larger than its own black hole.</>
          ) : c < 0.02 ? (
            <>For the Sun 2GM/Rc² is 0.000004. At this end of the slider space is flat to the eye, and yet the Sun’s radius is about half a kilometre longer than its circumference would tell you.</>
          ) : c < 0.8 ? (
            <>A clock on the surface runs at {fmt(surface, 2)} of the far-off rate, and one in the middle at {fmt(middle.rate, 2)}. The bowl shows the true distances in the slice. It is not a pit that things roll into. {place < 1 ? 'Your clock is inside the star.' : 'Your clock is outside.'} It keeps losing time to the far-off ones, and most of all in the middle, where nothing pulls it either way.</>
          ) : (
            <>Clocks in the middle are down to {fmt(middle.rate, 3)}, and the pressure there is {fmt(middle.pressure, 1)} times the density times c². Go a little further.</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">An idealised star with the same density throughout, Karl Schwarzschild’s second solution of 1916. Real neutron stars are denser in the middle, and lie between about 0.2 and 0.5.</p>
      </DemoControls>
      <KeepPoint name="clock" x={mine[0]} y={mine[1]} max={1.96} onRestore={(x, y) => setMine([x, y])} />
    </DemoFrame>
  );
}
