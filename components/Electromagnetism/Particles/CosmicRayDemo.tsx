'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { stormerCutoff, traceArrival } from '@/lib/electromagnetism/particles';
import { mulberry } from '@/lib/electromagnetism/random';
import type { V3 } from '@/lib/electromagnetism/vec';
import { DEG, DemoCallout, INK, Key, Legend, PlayButtons, above, drawAxes, fmt, label, line, panel, sci, tick, useCanvas, useLatest, useOverlay, useRedraw, useRunning } from '../shared/kit';
import { Stage3, makeThread, type Scene3 } from '../shared/Stage3';
import { dipoleLine, makeEarth } from './earth';

/** Cosmic rays coming in from every direction, and where on the Earth its field lets them land. */

const BANDS = 18;
const SHOWN = 16;
const DOTS = 6000;
const TRACK = 420;
/** Stop counting here: the bars have long since settled. */
const ENOUGH = 60000;
interface Tally {
  tried: Float64Array;
  landed: Float64Array;
  total: number;
  /** Lowest magnetic latitude at which one has come down, degrees. */
  lowest: number;
  random: () => number;
}
const fresh = (): Tally => ({ tried: new Float64Array(BANDS), landed: new Float64Array(BANDS), total: 0, lowest: 90, random: mulberry(2026) });

/** A place on the ground, even over the globe, and a direction of arrival drawn as an even rain from all sides would give. */
function arrival(random: () => number): { at: V3; dir: V3 } {
  const z = 2 * random() - 1;
  const a = 2 * Math.PI * random();
  const s = Math.sqrt(1 - z * z);
  const at: V3 = [s * Math.cos(a), s * Math.sin(a), z];
  // A random unit vector added to the vertical has the cosine law.
  const y = 2 * random() - 1;
  const b = 2 * Math.PI * random();
  const t = Math.sqrt(1 - y * y);
  return { at: [at[0] * 1.00001, at[1] * 1.00001, at[2] * 1.00001], dir: [-(at[0] + t * Math.cos(b)), -(at[1] + t * Math.sin(b)), -(at[2] + y)] };
}

export function CosmicRayDemo() {
  const [logR, setLogR] = useState(Math.log10(5));
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [now, redraw] = useRedraw();
  const R = 10 ** logR;
  const tally = useRef<Tally>(fresh());
  const version = useRef(0);
  const live = useLatest({ R });
  const last = useRef(0);

  const again = useCallback(() => {
    tally.current = fresh();
    version.current++;
    redraw();
  }, [redraw]);
  useEffect(again, [again, R]);

  const make = useCallback(
    (s: Scene3) => {
      const threads = Array.from({ length: SHOWN }, () => ({ t: makeThread(TRACK, INK.power, 0.9, 1.8), path: null as V3[] | null, at: 0, wait: 0 }));
      const lines = Array.from({ length: 8 }, (_, i) => {
        const l = makeThread(61, INK.B, 0.3, 1.3);
        l.set(dipoleLine(i % 2 ? 5 : 2.6, (i * Math.PI) / 4));
        return l.line;
      });
      const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), SHOWN);
      heads.frustumCulled = false;
      const dots = new THREE.BufferGeometry();
      const spots = new THREE.BufferAttribute(new Float32Array(3 * DOTS), 3);
      dots.setAttribute('position', spots);
      const cloud = new THREE.Points(dots, new THREE.PointsMaterial({ color: INK.measured, size: 0.045, transparent: true, opacity: 0.9 }));
      cloud.frustumCulled = false;
      s.scene.add(makeEarth(), heads, cloud, ...lines, ...threads.map((t) => t.t.line));
      let seen = -1;
      let count = 0;
      const m = new THREE.Matrix4();
      const land = (at: V3) => {
        const k = count++ % DOTS;
        spots.setXYZ(k, at[0] * 1.012, at[1] * 1.012, at[2] * 1.012);
      };
      return (dt: number) => {
        const t = tally.current;
        const rigid = live.current.R;
        if (seen !== version.current) {
          seen = version.current;
          count = 0;
          threads.forEach((q, i) => Object.assign(q, { path: null, wait: i * 0.12 }));
          // Something to see at once, before time starts.
          for (let n = 0; n < 400; n++) one(t, rigid, land);
        }
        const busy = performance.now();
        if (dt > 0) for (let n = 0; n < 60 && t.total < ENOUGH && performance.now() - busy < 4; n++) one(t, rigid, land);
        threads.forEach((q, i) => {
          if (!q.path) {
            q.wait -= dt;
            if (q.wait <= 0) {
              // Keep trying until one is found that really arrives.
              for (let n = 0; n < 20 && !q.path; n++) {
                const a = arrival(t.random);
                const got = traceArrival(rigid, a.at, a.dir, 9);
                if (got.from === 'space') q.path = thin(got.path).reverse();
              }
              q.at = seen === version.current && dt === 0 && q.path ? q.path.length : 0;
            }
          }
          if (q.path) {
            q.at += dt * Math.max(60, q.path.length / 2.6);
            const n = Math.min(q.path.length, Math.ceil(q.at));
            q.t.set(q.path.slice(0, n));
            const tip = q.path[Math.max(0, n - 1)];
            heads.setMatrixAt(i, m.makeTranslation(tip[0], tip[1], tip[2]));
            if (q.at > q.path.length + 40) {
              q.path = null;
              q.wait = 0.2;
            }
          } else {
            q.t.set([]);
            heads.setMatrixAt(i, m.makeScale(0, 0, 0));
          }
        });
        heads.instanceMatrix.needsUpdate = true;
        spots.needsUpdate = true;
        dots.setDrawRange(0, Math.min(count, DOTS));
        const clock = performance.now();
        if (clock - last.current > 200) {
          last.current = clock;
          if (dt > 0) redraw();
        }
      };
    },
    [live, redraw],
  );

  const t = tally.current;
  const highest = stormerCutoff(0);
  // Below this latitude nothing comes straight down.
  const edge = R >= highest ? 0 : Math.acos((R / highest) ** 0.25) / DEG;
  const plot = panel(w, h, { x: 0, y: 0, w, h }, [-90, 90], [0, 1.08], { left: 46, right: 14, top: 30, bottom: 40 });
  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      drawAxes(ctx, plot, [-90, -60, -30, 0, 30, 60, 90], [0, 0.5, 1], { xLabel: 'magnetic latitude (degrees)', fmtX: tick, fmtY: (v) => `${100 * v}%` });
      above(ctx, plot, 'arrivals, compared with an Earth that has no field');
      for (let b = 0; b < BANDS; b++) {
        if (!t.tried[b]) continue;
        const f = t.landed[b] / t.tried[b];
        const [x0, x1] = [plot.x(-90 + b * 10), plot.x(-80 + b * 10)];
        ctx.fillStyle = INK.measured;
        ctx.fillRect(x0 + 1.5, plot.y(f), x1 - x0 - 3, plot.y(0) - plot.y(f));
      }
      if (edge > 0)
        for (const side of [-1, 1]) line(ctx, plot.x(side * edge), plot.top, plot.x(side * edge), plot.top + plot.height, INK.exact, 1.5, [5, 5]);
      if (edge > 12) label(ctx, 'none straight down', plot.x(0), plot.top + 14, INK.exact, 'center');
    },
    [w, h, now, R, edge],
  );
  const whole = t.landed.reduce((a, b) => a + b, 0) / Math.max(1, t.total);
  const GeV = Math.sqrt(R * R + 0.938272 ** 2) - 0.938272;
  const middle = (t.landed[8] + t.landed[9]) / Math.max(1, t.tried[8] + t.tried[9]);
  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={`${R}|${version.current}`} view={{ turn: 0.6, tilt: 0.5 }} distance={8.6} label="The Earth with cosmic rays winding in through its magnetic field. Drag the background to turn it." className="h-[360px] sm:h-[460px]" />
      <div ref={box} className="relative h-[210px] w-full" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`Share of cosmic rays that get through, by magnetic latitude. Overall ${fmt(100 * whole, 0)} per cent.`} />
      </div>
      <DemoControls>
        <LabeledSlider label="Energy of each proton" value={logR} displayValue={`${sci(GeV, 1)} GeV`} min={-0.1} max={1.8} step={0.05} onValueChange={setLogR} />
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={again}>Clear the map</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(100 * whole, 0)}%`} label="get through, over the whole Earth" />
          <DemoStat value={t.lowest < 90 ? `${fmt(t.lowest, 0)}°` : '—'} label="nearest to the magnetic equator so far" />
          <DemoStat value={edge > 0 ? `${fmt(edge, 0)}°` : 'none'} label="Størmer’s limit for falling straight down" />
        </div>
        <DemoCallout>
          {middle > 0.9 ? (
            <>At this energy the field hardly matters, and they come down everywhere alike.</>
          ) : middle > 0.02 ? (
            <>Some now reach the equator, most of them out of the western sky: a positive charge falling towards the Earth is pushed east. In the 1930s that lopsidedness showed that cosmic rays are mainly positive.</>
          ) : (
            <>The field turns away everything aimed at the tropics. Near the magnetic poles the field lines lead down to the ground, and there the way is open.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.power}>paths of protons that arrive ({SHOWN} at a time)</Key>
          <Key colour={INK.measured} dot>places where one came down</Key>
          <Key colour={INK.B}>magnetic axis and field lines</Key>
        </Legend>
        <DemoNote>
          Protons of one energy, raining in evenly from all sides on a dipole field. To find those that arrive, a random landing is chosen and its path is followed backwards; if it leads out to space, the proton is real. {t.total >= ENOUGH ? `Counting stopped at ${ENOUGH.toLocaleString('en')} tries.` : `${t.total.toLocaleString('en')} tries so far.`} The map keeps the latest {DOTS.toLocaleString('en')} landings. In life the air stops most of them, and what reaches the
          ground is a shower of other particles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function one(t: Tally, R: number, land: (at: V3) => void) {
  const a = arrival(t.random);
  const lat = Math.asin(Math.max(-1, Math.min(1, a.at[2] / 1.00001))) / DEG;
  const b = Math.min(BANDS - 1, Math.floor((lat + 90) / 10));
  t.tried[b]++;
  t.total++;
  if (traceArrival(R, a.at, a.dir).from !== 'space') return;
  t.landed[b]++;
  t.lowest = Math.min(t.lowest, Math.abs(lat));
  land(a.at);
}
/** Few enough points for one thread. */
function thin(p: V3[]): V3[] {
  const k = Math.ceil(p.length / (TRACK - 2));
  return p.filter((_, i) => i % k === 0 || i === p.length - 1);
}
