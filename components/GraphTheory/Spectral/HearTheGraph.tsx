'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { useDemoSound } from '@/components/WavesAndOptics/shared/kit';
import { playSamples } from '@/components/Fourier/shared/audio';
import { components, indexOfEdge, withEdge, withoutEdge, type Pt } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { eigen } from '@/lib/graph-theory/spectral';
import { laplacian } from '@/lib/graph-theory/trees';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, cssPoint, label, letter, several, useCanvas, useSimLoop, useStill } from '../shared/kit';

const PRESETS = {
  one: ['Soundalike 1', () => P.soundalikes()[0]],
  two: ['Soundalike 2', () => P.soundalikes()[1]],
  path: ['String', () => P.path(9)],
  ring: ['Ring', () => P.cycle(9)],
  star: ['Star', () => P.star(8)],
  cube: ['Cube', () => P.hypercube(3)],
} as const;
type Preset = keyof typeof PRESETS;

/** The pitch, in hertz, of a vibration with this eigenvalue: masses on springs swing in proportion to its square root. */
const PITCH = 200;
const NIL = 1e-9;
const RATE = 22050;

/** Two seconds of a struck graph: each vibration a pure tone that dies away. */
export function strike(values: readonly number[], sizes: readonly number[]): Float32Array {
  const out = new Float32Array(2.4 * RATE);
  const total = sizes.reduce((s, a, k) => s + (values[k] > NIL ? Math.abs(a) : 0), 0) || 1;
  values.forEach((v, k) => {
    if (v <= NIL || Math.abs(sizes[k]) < NIL) return;
    const w = (2 * Math.PI * PITCH * Math.sqrt(v)) / RATE;
    for (let i = 0; i < out.length; i++) out[i] += (sizes[k] / total) * Math.sin(w * i) * Math.exp((-2.2 * i) / RATE);
  });
  return out;
}

export function HearTheGraph() {
  const box = useRef<HTMLDivElement>(null);
  const sound = useDemoSound(box);
  const still = useStill();
  const [preset, setPreset] = useState<Preset | ''>('one');
  const [drawn, setDrawn] = useState<P.Drawn>(PRESETS.one[1]);
  const [tool, setTool] = useState<'pluck' | 'draw'>('pluck');
  /** What was last set going: one vibration, or a vertex that was plucked. */
  const [play, setPlay] = useState<{ mode: number } | { vertex: number }>({ mode: 1 });
  const [time, setTime] = useState(0);
  const { graph, at } = drawn;
  const { values, vectors } = useMemo(() => eigen(laplacian(graph)), [graph]);
  const pieces = useMemo(() => components(graph).count, [graph]);
  const mode = 'mode' in play ? Math.min(play.mode, graph.n - 1) : -1;
  const sizes = useMemo(() => values.map((v, k) => (v <= NIL ? 0 : 'vertex' in play ? vectors[k][play.vertex] : k === mode ? 1 : 0)), [values, vectors, play, mode]);
  const top = useMemo(() => {
    const start = graph.edges.length ? vectors[0].map((_, v) => Math.abs(sizes.reduce((s, a, k) => s + a * vectors[k][v], 0))) : [0];
    return Math.max(...start) || 1;
  }, [graph, vectors, sizes]);
  const fade = 'vertex' in play ? Math.exp(-0.35 * time) : 1;
  useSimLoop((dt) => setTime((t) => t + dt), !still && fade > 0.01 && graph.edges.length > 0, box);
  const swing = values.map((v) => Math.cos(3.2 * Math.sqrt(Math.max(0, v)) * time));
  const z = at.map((_, v) => (fade / top) * sizes.reduce((s, a, k) => s + a * vectors[k][v] * swing[k], 0));
  const flat = (p: Pt): Pt => [p[0], 0.62 * p[1] + 0.12];
  const lifted = at.map((p, v): Pt => [p[0], flat(p)[1] - 0.3 * z[v]]);
  const go = (what: typeof play) => {
    setPlay(what);
    setTime(0);
  };
  const load = (d: P.Drawn, name: Preset | '') => {
    sound.stop();
    setDrawn(d);
    setPreset(name);
    go({ mode: 1 });
  };
  const edit = (a: number, b: number) => {
    const k = indexOfEdge(graph, a, b);
    load({ graph: k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b), at }, '');
  };
  const listen = (amps: readonly number[]) => sound.play((ctx, out) => playSamples(ctx, out, strike(values, amps), RATE, { onEnded: sound.ended }));
  const pluck = (v: number) => {
    go({ vertex: v });
    listen(vectors.map((x) => x[v]));
  };
  const high = Math.max(3, Math.ceil(Math.sqrt(values[values.length - 1]) + 0.2));
  /** Equal eigenvalues share a place on the axis; the bar is as long as there are of them. */
  const notes = useMemo(() => {
    const out: { value: number; ks: number[] }[] = [];
    values.forEach((v, k) => (out.length && Math.abs(out[out.length - 1].value - v) < 1e-7 ? out[out.length - 1].ks.push(k) : out.push({ value: Math.max(0, v), ks: [k] })));
    return out;
  }, [values]);
  const now = notes.find((o) => o.ks.includes(mode));
  const across = (w: number, v: number) => 24 + ((w - 48) * Math.sqrt(v)) / high;
  const canvas = useCanvas((ctx, w, h) => {
    label(ctx, 'pitch', 24, 14, INK.dim);
    ctx.strokeStyle = INK.axis;
    ctx.beginPath();
    ctx.moveTo(24, h - 28);
    ctx.lineTo(w - 24, h - 28);
    ctx.stroke();
    for (const { value, ks } of notes) {
      const x = across(w, value);
      ks.forEach((k, i) => {
        const y = h - 34 - i * 13;
        const loud = Math.min(1, Math.abs(sizes[k]) / Math.max(...sizes.map(Math.abs), 1e-9));
        ctx.fillStyle = value <= NIL ? 'rgba(148, 163, 184, 0.5)' : k === mode ? INK.pick : INK.node;
        ctx.globalAlpha = value <= NIL || mode === k ? 1 : 0.25 + 0.75 * loud;
        ctx.fillRect(x - 5, y - 10, 10, 11);
        ctx.globalAlpha = 1;
      });
    }
    // Numbers under the notes, unless they would run into each other.
    let end = -99;
    for (const { value } of notes) {
      const x = across(w, value);
      if (x - 14 < end) continue;
      label(ctx, value <= NIL ? 'silent' : String(Math.round(PITCH * Math.sqrt(value))), x, h - 13, INK.dim, 'center');
      end = x + 18;
    }
  }, [notes, sizes, mode, high]);
  const twin = preset === 'one' || preset === 'two';
  return (
    <DemoFrame>
      <div ref={box}>
        <GraphBoard
          graph={graph}
          at={lifted}
          under={({ ctx, x, y }) => {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
            at.forEach((p, v) => {
              const [px, py] = [x(p[0]), y(flat(p)[1])];
              ctx.beginPath();
              ctx.ellipse(px, py, 11, 5, 0, 0, 2 * Math.PI);
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px, y(lifted[v][1]));
              ctx.stroke();
            });
          }}
          onVertex={tool === 'pluck' ? pluck : undefined}
          onLink={tool === 'draw' ? edit : undefined}
          onEdge={tool === 'draw' ? (k) => edit(graph.edges[k][0], graph.edges[k][1]) : undefined}
          node={(v) => ({ r: 13, label: letter(v), fill: Math.abs(z[v]) < 0.04 ? '#cbd5e1' : z[v] > 0 ? INK.pick : INK.other })}
          edge={() => ({ width: 3 })}
          className="h-[300px] sm:h-[400px]"
          label="A graph of balls and springs, swinging up and down."
        />
        <canvas
          ref={canvas}
          role="img"
          aria-label={`The notes of the graph: ${notes.map((o) => (o.value <= NIL ? `${o.ks.length} silent` : `${Math.round(PITCH * Math.sqrt(o.value))} hertz${o.ks.length > 1 ? `, ${o.ks.length} times` : ''}`)).join('; ')}.`}
          onClick={(e) => {
            const [px] = cssPoint(e);
            const w = e.currentTarget.clientWidth;
            const sounding = notes.filter((o) => o.value > NIL);
            if (!sounding.length) return;
            const best = sounding.reduce((a, b) => (Math.abs(across(w, b.value) - px) < Math.abs(across(w, a.value) - px) ? b : a));
            go({ mode: best.ks[(best.ks.indexOf(mode) + 1) % best.ks.length] });
          }}
          className="block h-[130px] w-full cursor-pointer border-t border-white/10"
          style={{ background: INK.background }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Graph" value={preset as Preset} onValueChange={(k) => load(PRESETS[k][1](), k)} options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k][0] }))} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'pluck', label: 'Pluck a vertex' }, { value: 'draw', label: 'Change edges' }]} />
          <ActionButton onClick={() => go({ mode: mode < 0 || mode >= graph.n - 1 ? pieces : Math.max(pieces, mode + 1) })} disabled={pieces >= graph.n}>Next vibration</ActionButton>
        </div>
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={() => listen(values.map(() => 1))} onStop={sound.stop} playLabel="Hear all its notes" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={now && now.value > NIL ? `${Math.round(PITCH * Math.sqrt(now.value))} Hz` : '—'} label="this vibration" />
          <DemoStat value={values.filter((v) => v > NIL).length} label="notes, repeats included" />
          <DemoStat value={pieces} label={pieces === 1 ? 'silent one: the graph is in one piece' : 'silent ones: that many pieces'} />
        </div>
        <DemoCallout>
          {pieces === graph.n
            ? 'With no springs nothing can swing. Draw some edges.'
            : 'vertex' in play
              ? `You plucked ${letter(play.vertex)}. The movement is a mixture of the pure vibrations, and the brighter a block below, the more of it there is. Vibrations in which ${letter(play.vertex)} stands still take no part.`
              : twin
                ? 'Play all the notes of Soundalike 1, then those of Soundalike 2. They are exactly the same, although only the second graph contains a triangle. You can’t always hear the shape of a graph.'
                : `In a pure vibration all the balls swing in step, some up while others are down.${now && now.ks.length > 1 ? ` This pitch belongs to ${several(now.ks.length, 'vibration')}, so mixtures of them have it as well.` : ''} Tap a vertex to pluck it.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
