'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { listWalks, power, randomGraph, toggleLink, trianglesByListing, trianglesByMatrix } from '@/lib/fast-multiplication/graphs';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, DragArea, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

const N = 9;
const HEIGHT = 280;
type Mode = 'draw' | 'walk';
const spot = (w: number, i: number) => {
  const r = Math.min(w, HEIGHT) / 2 - 22;
  const t = (2 * Math.PI * i) / N - Math.PI / 2;
  return [w / 2 + r * Math.cos(t), HEIGHT / 2 + r * Math.sin(t)] as const;
};

/** A network the reader draws. Powers of its table of links count walks; the diagonal of the cube counts triangles. */
export function WalksAndTriangles() {
  const [adj, setAdj] = useState(() => randomGraph(N, 0.4, makeRandom(4)));
  const [seed, setSeed] = useState(4);
  const [mode, setMode] = useState<Mode>('draw');
  const [held, setHeld] = useState<number | null>(null);
  const [pointer, setPointer] = useState<readonly [number, number] | null>(null);
  const dragged = useRef(false);
  const [k, setK] = useState(3);
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(1);
  const [shown, setShown] = useState(0);
  const walks = useMemo(() => power(adj, k), [adj, k]);
  const listed = useMemo(() => trianglesByListing(adj), [adj]);
  const counted = useMemo(() => trianglesByMatrix(adj), [adj]);
  const some = useMemo(() => listWalks(adj, from, to, k, 200), [adj, from, to, k]);
  const walk = some.length ? some[shown % some.length] : null;
  const links = adj.reduce((s, row) => s + row.reduce((t, x) => t + x, 0), 0) / 2;

  const link = (a: number, b: number) => {
    setAdj((g) => toggleLink(g, a, b));
    setShown(0);
  };
  /** A press or a key on a point: in walk mode it moves the ends, in draw mode it joins or parts two points. */
  const press = (i: number) => {
    if (mode === 'walk') {
      if (i === from) return;
      setTo(from);
      setFrom(i);
      setShown(0);
    } else if (held === null) setHeld(i);
    else {
      if (held !== i) link(held, i);
      setHeld(null);
    }
  };
  const near = (w: number, x: number, y: number) => adj.findIndex((_, i) => Math.hypot(spot(w, i)[0] - x, spot(w, i)[1] - y) < 24);
  const place = (e: React.PointerEvent<SVGElement>) => {
    const box = (e.currentTarget.ownerSVGElement ?? e.currentTarget).getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top] as const;
  };

  return (
    <DemoFrame>
      <Board>
        <Caption>
          {mode === 'draw'
            ? 'Draw your own network: drag from one point to another to link them, or press one and then the other. Do it again to remove the link. Triangles are shaded.'
            : 'Press a point to make it the start; the previous start becomes the end. One walk between them is drawn in yellow.'}
        </Caption>
        <div className="grid gap-3 sm:grid-cols-2">
          <DragArea>
          <PixelSvg height={HEIGHT} label={`Network with ${links} links and ${listed.length} triangles`}>
            {(w) => (
              <g
                onPointerMove={(e) => {
                  if (held === null || mode !== 'draw' || !(e.buttons || e.pointerType === 'touch')) return;
                  setPointer(place(e));
                }}
                onPointerUp={(e) => {
                  const [x, y] = place(e);
                  const end = near(w, x, y);
                  if (mode === 'draw' && pointer && held !== null) {
                    if (end >= 0 && end !== held) {
                      link(held, end);
                      dragged.current = true;
                    }
                    if (end !== held) setHeld(null);
                  }
                  setPointer(null);
                }}
                onPointerCancel={() => { setPointer(null); setHeld(null); }}
              >
                <rect width={w} height={HEIGHT} fill="transparent" />
                {listed.map(([a, b, c], t) => (
                  <polygon key={t} points={[a, b, c].map((i) => spot(w, i).join(',')).join(' ')} fill={INK.product} opacity={0.15} pointerEvents="none" />
                ))}
                {adj.flatMap((row, a) =>
                  row.map((on, b) => {
                    if (!on || a >= b) return null;
                    const [p, q] = [spot(w, a), spot(w, b)];
                    return <line key={`${a}-${b}`} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={INK.axis} strokeWidth={1.5} />;
                  }),
                )}
                {mode === 'walk' && walk && (
                  <polyline points={walk.map((i) => spot(w, i).join(',')).join(' ')} fill="none" stroke={INK.picked} strokeWidth={3} strokeLinejoin="round" pointerEvents="none" />
                )}
                {mode === 'draw' && held !== null && pointer && <line x1={spot(w, held)[0]} y1={spot(w, held)[1]} x2={pointer[0]} y2={pointer[1]} stroke={INK.picked} strokeDasharray="4 3" />}
                {adj.map((_, i) => {
                  const [x, y] = spot(w, i);
                  const end = mode === 'walk' && (i === from || i === to);
                  const fill = mode === 'draw' ? (i === held ? INK.picked : INK.background) : i === from ? INK.a : i === to ? INK.b : INK.background;
                  return (
                    <g
                      key={i}
                      role="button"
                      tabIndex={0}
                      aria-pressed={mode === 'draw' ? i === held : undefined}
                      aria-label={`Point ${i + 1}, linked to ${adj[i].flatMap((on, j) => (on ? [j + 1] : [])).join(', ') || 'nothing'}`}
                      onPointerDown={(e) => {
                        // Touch would otherwise keep every later event on this point.
                        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                        dragged.current = false;
                        if (mode === 'draw' && held === null) {
                          setHeld(i);
                          dragged.current = true;
                        }
                      }}
                      onClick={() => {
                        // The press that picked the first point up has already done its work.
                        if (dragged.current) dragged.current = false;
                        else press(i);
                      }}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter' && e.key !== ' ') return;
                        e.preventDefault();
                        press(i);
                      }}
                      // Only a drag that starts on a point draws; anywhere else a finger still scrolls the page.
                      data-grab={mode === 'draw' ? '' : undefined}
                      style={{ cursor: 'pointer' }}
                    >
                      <circle cx={x} cy={y} r={22} fill="transparent" />
                      <circle cx={x} cy={y} r={14} fill={fill} stroke={INK.text} strokeWidth={1} />
                      <text x={x} y={y + 4} fontSize={12} textAnchor="middle" fill={end || (mode === 'draw' && i === held) ? '#0a0a1a' : INK.text}>{i + 1}</text>
                    </g>
                  );
                })}
              </g>
            )}
          </PixelSvg>
          </DragArea>
          <div className="space-y-1">
            <p className="text-xs" style={{ color: INK.dim }}>
              {k === 1 ? 'A: a 1 wherever two points are linked.' : <>A<sup>{k}</sup>: the entry in row i, column j counts walks of {k} steps from i to j.</>}
            </p>
            <div className="inline-grid gap-px font-mono text-[11px]" style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 32px))` }}>
              {walks.flatMap((row, i) =>
                row.map((v, j) => (
                  <span
                    key={`${i}-${j}`}
                    className="flex h-[24px] w-[32px] items-center justify-center rounded-sm"
                    style={{ background: i === from && j === to ? INK.picked : i === j && k === 3 ? 'rgba(167, 139, 250, 0.3)' : INK.panel, color: i === from && j === to ? '#0a0a1a' : INK.text }}
                  >
                    {v < 10000 ? v : `${Math.round(v / 1000)}k`}
                  </span>
                )),
              )}
            </div>
          </div>
        </div>
        <Key items={[...(mode === 'walk' ? ([[INK.a, 'start'], [INK.b, 'end']] as const) : []), [INK.picked, `walks from ${from + 1} to ${to + 1}`], [INK.product, <span key="t">triangles; on the diagonal of A<sup>3</sup>, each counted six times</span>]]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="What pressing a point does" value={mode} onValueChange={(m) => { setMode(m); setHeld(null); setPointer(null); }} options={[{ value: 'draw', label: 'Draw links' }, { value: 'walk', label: 'Follow walks' }]} />
        <LabeledSlider label="Steps in a walk" value={k} min={1} max={6} onValueChange={(v) => { setK(v); setShown(0); }} />
        <div className="flex flex-wrap gap-2">
          {mode === 'walk' && <ActionButton onClick={() => setShown((s) => s + 1)} disabled={some.length < 2}>Next walk</ActionButton>}
          <ActionButton onClick={() => { setAdj(randomGraph(N, 0.4, makeRandom(seed + 1))); setSeed(seed + 1); setHeld(null); setShown(0); }}>Random network</ActionButton>
          <ActionButton onClick={() => { setAdj(adj.map((row) => row.map(() => 0))); setHeld(null); setShown(0); }} disabled={!links}>Remove every link</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={walks[from][to]} label={`${walks[from][to] === 1 ? 'walk' : 'walks'} of ${k} ${k === 1 ? 'step' : 'steps'}, ${from + 1} to ${to + 1}`} tone="violet" />
          <DemoStat value={counted} label={<>triangles from A<sup>3</sup></>} />
          <DemoStat value={listed.length} label="triangles by listing" />
        </div>
        <DemoCallout>
          {links === 0 ? (
            'No links, so there is nowhere to walk. Join two points to begin.'
          ) : mode === 'draw' && held !== null ? (
            `Point ${held + 1} is picked up. Press another point to link the two, or to remove their link.`
          ) : (
            <>
              {walk ? `${walks[from][to]} ${walks[from][to] === 1 ? 'walk' : 'walks'} of ${k} ${k === 1 ? 'step' : 'steps'} from ${from + 1} to ${to + 1}${mode === 'walk' ? `; the one drawn is ${walk.map((i) => i + 1).join('–')}` : ''}.` : `No walk of ${k} ${k === 1 ? 'step' : 'steps'} goes from ${from + 1} to ${to + 1}.`}{' '}
              The diagonal of A<sup>3</sup> adds up to {6 * counted}, and a sixth of that is {counted}{counted === listed.length ? `, the number of triangles you can count in the picture.` : ', which should match the triangles listed but does not.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Counting triangles by listing checks every triple of points, about n<sup>3</sup>/6 of them. Through A<sup>3</sup> it costs two matrix products, so in principle about n<sup>ω</sup> steps. The same idea gives the fastest known ways to decide whether a
          dense graph has a triangle at all, and to find shortest paths between all pairs of points when every link counts as one step.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
