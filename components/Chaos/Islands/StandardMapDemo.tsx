'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { canCompute, makeGpu } from '@/components/Electromagnetism/shared/gl';
import { fateOf, ISLAND_SHADER, orbitFrom, SPAN_LIMIT, WHOLE, wildShare, type Window } from '@/lib/chaos/islands';
import { Callout, clamp, disc, fmt, INK, KeepPoint, Key, label, LabeledSlider, Legend, paste, picture, SMALL, Stage, useTask } from '../shared/kit';

const QUICK = 320;
const FINE = 900;
const PLACES: { name: string; K: number; view: Window }[] = [
  { name: 'Everything', K: 1.1, view: WHOLE },
  { name: 'A ring of islands', K: 1.1, view: { x: 0.5, y: 0.5, span: 0.32 } },
  { name: 'Shore of the main island', K: 1.4, view: { x: 0.5, y: 0.26, span: 0.2 } },
];
interface Painter {
  canvas: HTMLCanvasElement;
  /** Returns the time it took, in milliseconds. */
  paint(v: Window, K: number, steps: number, side: number): number;
  dispose(): void;
}
function makePainter(): Painter | null {
  if (!canCompute()) return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = QUICK;
  const gpu = makeGpu(canvas);
  const pass = gpu?.pass(ISLAND_SHADER);
  if (!gpu || !pass) {
    gpu?.dispose();
    return null;
  }
  const { gl } = gpu;
  return {
    canvas,
    paint(v, K, steps, side) {
      const from = performance.now();
      if (canvas.width !== side) canvas.width = canvas.height = side;
      pass.use();
      gl.uniform2f(pass.at('u_mid'), v.x, v.y);
      gl.uniform1f(pass.at('u_span'), v.span);
      gl.uniform1f(pass.at('u_k'), K);
      gl.uniform1i(pass.at('u_steps'), steps);
      pass.draw(null, side, side);
      // Reading one pixel back waits for the card to finish.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - from;
    },
    dispose: () => gpu.dispose(),
  };
}
/** The kicked rotor as a map to explore: every pixel is a start, coloured by its fate. */
export function StandardMapDemo() {
  const [K, setK] = useState(1.1);
  const [view, setView] = useState<Window>(WHOLE);
  const [steps, setSteps] = useState(400);
  const [at, setAt] = useState<[number, number]>([0.5, 0.71]);
  const painter = useRef<Painter | null>(null);
  const [card, setCard] = useState<'?' | 'yes' | 'no'>('?');
  const [, tick] = useState(0);
  useEffect(() => {
    painter.current = makePainter();
    setCard(painter.current ? 'yes' : 'no');
    return () => {
      painter.current?.dispose();
      painter.current = null;
    };
  }, []);
  const key = `${K} ${view.x} ${view.y} ${view.span} ${steps}`;
  useEffect(() => {
    if (card !== 'yes') return;
    // A quick picture at once, a fine one when things have come to rest.
    const took = painter.current?.paint(view, K, Math.min(steps, 300), QUICK) ?? 0;
    tick((v) => v + 1);
    // A slow card gets a picture that it can finish in about half a second.
    const cost = (took * steps) / Math.min(steps, 300);
    const side = Math.round(clamp(QUICK * Math.sqrt(500 / Math.max(1, cost)), QUICK, FINE));
    const timer = setTimeout(() => {
      painter.current?.paint(view, K, steps, side);
      tick((v) => v + 1);
    }, 220);
    return () => clearTimeout(timer);
  }, [card, key, view, K, steps]);
  const slow = useTask('islands', { x: view.x, y: view.y, span: view.span, K, steps: Math.min(steps, 400), side: 240 }, key, card === 'no');
  const fallback = useMemo(() => (slow.result ? picture(slow.result.side, slow.result.side, (d) => d.set(slow.result!.pixels)) : null), [slow.result]);
  const orbit = useMemo(() => orbitFrom(at[0], at[1], K, view.span < 0.05 ? 60000 : 9000), [at, K, view.span]);
  const fate = fateOf(at[0], at[1], K, 4000);
  const lateK = useDeferredValue(K);
  const share = useMemo(() => wildShare(lateK), [lateK]);
  const move = (x: number, y: number) => setAt([clamp(x, view.x - view.span / 2, view.x + view.span / 2), clamp(y, view.y - view.span / 2, view.y + view.span / 2)]);
  const zoom = (f: number) => {
    const span = clamp(view.span * f, SPAN_LIMIT, 1);
    setView(span >= 1 ? WHOLE : { x: clamp(at[0], span / 2, 1 - span / 2), y: clamp(at[1], span / 2, 1 - span / 2), span });
  };
  const from = (px: number, py: number, w: number, h: number) => {
    const s = Math.min(w, h);
    move(view.x + ((px - (w - s) / 2) / s - 0.5) * view.span, view.y + (0.5 - py / s) * view.span);
  };
  return (
    <DemoFrame>
      <Stage
        label="Every start of the kicked rotor: angle across, momentum up. Tap to follow one start."
        height={(w) => Math.min(w, 640)}
        pointer={{ start: (x, y, w, h) => { from(x, y, w, h); return {}; }, move: (x, y, _s, w, h) => from(x, y, w, h) }}
        onKeyDown={(e) => {
          const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
          if (!d) return;
          e.preventDefault();
          move(at[0] + (d[0] * view.span) / 60, at[1] + (d[1] * view.span) / 60);
        }}
        draw={(ctx, w, h) => {
          const s = Math.min(w, h);
          const o = (w - s) / 2;
          paste(ctx, card === 'yes' ? (painter.current?.canvas ?? null) : fallback, o, 0, s, s, true);
          const X = (x: number) => o + ((x - view.x) / view.span + 0.5) * s;
          const Y = (y: number) => (0.5 - (y - view.y) / view.span) * s;
          ctx.fillStyle = INK.two;
          for (let i = 0; i < orbit.length; i += 2) {
            const [x, y] = [X(orbit[i]), Y(orbit[i + 1])];
            if (x >= o && x <= o + s && y >= 0 && y <= s) ctx.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
          }
          disc(ctx, X(at[0]), Y(at[1]), 6.5, INK.background);
          disc(ctx, X(at[0]), Y(at[1]), 4.6, INK.two);
          ctx.fillStyle = 'rgba(10,10,26,0.72)';
          ctx.fillRect(o, s - 20, 150, 20);
          label(ctx, view.span >= 1 ? 'one whole turn across' : `enlarged ${fmt(1 / view.span, 0)} times`, o + 6, s - 10, INK.text, 'left', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour="#219eb8" dot>islands: neighbours stay together</Key>
          <Key colour="#fa73bf" dot>sea: neighbours fly apart</Key>
          <Key colour={INK.two} dot>your start and where it goes</Key>
        </Legend>
        <LabeledSlider label="Strength of the kicks" value={K} min={0} max={6} step={0.01} displayValue={fmt(K)} onValueChange={setK} />
        <LabeledSlider label="Kicks to judge by" value={steps} min={100} max={2000} step={100} onValueChange={setSteps} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => zoom(1 / 3)} disabled={view.span <= SPAN_LIMIT} primary>Zoom in on the dot</ActionButton>
          <ActionButton onClick={() => zoom(3)} disabled={view.span >= 1}>Zoom out</ActionButton>
          {PLACES.map((p) => (
            <ActionButton key={p.name} onClick={() => { setK(p.K); setView(p.view); move(p.view.x, p.view.y); setAt([p.view.x, p.view.y]); }}>{p.name}</ActionButton>
          ))}
        </div>
        <KeepPoint name="start" x={at[0]} y={at[1]} max={1.5} onRestore={(x, y) => setAt([clamp(x, 0, 1), clamp(y, 0, 1)])} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(100 * share, 0)}%`} label="of 3,600 starts lie in the sea" />
          <DemoStat value={fate.wild ? fmt(fate.rate, 2) : 'about 0'} label="growth of errors at your start, per kick" />
        </div>
        <Callout>
          {K === 0
            ? 'No kicks: every start keeps its speed for ever, and its dots fill a straight line.'
            : fate.wild
              ? `Your start is in the sea. Its 4,000 kicks go wherever they can, but they never land on an island. ${view.span < 0.05 ? 'Even here there are islands with islands round them.' : 'Zoom in on a shore and look for smaller islands.'}`
              : 'Your start is on an island or on a smooth curve. The rule is the same as in the sea, yet its dots trace out a thin line and stay there. An error made here grows slowly, not by a steady factor.'}
          {view.span <= SPAN_LIMIT ? ' This is as far as the picture’s arithmetic can zoom.' : ''}
        </Callout>
        <DemoNote>
          Rule: p → p + K sin q, then q → q + p, on a square that wraps round. Blue shades tell one ring from another. A start counts as calm if its error has grown no faster than on a smooth curve after the kicks shown, so narrow shores need more kicks.
          {card === 'no' ? ' Your browser has no graphics card to offer here, so the picture is coarser and takes a moment.' : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
