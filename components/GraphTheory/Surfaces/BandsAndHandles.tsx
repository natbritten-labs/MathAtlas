'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import type { Pt } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { fewestHandles, genus, sevenRound } from '@/lib/graph-theory/surfaces';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, cssPoint, letter, several, useCanvas, useSimLoop, useStill } from '../shared/kit';

const GRAPHS = {
  five: { name: 'Five, all joined', drawn: P.complete(5), least: 1, best: null },
  wells: { name: 'Houses and wells', drawn: { ...P.bipartite(3, 3), at: P.ring(6).map((_, i, r) => r[i < 3 ? 2 * i : 2 * (i - 3) + 1]) }, least: 1, best: null },
  cube: { name: 'Cube', drawn: P.hypercube(3), least: 0, best: null },
  petersen: { name: 'Petersen', drawn: P.petersen(), least: 1, best: null },
  seven: { name: 'Seven, all joined', drawn: P.complete(7), least: 1, best: sevenRound() },
} as const;
type Name = keyof typeof GRAPHS;
const TAU = 2 * Math.PI;
const mod = (a: number, m = TAU) => ((a % m) + m) % m;

/** The neighbours of each vertex in the order in which straight edges leave it. */
export const roundOf = ({ graph, at }: P.Drawn): number[][] =>
  Array.from({ length: graph.n }, (_, v) =>
    graph.edges.flatMap(([a, b]) => (a === v ? [b] : b === v ? [a] : [])).sort((p, q) => Math.atan2(at[p][1] - at[v][1], at[p][0] - at[v][0]) - Math.atan2(at[q][1] - at[v][1], at[q][0] - at[v][0])),
  );

/** Angles at which the edges leave a vertex: evenly spaced in the given order, turned to suit the directions they go in. */
export function ports(round: readonly (readonly number[])[], at: readonly Pt[], stretch = 1): number[][] {
  return round.map((r, v) => {
    const gap = TAU / Math.max(1, r.length);
    let [s, c] = [0, 0];
    r.forEach((w, i) => {
      const a = Math.atan2(at[w][1] - at[v][1], stretch * (at[w][0] - at[v][0])) - i * gap;
      s += Math.sin(a);
      c += Math.cos(a);
    });
    const start = Math.atan2(s, c);
    return r.map((_, i) => start + i * gap);
  });
}
const faceColour = (f: number, all: number, alpha = 1) => `hsla(${Math.round((f * 360) / Math.max(all, 1) + 168) % 360}, 78%, ${f % 2 ? 72 : 60}%, ${alpha})`;

export function BandsAndHandles() {
  const [name, setName] = useState<Name>('five');
  const { drawn, least, best } = GRAPHS[name];
  const [round, setRound] = useState<readonly (readonly number[])[]>(() => roundOf(GRAPHS.five.drawn));
  const [chosen, setChosen] = useState(0);
  const [walk, setWalk] = useState(0);
  const [step, setStep] = useState(0);
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  const seed = useRef(1);
  const { faces, genus: handles } = useMemo(() => genus(round), [round]);
  const face = faces[Math.min(walk, faces.length - 1)];
  useSimLoop((dt) => setStep((s) => s + 1.1 * dt), !still, box);
  const load = (k: Name) => (setName(k), setRound(roundOf(GRAPHS[k].drawn)), setChosen(0), setWalk(0));
  const seat = (w: number, h: number) => {
    const u = 0.68 * Math.min(w / 2, h / 2);
    const across = Math.min(0.74 * (w / 2), 1.35 * u);
    return { place: drawn.at.map(([x, y]): Pt => [w / 2 + (x * across) / 0.9, h / 2 - 0.04 * h + (y * u) / 0.9]), R: Math.max(17, Math.min(25, u * 0.13)) };
  };
  const canvas = useCanvas((ctx, w, h) => {
    const { place, R } = seat(w, h);
    const angle = ports(round, place);
    const half = R * 0.3;
    /** Which face runs along the side of the step from v to its i-th neighbour. */
    const along = new Map<string, number>();
    faces.forEach((f, k) => f.forEach((v, i) => along.set(`${v},${f[(i + 1) % f.length]}`, k)));
    const curve = (v: number, x: number) => {
      const [a, b] = [angle[v][round[v].indexOf(x)], angle[x][round[x].indexOf(v)]];
      const [p, q] = [place[v], place[x]];
      const reach = 0.36 * Math.hypot(q[0] - p[0], q[1] - p[1]) + R;
      const c = [p[0], p[1], p[0] + reach * Math.cos(a), p[1] + reach * Math.sin(a), q[0] + reach * Math.cos(b), q[1] + reach * Math.sin(b), q[0], q[1]];
      return (t: number, off = 0): [number, number] => {
        const s = 1 - t;
        const [k0, k1, k2, k3] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
        const [d0, d1, d2] = [s * s, 2 * s * t, t * t];
        const [dx, dy] = [0, 1].map((i) => d0 * (c[2 + i] - c[i]) + d1 * (c[4 + i] - c[2 + i]) + d2 * (c[6 + i] - c[4 + i]));
        const long = Math.hypot(dx, dy) || 1;
        return [k0 * c[0] + k1 * c[2] + k2 * c[4] + k3 * c[6] - (off * dy) / long, k0 * c[1] + k1 * c[3] + k2 * c[5] + k3 * c[7] + (off * dx) / long];
      };
    };
    const trace = (f: (t: number, off?: number) => [number, number], off: number) => {
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const [x, y] = f(i / 36, off);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
    };
    const current = faces.indexOf(face);
    const line = (f: number) => {
      ctx.strokeStyle = faceColour(f, faces.length, f === current ? 1 : 0.75);
      ctx.lineWidth = f === current ? 4.5 : 2.2;
    };
    ctx.lineJoin = 'round';
    drawn.graph.edges.forEach(([a, b]) => {
      const f = curve(a, b);
      ctx.lineCap = 'butt';
      trace(f, 0);
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 2 * half + 9;
      ctx.stroke();
      ctx.strokeStyle = '#24344d';
      ctx.lineWidth = 2 * half;
      ctx.stroke();
      // The band has two sides. Going from a to b, the face we follow lies on the one, coming back on the other.
      trace(f, -half);
      line(along.get(`${a},${b}`)!);
      ctx.stroke();
      trace(f, half);
      line(along.get(`${b},${a}`)!);
      ctx.stroke();
    });
    const open = Math.asin(half / R);
    place.forEach(([x, y], v) => {
      ctx.fillStyle = '#24344d';
      ctx.beginPath();
      ctx.arc(x, y, R, 0, TAU);
      ctx.fill();
      // Rim of the disc between one band and the next.
      angle[v].forEach((a, i) => {
        const next = angle[v][(i + 1) % angle[v].length] + (i + 1 === angle[v].length ? TAU : 0);
        ctx.beginPath();
        ctx.arc(x, y, R, a + open, next - open);
        line(along.get(`${v},${round[v][(i + 1) % round[v].length]}`)!);
        ctx.stroke();
      });
      if (v === chosen) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(x, y, R + 9, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter(v), x, y + 0.5);
    });
    if (face?.length) {
      const s = mod(step, face.length);
      const i = Math.floor(s);
      const [x, y] = curve(face[i], face[(i + 1) % face.length])(s - i, -half);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = faceColour(current, faces.length);
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }, [round, drawn, faces, face, step, chosen]);

  const shift = (v: number, i: number, by: number) => {
    const r = [...round[v]];
    const j = mod(i + by, r.length);
    [r[i], r[j]] = [r[j], r[i]];
    setRound(round.map((o, u) => (u === v ? r : o)));
  };
  const drag = useSinglePointerDrag<{ v: number; w: number }>({
    onStart: (e) => {
      const el = e.currentTarget;
      const [x, y] = cssPoint(e);
      const { place, R } = seat(el.clientWidth, el.clientHeight);
      const v = place.reduce((b, p, i) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(place[b][0] - x, place[b][1] - y) ? i : b), 0);
      const d = Math.hypot(place[v][0] - x, place[v][1] - y);
      if (d > R * 2.6) return null;
      setChosen(v);
      if (d < R * 0.6) return null;
      const a = Math.atan2(y - place[v][1], x - place[v][0]);
      const angles = ports(round, place)[v];
      const away = angles.map((b) => Math.abs(mod(a - b + Math.PI) - Math.PI));
      const i = away.indexOf(Math.min(...away));
      return { v, w: round[v][i] };
    },
    onMove: (e, s) => {
      const el = e.currentTarget;
      const [x, y] = cssPoint(e);
      const { place } = seat(el.clientWidth, el.clientHeight);
      const angles = ports(round, place)[s.v];
      const i = round[s.v].indexOf(s.w);
      if (i < 0 || angles.length < 3) return;
      const off = mod(Math.atan2(y - place[s.v][1], x - place[s.v][0]) - angles[i] + Math.PI) - Math.PI;
      if (Math.abs(off) > (0.6 * TAU) / angles.length) shift(s.v, i, Math.sign(off));
    },
  });
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas
          ref={canvas}
          {...drag}
          role="img"
          aria-label={`${GRAPHS[name].name}, with a disc for each vertex and a band for each edge. The rim falls into ${faces.length} closed curves. The buttons below change the order of the bands.`}
          className="block h-[380px] w-full sm:h-[540px]"
          style={{ background: INK.background, touchAction: 'pinch-zoom' }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Graph" value={name} onValueChange={load} options={(Object.keys(GRAPHS) as Name[]).map((k) => ({ value: k, label: GRAPHS[k].name }))} />
        <OptionGroup aria-label="Vertex to change" value={chosen} onValueChange={setChosen} options={round.map((_, v) => ({ value: v, label: letter(v) }))} />
        <div className="flex flex-wrap gap-2">
          {round[chosen].map((w, i) => (
            <ActionButton key={w} onClick={() => shift(chosen, i, 1)}>Move the band to {letter(w)}</ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRound(best && seed.current % 2 === 0 ? best : fewestHandles(drawn.graph, makeRandom(++seed.current), 2500, round).round)} disabled={handles === least}>Look for fewer handles</ActionButton>
          {best && <ActionButton onClick={() => setRound(best)} disabled={handles === least}>Show the best order</ActionButton>}
          <ActionButton onClick={() => setWalk((Math.min(walk, faces.length - 1) + 1) % faces.length)} disabled={faces.length < 2}>Follow the next curve</ActionButton>
          <ActionButton onClick={() => load(name)}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={faces.length} label={faces.length === 1 ? 'closed curve along the rim' : 'closed curves along the rim'} />
          <DemoStat value={`${round.length} − ${drawn.graph.edges.length} + ${faces.length} = ${String(round.length - drawn.graph.edges.length + faces.length).replace('-', '−')}`} label="vertices − edges + faces" />
          <DemoStat value={handles} label={handles === 1 ? 'handle' : 'handles'} />
          <DemoStat value={least} label="the fewest possible" />
        </div>
        <DemoCallout>
          {handles === least
            ? handles === 0
              ? 'Glue a disc to each curve and you get a sphere: this graph can be drawn without crossings in the plane.'
              : `Glue a disc to each of the ${faces.length} curves and you get a surface with ${several(handles, 'handle', 'handles')}, a torus. No order of the bands does better, since on a sphere this graph cannot be drawn.`
            : `The rim is ${several(faces.length, 'closed curve', 'closed curves')}. Glue a disc to each, and the result is a closed surface with ${several(handles, 'handle', 'handles')}. More curves mean fewer handles. Drag the end of a band round its disc and see whether you can get more.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
