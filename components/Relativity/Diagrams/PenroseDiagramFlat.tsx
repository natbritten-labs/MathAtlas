'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { extend, foreverAccelerating, squeeze, unsqueeze } from '@/lib/relativity/diagrams';
import { lightMeets, makeTimelike, type Event2 } from '@/lib/relativity/minkowski';
import { Callout, clamp, disc, drawEvent, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makePlane, Pair, Panel, polyline, SMALL, Stage } from '../shared/kit';

const H = Math.PI / 2;
type Life = 'rest' | 'coast' | 'rocket' | 'drawn';

/** All of space and all of time on one page: flat spacetime's Penrose diagram, beside the ordinary one. */
export function PenroseDiagramFlat() {
  const [life, setLife] = useState<Life>('rocket');
  const [beta, setBeta] = useState(0.7);
  const [drawn, setDrawn] = useState<Event2[]>([]);
  const [stroke, setStroke] = useState<Event2[] | null>(null);
  const [P, setP] = useState<Event2>({ x: -1.2, t: -0.4 });
  const [reach, setReach] = useState(4);
  const straight = (b: number) => extend([{ x: -0.1 * b, t: -0.1 }, { x: 0, t: 0 }, { x: 0.1 * b, t: 0.1 }]);
  const traveller = life === 'rest' ? straight(0) : life === 'coast' ? straight(beta) : life === 'rocket' ? foreverAccelerating(0.8) : drawn.length > 2 ? extend(drawn) : [];
  const live = stroke ? makeTimelike(stroke).line : null;
  // On the rocket the horizon is exact; a long polyline would only come close.
  const seenBy = (() => {
    if (traveller.length < 2) return null;
    if (life === 'rocket' && P.t - P.x >= 0) return null;
    const hits = ([1, -1] as const).map((d) => lightMeets(traveller, P, d)).filter((e): e is Event2 => e !== null);
    return hits.length ? hits.reduce((a, b) => (a.t < b.t ? a : b)) : null;
  })();
  const diamond = (w: number, h: number) => makePlane(w, h, (Math.min(w, h) * 0.45) / H);
  const window_ = (w: number, h: number) => makePlane(w, h, Math.min(w, h) / (2 * reach));
  const strokePointer = (toEvent: (x: number, y: number, w: number, h: number) => Event2) => ({
    start: (x: number, y: number, w: number, h: number) => {
      if (life !== 'drawn') return null;
      setStroke([toEvent(x, y, w, h)]);
      return { x, y };
    },
    move: (x: number, y: number, s: { x: number; y: number }, w: number, h: number) => {
      if (Math.hypot(x - s.x, y - s.y) < 4) return;
      s.x = x;
      s.y = y;
      setStroke((v) => [...(v ?? []), toEvent(x, y, w, h)]);
    },
    end: () => {
      if (stroke) {
        const made = makeTimelike(stroke).line;
        if (made.length > 3) setDrawn(made);
      }
      setStroke(null);
    },
  });
  const place = (e: Event2) => setP({ x: clamp(e.x, -60, 60), t: clamp(e.t, -60, 60) });
  const many = Array.from({ length: 121 }, (_, i) => Math.sinh((i - 60) / 7.5));

  return (
    <DemoFrame>
      <Pair>
        <Panel title={`Ordinary diagram: ${fmt(reach, 0)} seconds each way`}>
          <Stage
            label="An ordinary spacetime diagram with the traveller and the event P"
            height={() => 330}
            draw={(ctx, w, h) => {
              const p = window_(w, h);
              const step = reach > 12 ? 5 : reach > 6 ? 2 : 1;
              for (let k = -60; k <= 60; k += step) {
                line(ctx, p.px(k), 0, p.px(k), h, k ? INK.grid : INK.axis);
                line(ctx, 0, p.py(k), w, p.py(k), k ? INK.grid : INK.axis);
              }
              const toXY = (l: readonly Event2[]) => l.map((e) => [p.px(e.x), p.py(e.t)] as [number, number]);
              for (const d of [-1, 1]) polyline(ctx, toXY([P, { x: P.x + d * 200, t: P.t + 200 }]), INK.light, 1.6, [5, 4]);
              if (life === 'rocket') polyline(ctx, toXY([{ x: -200, t: -200 }, { x: 200, t: 200 }]), INK.data, 1.6);
              polyline(ctx, toXY(traveller), INK.mover, 3);
              if (live) polyline(ctx, toXY(live), INK.event, 2);
              if (seenBy) disc(ctx, p.px(seenBy.x), p.py(seenBy.t), 5, INK.light);
              drawEvent(ctx, p.px(P.x), p.py(P.t), 'P', INK.event, 'left');
            }}
            pointer={life === 'drawn' ? strokePointer((x, y, w, h) => window_(w, h).at(x, y)) : undefined}
            overlay={(w, h) => {
              const p = window_(w, h);
              const x = p.px(P.x);
              const y = p.py(P.t);
              return x > 0 && x < w && y > 0 && y < h ? <Grip x={x} y={y} colour={INK.event} name="Event P" value={`${fmt(P.x, 1)}, ${fmt(P.t, 1)}`} onMove={(X, Y) => place(p.at(clamp(X, 4, w - 4), clamp(Y, 4, h - 4)))} onNudge={(a, b) => place(p.at(clamp(x + 0.1 * a * p.unit, 4, w - 4), clamp(y - 0.1 * b * p.unit, 4, h - 4)))} /> : null;
            }}
          />
        </Panel>
        <Panel title="Penrose diagram: all of it" tone={INK.exact}>
          <Stage
            label="All of flat spacetime squeezed into a diamond, with the same traveller and event"
            height={() => 330}
            draw={(ctx, w, h) => {
              const p = diamond(w, h);
              const toXY = (l: readonly Event2[]) => l.map((e) => squeeze(e)).map((e) => [p.px(e.x), p.py(e.t)] as [number, number]);
              const corner = [[0, H], [H, 0], [0, -H], [-H, 0], [0, H]].map(([x, t]) => [p.px(x), p.py(t)] as [number, number]);
              if (life === 'rocket') {
                ctx.fillStyle = INK.dataSoft;
                ctx.beginPath();
                [[-H, 0], [0, H], [H / 2, H / 2], [-H / 2, -H / 2]].forEach(([x, t], i) => (i ? ctx.lineTo(p.px(x), p.py(t)) : ctx.moveTo(p.px(x), p.py(t))));
                ctx.fill();
              }
              for (const k of [-20, -8, -4, -2, -1, 0, 1, 2, 4, 8, 20]) {
                polyline(ctx, toXY(many.map((s) => ({ x: s, t: k }))), k ? 'rgba(148,163,184,0.25)' : INK.axis, 1);
                polyline(ctx, toXY(many.map((s) => ({ x: k, t: s }))), k ? 'rgba(148,163,184,0.25)' : INK.axis, 1);
              }
              // The window of the first picture.
              const r = reach;
              const side = Array.from({ length: 21 }, (_, i) => -r + (r * i) / 10);
              polyline(ctx, toXY([...side.map((s) => ({ x: s, t: -r })), ...side.map((s) => ({ x: r, t: s })), ...side.map((s) => ({ x: -s, t: r })), ...side.map((s) => ({ x: -r, t: -s }))]), INK.home, 1.4, [4, 3]);
              polyline(ctx, corner, INK.light, 2);
              const q = squeeze(P);
              for (const d of [-1, 1]) {
                const s = (H - (q.t + d * q.x)) / 2;
                line(ctx, p.px(q.x), p.py(q.t), p.px(q.x + d * s), p.py(q.t + s), INK.light, 1.6, [5, 4]);
              }
              polyline(ctx, toXY(traveller), INK.mover, 3);
              if (live) polyline(ctx, toXY(live), INK.event, 2);
              if (seenBy) {
                const e = squeeze(seenBy);
                disc(ctx, p.px(e.x), p.py(e.t), 5, INK.light);
              }
              drawEvent(ctx, p.px(q.x), p.py(q.t), 'P', INK.event, 'left');
              label(ctx, 'the end of time', p.px(0), p.py(H) - 7, INK.dim, 'center', SMALL);
              label(ctx, 'the beginning', p.px(0), p.py(-H) + 9, INK.dim, 'center', SMALL);
            }}
            pointer={life === 'drawn' ? strokePointer((x, y, w, h) => { const e = diamond(w, h).at(x, y); return unsqueeze({ x: clamp(e.x, -1.3, 1.3), t: clamp(e.t, -1.3 + Math.abs(e.x), 1.3 - Math.abs(e.x)) }); }) : undefined}
            overlay={(w, h) => {
              const p = diamond(w, h);
              const q = squeeze(P);
              return (
                <Grip
                  x={p.px(q.x)}
                  y={p.py(q.t)}
                  colour={INK.event}
                  name="Event P on the Penrose diagram"
                  value={`${fmt(P.x, 1)}, ${fmt(P.t, 1)}`}
                  onMove={(X, Y) => {
                    const e = p.at(X, Y);
                    const k = Math.min(1, 1.53 / Math.max(1e-9, Math.abs(e.x) + Math.abs(e.t)));
                    place(unsqueeze({ x: e.x * k, t: e.t * k }));
                  }}
                  onNudge={(a, b) => place(unsqueeze({ x: q.x + 0.03 * a, t: q.t + 0.03 * b }))}
                />
              );
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>traveller</Key>
          <Key colour={INK.light} dashed>light sent from P</Key>
          <Key colour={INK.home} dashed>edge of the first picture</Key>
          {life === 'rocket' && <Key colour={INK.data}>the rocket never hears from here</Key>}
        </Legend>
        <OptionGroup aria-label="Traveller" value={life} onValueChange={setLife} options={[{ value: 'rocket', label: 'Speeds up for ever' }, { value: 'rest', label: 'Stays at rest' }, { value: 'coast', label: 'Coasts' }, { value: 'drawn', label: 'Draw one yourself' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Reach of the ordinary diagram" value={reach} min={2} max={30} step={1} displayValue={`${fmt(reach, 0)} s`} onValueChange={setReach} />
          {life === 'coast' && <LabeledSlider label="Coasting speed" value={beta} min={-0.95} max={0.95} step={0.01} displayValue={`${fmt(beta, 2)} c`} onValueChange={setBeta} />}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(P.x, 1)}, ${fmt(P.t, 1)}`} label="P: light-seconds, seconds" />
          <DemoStat value={seenBy ? `${fmt(seenBy.t, seenBy.t > 100 ? 0 : 1)} s` : traveller.length ? 'never' : '–'} label="when the traveller sees P, home time" alarming={!seenBy && traveller.length > 0} />
        </div>
        <Callout>
          {life === 'drawn' && traveller.length === 0 ? (
            <>Draw a world line in either picture. Beyond your stroke it coasts on for ever at the speed you gave it.</>
          ) : seenBy ? (
            <>
              Light from P reaches the traveller {seenBy.t > 200 ? 'very late' : `at ${fmt(seenBy.t, 1)} s`}. {life === 'rocket' ? 'Drag P up and across the red edge: past it, no light from P ever catches this rocket, though it always goes slower than light.' : 'Wherever you drag P, its light gets there in the end: a traveller who finally coasts arrives at the top corner, and every event lies below that.'}
            </>
          ) : (
            <>
              No light from P ever arrives. The rocket keeps speeding up, gains on light without reaching its speed, and ends on the edge of the diamond instead of at its top corner. Everything beyond the red edge is hidden from it: a horizon, without any gravity.
            </>
          )}
        </Callout>
      </DemoControls>
      <Keep name="P x" value={P.x} min={-60} max={60} onRestore={(x) => setP((o) => ({ ...o, x }))} />
      <Keep name="P t" value={P.t} min={-60} max={60} onRestore={(t) => setP((o) => ({ ...o, t }))} />
    </DemoFrame>
  );
}
