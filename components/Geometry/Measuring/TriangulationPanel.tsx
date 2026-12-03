'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { type Vec, dist, vec } from '@/lib/geometry/core';
import { chainAngles, chainSpread, solveChain } from '@/lib/geometry/survey';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '../shared/board';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { SpreadChart } from './SpreadChart';
import { degrees, fmt, group } from './format';

/**
 * Triangulation: a measured baseline and a chain of triangles across the
 * country. Only the baseline's length and the angles are measured; each
 * new side follows from the one before by the law of sines. Random errors
 * in the angles, propagated over many simulated surveys, show the
 * uncertainty growing along the chain.
 */

type Id = 'A' | 'B';
const VIEW: View = { xMin: -6, xMax: 48, yMin: -6, yMax: 10 };
const BOX: View = { xMin: -2.5, xMax: 3.5, yMin: -4, yMax: 8 };
const MIN_BASE = 0.4;
/** The hilltops the chain runs through, km. */
const HILLS: Vec[] = [vec(6, -1), vec(12, 6), vec(19, -2), vec(25, 7), vec(32, -1), vec(38, 6), vec(45, 0)];
const NAMES = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const TRIANGLES = HILLS.length;
const TRIALS = 300;
const SEED = 2024;

export function TriangulationPanel() {
  const [sigmaDeg, setSigmaDeg] = useState(0.1);
  const [shown, setShown] = useState(TRIANGLES);
  const [playing, setPlaying] = useState(false);
  const [clock, setClock] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const sigma = (sigmaDeg * Math.PI) / 180;

  const constrain = (id: Id, p: Vec, all: Record<Id, Vec>): Vec => {
    const q = vec(clamp(p.x, BOX.xMin, BOX.xMax), clamp(p.y, BOX.yMin, BOX.yMax));
    const other = all[id === 'A' ? 'B' : 'A'];
    return dist(q, other) < MIN_BASE ? all[id] : q;
  };

  const { ref, points, bind } = useBoard<Id>({
    view: VIEW,
    initial: { A: vec(0, 0), B: vec(1, 4) },
    constrain,
    draw: (b, P) => draw(b, P),
    deps: [shown, sigma, mounted],
  });

  const stations = useMemo(() => [points.A, points.B, ...HILLS], [points.A, points.B]);
  const truth = useMemo(() => chainAngles(stations), [stations]);
  const solved = useMemo(() => (truth ? solveChain(stations[0], stations[1], truth) : null), [stations, truth]);
  const spread = useMemo(() => (mounted && truth ? chainSpread(stations, sigma, TRIALS, SEED) : null), [mounted, truth, stations, sigma]);

  useAnimationLoop((dt) => {
    const next = clock + dt;
    if (next < 0.9) {
      setClock(next);
      return;
    }
    setClock(0);
    setShown((s) => {
      if (s >= TRIANGLES) {
        setPlaying(false);
        return s;
      }
      return s + 1;
    });
  }, playing);

  function draw(b: Board, P: Record<Id, Vec>) {
    b.grid(5);
    const st = [P.A, P.B, ...HILLS];
    const ok = truth;
    const sol = solved;
    // Every sightline, faint; the triangles solved so far, filled.
    for (let k = 0; k + 2 < st.length; k++) {
      b.segment(st[k], st[k + 2], { colour: 'rgba(148, 163, 184, 0.25)', width: 1, dash: [3, 4] });
      b.segment(st[k + 1], st[k + 2], { colour: 'rgba(148, 163, 184, 0.25)', width: 1, dash: [3, 4] });
    }
    const n = Math.min(shown, TRIANGLES);
    for (let k = 0; k < n; k++) b.polygon([st[k], st[k + 1], st[k + 2]], { colour: 'none', fill: k === n - 1 ? 'rgba(96, 165, 250, 0.22)' : 'rgba(96, 165, 250, 0.09)' });
    for (let k = 0; k < n; k++) {
      b.segment(st[k], st[k + 2], { colour: INK.result, width: 2 });
      b.segment(st[k + 1], st[k + 2], { colour: INK.result, width: 2 });
    }
    b.segment(P.A, P.B, { colour: INK.measured, width: 4.5 });
    if (n > 0 && ok) {
      const k = n - 1;
      b.angle(st[k], st[k + 1], st[k + 2], { colour: INK.angle, fill: true, radiusPx: 22, right: false });
      b.angle(st[k + 1], st[k], st[k + 2], { colour: INK.angle, fill: true, radiusPx: 22, right: false });
      // The far distance so far, from station 1.
      b.segment(P.A, st[n + 1], { colour: INK.tangent, width: 1.5, dash: [6, 4] });
    }
    // Where the simulated surveys put each station, spread drawn enlarged.
    const sp = spread;
    if (sp && n > 0) {
      const last = sp.perStation[n + 1].sd;
      const exag = enlargement(last, b.scale);
      for (let k = 2; k <= n + 1; k++) {
        for (const p of sp.clouds[k]) b.point(vec(st[k].x + exag * (p.x - st[k].x), st[k].y + exag * (p.y - st[k].y)), 'rgba(251, 191, 36, 0.45)', 1.4);
      }
      if (exag > 1.5) b.text(vec(VIEW.xMax, VIEW.yMin), `scatter of the survey positions drawn ×${group(exag)}`, { colour: INK.tangent, align: 'right', dx: -6, dy: -6 });
    }
    st.forEach((p, k) => {
      if (k < 2) return;
      b.polygon([vec(p.x - 0.7, p.y - 0.5), vec(p.x + 0.7, p.y - 0.5), vec(p.x, p.y + 0.6)], { colour: 'rgba(148, 163, 184, 0.7)', fill: k <= n + 1 ? 'rgba(52, 211, 153, 0.45)' : 'rgba(148, 163, 184, 0.2)', width: 1 });
      b.text(p, NAMES[k], { colour: INK.text, align: 'center', dy: k % 2 ? -12 : 22 });
    });
    if (!sol) b.text(vec((VIEW.xMin + VIEW.xMax) / 2, VIEW.yMax), 'A triangle is too thin to solve: move the baseline', { colour: INK.sine, align: 'center', dy: 14 });
    b.handle(P.A, NAMES[0]);
    b.handle(P.B, NAMES[1]);
  }

  const n = Math.min(shown, TRIANGLES);
  const current = solved && n > 0 ? solved.steps[n - 1] : null;
  const far = n + 1;
  const farTrue = dist(stations[0], stations[far]);
  const farFound = solved ? dist(solved.stations[0], solved.stations[far]) : null;
  const farSd = spread ? spread.perStation[far].sd : null;
  const base = dist(points.A, points.B);

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[340px] w-full touch-none"
        aria-label={`A chain of ${TRIANGLES} triangles from a baseline between stations 1 and 2, ${fmt(base, 2)} kilometres long, to the hilltop station ${NAMES[far]}. Drag station 1 or 2, or focus the picture and use the arrow keys, with Space to switch between them.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setShown((s) => Math.max(0, s - 1))} disabled={playing || shown === 0}>
            Back
          </ActionButton>
          <ActionButton onClick={() => setShown((s) => Math.min(TRIANGLES, s + 1))} disabled={playing || shown === TRIANGLES}>
            Next
          </ActionButton>
          <ActionButton
            primary={!playing}
            onClick={() => {
              if (!playing && shown >= TRIANGLES) setShown(0);
              setClock(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            {n} of {TRIANGLES} triangles solved
          </span>
        </div>
        <LabeledSlider label="Angle-reading error (standard deviation)" value={sigmaDeg} displayValue={`±${fmt(sigmaDeg, 2)}°`} min={0.01} max={1} step={0.01} tone="amber" onValueChange={setSigmaDeg} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(base, 3)} km`} label="baseline 1–2 (measured on the ground)" />
          <DemoStat value={farFound === null || n === 0 ? '—' : `${fmt(farFound, 3)} km`} label={`station 1 to ${NAMES[far]}, from angles alone`} tone="emerald" />
          <DemoStat value={n === 0 ? '—' : `${fmt(farTrue, 3)} km`} label={`station 1 to ${NAMES[far]}, true`} tone="teal" />
          <DemoStat value={farSd === null || n === 0 ? '…' : `±${group(farSd * 1000)} m`} label={`spread over ${TRIALS} surveys`} tone="amber" />
        </div>
        <DemoCallout tone={solved ? 'blue' : 'rose'}>
          {!solved ? (
            <>One of the triangles has an angle under 5°: the sightlines cross so obliquely that the chain cannot be solved reliably. Move station 1 or 2.</>
          ) : n === 0 ? (
            <>Only the baseline from station 1 to station 2 has been measured, {fmt(base, 3)} km. Press Next to solve the first triangle.</>
          ) : current ? (
            <div className="space-y-1">
              <div>
                Triangle {NAMES[n - 1]}–{NAMES[n]}–{NAMES[n + 1]}: the side from {NAMES[n - 1]} to {NAMES[n]}, {fmt(current.base, 3)} km, is known, and the angles {degrees(current.alpha)} at {NAMES[n - 1]} and {degrees(current.beta)} at {NAMES[n]} are measured.
              </div>
              <ol className="list-decimal space-y-0.5 pl-5 text-xs">
                {current.text.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ol>
              <div className="text-xs text-muted-foreground">
                In the working, A is station {NAMES[n - 1]}, B is station {NAMES[n]} and C is the new station {NAMES[n + 1]}. The side a from {NAMES[n]} to {NAMES[n + 1]}, {fmt(current.fromSecond, 3)} km, is the next triangle’s base.
              </div>
            </div>
          ) : null}
        </DemoCallout>
        <SpreadChart sds={spread ? spread.perStation.slice(2).map((s) => s.sd * 1000) : null} names={NAMES.slice(2)} highlight={n - 1} />
        <Legend>
          <Key colour={INK.handle}>baseline ends (stations 1 and 2) you drag</Key>
          <Key colour={INK.measured}>the measured baseline</Key>
          <Key colour={INK.result}>sides found by the law of sines</Key>
          <Key colour={INK.angle}>angles measured in the current triangle</Key>
          <Key colour={INK.tangent}>simulated survey positions</Key>
        </Legend>
        <DemoNote>
          The baseline is taken as exact; every angle in each simulated survey is read with a random error of the chosen standard deviation, and the whole chain is solved again. The spread is one standard deviation of the distance from station 1, in metres; the scatter on the map is enlarged so it can be seen. Map distances in kilometres.
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** A round enlargement (1, 2 or 5 × a power of ten) that makes a spread of `sd` world units about 14 pixels on screen. */
function enlargement(sd: number, scale: number): number {
  if (!(sd > 0) || !(scale > 0)) return 1;
  const raw = 14 / (sd * scale);
  if (raw <= 1) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [5, 2, 1].map((k) => k * p).find((s) => s <= raw) ?? p;
}
