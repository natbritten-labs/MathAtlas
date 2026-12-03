'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { ECONOMIES, gravityFlow, greatCircleKm, greatCirclePath } from '@/lib/economics/economic-geography/gravity';
import { TINY_FONT, SMALL_FONT, num } from '../shared/map';

/**
 * A night map of the world economy as the gravity equation sees it. Each
 * economy is a glowing dot sized by its GDP; trade routes are great-circle
 * arcs whose thickness is the predicted flow, GDP × GDP / distance^θ, with
 * particles running along them. Pick a country to see where its trade
 * should go, or show the biggest flows in the world. Set θ to zero and
 * distance stops mattering: everyone trades mostly with the giants. Raise it
 * and neighbours take over.
 */

const LAT_TOP = 78;
const LAT_BOTTOM = -58;
const TOP_PAIRS = 28;

type Mode = 'country' | 'world';

interface Route {
  i: number;
  j: number;
  flow: number;
  path: [number, number][];
}

export function TradeMap() {
  const [selected, setSelected] = useState(2);
  const [theta, setTheta] = useState(1);
  const [mode, setMode] = useState<Mode>('country');
  const time = useRef(0);
  const projRef = useRef<{ X: (lon: number) => number; Y: (lat: number) => number } | null>(null);

  const distances = useMemo(
    () => ECONOMIES.map((a) => ECONOMIES.map((b) => (a === b ? 0 : greatCircleKm(a.lat, a.lon, b.lat, b.lon)))),
    []
  );
  const paths = useMemo(
    () => ECONOMIES.map((a) => ECONOMIES.map((b) => (a === b ? [] : greatCirclePath(a.lat, a.lon, b.lat, b.lon, 40)))),
    []
  );

  const routes: Route[] = useMemo(() => {
    const out: Route[] = [];
    if (mode === 'country') {
      ECONOMIES.forEach((b, j) => {
        if (j === selected) return;
        out.push({ i: selected, j, flow: gravityFlow(ECONOMIES[selected].gdp, b.gdp, distances[selected][j] / 1000, theta), path: paths[selected][j] });
      });
    } else {
      for (let i = 0; i < ECONOMIES.length; i++)
        for (let j = i + 1; j < ECONOMIES.length; j++)
          out.push({ i, j, flow: gravityFlow(ECONOMIES[i].gdp, ECONOMIES[j].gdp, distances[i][j] / 1000, theta), path: paths[i][j] });
      out.sort((a, b) => b.flow - a.flow);
      out.length = TOP_PAIRS;
    }
    return out;
  }, [mode, selected, theta, distances, paths]);
  const total = routes.reduce((s, r) => s + r.flow, 0);
  const maxFlow = Math.max(...routes.map((r) => r.flow));

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = '#060612';
      ctx.fillRect(0, 0, width, height);
      const X = (lon: number) => ((lon + 180) / 360) * width;
      const Y = (lat: number) => ((LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM)) * height;
      projRef.current = { X, Y };
      // graticule
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let lon = -180; lon <= 180; lon += 30) {
        ctx.beginPath();
        ctx.moveTo(X(lon), 0);
        ctx.lineTo(X(lon), height);
        ctx.stroke();
      }
      for (let lat = -60; lat <= 75; lat += 15) {
        ctx.beginPath();
        ctx.moveTo(0, Y(lat));
        ctx.lineTo(width, Y(lat));
        ctx.strokeStyle = lat === 0 ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.08)';
        ctx.stroke();
      }
      drawScreenText(ctx, 'equator', 6, Y(0) + 2, { color: 'rgba(148, 163, 184, 0.45)', font: TINY_FONT });
      // routes, thinnest first; split where a route crosses the date line
      const sorted = [...routes].sort((a, b) => a.flow - b.flow);
      for (const r of sorted) {
        const w = 0.6 + 9 * (r.flow / maxFlow);
        const alpha = 0.15 + 0.6 * Math.sqrt(r.flow / maxFlow);
        ctx.strokeStyle = `rgba(253, 230, 138, ${alpha})`;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        r.path.forEach(([lat, lon], k) => {
          const prev = r.path[k - 1];
          if (k === 0 || Math.abs(lon - prev[1]) > 180) ctx.moveTo(X(lon), Y(lat));
          else ctx.lineTo(X(lon), Y(lat));
        });
        ctx.stroke();
        // goods in transit: particles along the arc, more on busier routes
        const n = Math.max(1, Math.round(6 * Math.sqrt(r.flow / maxFlow)));
        for (let p = 0; p < n; p++) {
          const u = (time.current * 0.12 + p / n + (r.j * 0.137) % 1) % 1;
          const idx = u * (r.path.length - 1);
          const k = Math.floor(idx);
          const [la0, lo0] = r.path[k];
          const [la1, lo1] = r.path[Math.min(r.path.length - 1, k + 1)];
          if (Math.abs(lo1 - lo0) > 180) continue;
          const f = idx - k;
          ctx.beginPath();
          ctx.arc(X(lo0 + (lo1 - lo0) * f), Y(la0 + (la1 - la0) * f), 1.2 + w * 0.18, 0, 2 * Math.PI);
          ctx.fillStyle = 'rgba(254, 249, 195, 0.9)';
          ctx.fill();
        }
      }
      // economies, sized by GDP
      ECONOMIES.forEach((e, i) => {
        const x = X(e.lon);
        const y = Y(e.lat);
        const r = 2.5 + Math.sqrt(e.gdp) * 2.4;
        const sel = mode === 'country' && i === selected;
        ctx.save();
        ctx.shadowColor = sel ? '#5eead4' : '#38bdf8';
        ctx.shadowBlur = sel ? 20 : 10;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fillStyle = sel ? 'rgba(94, 234, 212, 0.95)' : 'rgba(56, 189, 248, 0.7)';
        ctx.fill();
        ctx.restore();
        drawScreenText(ctx, e.short, x + r + 2, y - 2, { color: sel ? '#ccfbf1' : 'rgba(186, 230, 253, 0.8)', baseline: 'middle', font: TINY_FONT });
      });
      drawScreenText(ctx, mode === 'country' ? `predicted trade of ${ECONOMIES[selected].name}` : `the ${TOP_PAIRS} largest predicted flows`, 8, 6, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, 'click a country', width - 8, height - 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [routes, selected, mode]
  );

  // the particles move every frame without re-rendering React
  useAnimationFrame((dt) => {
    time.current += dt;
    redraw();
  }, true);

  const click = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = projRef.current;
    if (!p) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    let best = -1;
    let bestD = 30;
    ECONOMIES.forEach((c, i) => {
      const d = Math.hypot(p.X(c.lon) - x, p.Y(c.lat) - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0) {
      setSelected(best);
      setMode('country');
    }
  };

  const me = ECONOMIES[selected];
  const partners = mode === 'country' ? [...routes].sort((a, b) => b.flow - a.flow) : [];
  const near = partners.filter((r) => distances[selected][r.j] < 3000).reduce((s, r) => s + r.flow, 0);
  const giants = partners.filter((r) => ECONOMIES[r.j].short === 'US' || ECONOMIES[r.j].short === 'CN').reduce((s, r) => s + r.flow, 0);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer"
        style={{ aspectRatio: '2.3 / 1', minHeight: 220 }}
        role="img"
        aria-label={
          mode === 'country'
            ? `World map of predicted trade routes from ${me.name}. Largest partners: ${partners.slice(0, 3).map((r) => ECONOMIES[r.j].name).join(', ')}.`
            : `World map of the ${TOP_PAIRS} largest predicted trade flows.`
        }
        onPointerDown={click}
      />
      <DemoControls>
        {mode === 'country' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={ECONOMIES[partners[0].j].name} label={`${me.name}’s biggest predicted partner`} tone="amber" />
            <DemoStat value={`${Math.round((partners[0].flow / total) * 100)}%`} label="of its trade with that partner" tone="amber" />
            <DemoStat value={`${Math.round((near / total) * 100)}%`} label="with partners under 3,000 km away" tone="teal" />
            <DemoStat value={`${Math.round((giants / total) * 100)}%`} label="with the US and China" tone="cyan" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {routes.slice(0, 3).map((r, k) => (
              <DemoStat key={k} value={`${ECONOMIES[r.i].short}–${ECONOMIES[r.j].short}`} label={`${k + 1}${['st', 'nd', 'rd'][k]} largest flow, ${num(distances[r.i][r.j] / 1000, 1)}k km apart`} tone="amber" />
            ))}
          </div>
        )}
        <DemoCallout>
          {theta < 0.25 ? (
            <>With θ near zero, distance hardly matters: every country’s trade is dominated by the biggest economies, wherever they are. Real trade looks nothing like this.</>
          ) : theta > 1.6 ? (
            <>With a large θ, distance is almost everything: trade collapses onto near neighbours, and long routes thin to threads.</>
          ) : (
            <>
              At θ = {num(theta, 2)}, close to what studies of real trade find, doubling the distance cuts trade by{' '}
              {Math.round((1 - Math.pow(2, -theta)) * 100)}%. Big economies still pull, but neighbours count for a lot: compare
              Germany’s routes into Europe with its routes to the giants across oceans.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-end gap-4">
          <OptionGroup
            aria-label="What to show"
            options={[
              { value: 'country' as Mode, label: 'One country’s trade' },
              { value: 'world' as Mode, label: 'Largest flows in the world' },
            ]}
            value={mode}
            onValueChange={setMode}
          />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Country
            <select className="rounded border bg-background px-2 py-1 text-foreground" value={selected} onChange={(e) => { setSelected(Number(e.target.value)); setMode('country'); }}>
              {ECONOMIES.map((c, i) => (
                <option key={c.short} value={i}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <LabeledSlider className="min-w-56 flex-1" label="Distance elasticity θ" value={theta} displayValue={num(theta, 2)} min={0} max={2.5} step={0.05} tone="amber" onValueChange={setTheta} />
        </div>
        <DemoNote>
          Flows are predictions from the gravity equation, not recorded trade: GDP × GDP / distance<sup>θ</sup>, with distance measured
          between capitals along the great circle. GDPs are approximate 2023 values in US dollars, rounded; dots are placed at
          capitals on an equirectangular projection, so routes over the Arctic look stretched.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
