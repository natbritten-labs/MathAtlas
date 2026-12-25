'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { roundness, throughAll, type Light, type Optic } from '@/lib/electromagnetism/polarise';
import type { V3 } from '@/lib/electromagnetism/vec';
import { DEG, DemoCallout, Grips, INK, Key, Legend, PlayButtons, fmt, useLatest, useRedraw, useRunning } from '../shared/kit';
import { Stage3, makeThread, type Scene3 } from '../shared/Stage3';

/** A stack of polarisers and wave plates, with the light drawn as it goes through them. */

const MOST = 6;
const END = 5.6;
const DISC = 1.15;
const WAVE = 1.5;
const RAYS = 9;
type Kind = Optic['kind'];
const NAMES: Record<Kind, string> = { polariser: 'polariser', quarter: 'quarter-wave plate', half: 'half-wave plate' };
const COLOURS: Record<Kind, string> = { polariser: '#94a3b8', quarter: '#38bdf8', half: '#a3e635' };
interface Piece {
  kind: Kind;
  /** Degrees from upright. */
  tilt: number;
}
const PRESETS: { name: string; pieces: Piece[] }[] = [
  { name: 'Crossed pair', pieces: [{ kind: 'polariser', tilt: 0 }, { kind: 'polariser', tilt: 90 }] },
  { name: 'A third between', pieces: [{ kind: 'polariser', tilt: 0 }, { kind: 'polariser', tilt: 45 }, { kind: 'polariser', tilt: 90 }] },
  { name: 'Six small steps', pieces: Array.from({ length: 6 }, (_, i) => ({ kind: 'polariser' as Kind, tilt: 18 * i })) },
  { name: 'Round light', pieces: [{ kind: 'polariser', tilt: 0 }, { kind: 'quarter', tilt: 45 }] },
  { name: 'Turned by a plate', pieces: [{ kind: 'polariser', tilt: 0 }, { kind: 'half', tilt: 45 }, { kind: 'polariser', tilt: 90 }] },
];
const spot = (i: number, n: number) => (n === 1 ? 0 : -3.4 + (6.8 * i) / (n - 1));
/** Angles in the library run from the horizontal axis; tilts here from the upright. */
const optic = (p: Piece): Optic => ({ kind: p.kind, angle: (90 - p.tilt) * DEG });

export function PolarizationDemo() {
  const [pieces, setPieces] = useState<Piece[]>(PRESETS[1].pieces);
  const [chosen, setChosen] = useState(1);
  const [running, setRunning] = useRunning();
  const [, redraw] = useRedraw();
  const stage = useRef<Scene3 | null>(null);
  const beams = useMemo(() => throughAll(pieces.map(optic)), [pieces]);
  const live = useLatest({ pieces, beams, chosen });
  const pick = Math.min(chosen, pieces.length - 1);

  const make = useCallback(
    (s: Scene3) => {
      const discs = Array.from({ length: MOST }, () => {
        const g = new THREE.Group();
        const plate = new THREE.Mesh(new THREE.CircleGeometry(DISC, 48), new THREE.MeshStandardMaterial({ color: '#94a3b8', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
        const rim = new THREE.Mesh(new THREE.TorusGeometry(DISC, 0.035, 10, 64), new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4 }));
        const bars = new THREE.Group();
        for (let k = -4; k <= 4; k++) {
          const x = (k / 5) * DISC;
          const l = 2 * Math.sqrt(DISC * DISC - x * x) * 0.96;
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.018, l, 0.012), new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.65 }));
          bar.position.x = x;
          bars.add(bar);
        }
        g.add(plate, rim, bars);
        s.scene.add(g);
        return { g, plate, rim, bars };
      });
      const tracks = Array.from({ length: MOST + 1 }, () => makeThread(140, INK.E, 1, 3));
      const ribs = Array.from({ length: MOST + 1 }, () => makeThread(300, INK.E, 0.32, 1.2));
      const dazed = Array.from({ length: RAYS }, (_, i) => makeThread(60, INK.E, 0.25 + 0.05 * (i % 3), 1.3));
      const axis = makeThread(2, '#64748b', 0.8, 1.2);
      axis.set([[-END, 0, 0], [END, 0, 0]]);
      s.scene.add(axis.line, ...tracks.map((t) => t.line), ...ribs.map((t) => t.line), ...dazed.map((t) => t.line));
      let t = 0.8;
      // Across the beam: y to the side, z up. The library's first axis is the side.
      const at = (l: Light, x: number, amp: number): V3 => {
        const p = (2 * Math.PI * x) / WAVE - t;
        const [c, d] = [Math.cos(p), Math.sin(p)];
        return [x, amp * (l[0][0] * c - l[0][1] * d), amp * (l[1][0] * c - l[1][1] * d)];
      };
      return (dt: number) => {
        t += 3 * dt;
        const { pieces: ps, beams: bs, chosen: on } = live.current;
        discs.forEach((d, i) => {
          d.g.visible = i < ps.length;
          if (!d.g.visible) return;
          const p = ps[i];
          d.g.position.x = spot(i, ps.length);
          // Face along the beam, then tilt about it.
          d.g.rotation.set(0, 0, 0);
          d.g.rotateY(Math.PI / 2);
          d.g.rotateZ(Math.PI / 2);
          d.bars.rotation.z = -p.tilt * DEG;
          (d.plate.material as THREE.MeshStandardMaterial).color.set(COLOURS[p.kind]);
          (d.rim.material as THREE.MeshStandardMaterial).color.set(i === on ? '#ffffff' : COLOURS[p.kind]);
          d.bars.children.forEach((b, k) => (b.visible = p.kind === 'polariser' || k === 4));
        });
        for (let i = 0; i <= MOST; i++) {
          const from = i === 0 ? -END : spot(i - 1, ps.length);
          const to = i >= ps.length ? END : spot(i, ps.length);
          const b = i <= ps.length ? bs[i] : null;
          const l = b?.light;
          if (!l || !b || b.share < 1e-4) {
            tracks[i].set([]);
            ribs[i].set([]);
            continue;
          }
          const size = Math.hypot(l[0][0], l[0][1], l[1][0], l[1][1]);
          const amp = (0.95 * Math.sqrt(2 * b.share)) / Math.max(1e-9, size);
          const n = Math.max(12, Math.min(139, Math.round((to - from) * 26)));
          tracks[i].set(Array.from({ length: n + 1 }, (_, k) => at(l, from + ((to - from) * k) / n, amp)));
          const r = Math.min(74, Math.max(4, Math.round((to - from) * 11)));
          ribs[i].set(Array.from({ length: r + 1 }, (_, k) => from + ((to - from) * k) / r).flatMap((x) => [[x, 0, 0], at(l, x, amp), [x, 0, 0]] as V3[]));
        }
        // Light with no direction of its own: short stretches of wave pointing every way.
        const stop = bs.findIndex((b) => b.light);
        const until = stop > 0 ? spot(stop - 1, ps.length) : stop === 0 ? -END : END;
        dazed.forEach((d, k) => {
          const a = (Math.PI * k) / RAYS + 0.3;
          const from = -END;
          d.set(Array.from({ length: 60 }, (_, q) => {
            const x = from + ((until - from) * q) / 59;
            const v = 0.95 * Math.cos((2 * Math.PI * x) / WAVE - t + 2.4 * k);
            return [x, v * Math.cos(a), v * Math.sin(a)];
          }));
        });
      };
    },
    [live],
  );
  const change = (next: Piece[]) => setPieces(next);
  const p = pieces[pick];
  const out = beams[beams.length - 1];
  const round = out.light ? Math.abs(roundness(out.light)) : 0;
  const P = (q: V3): [number, number] => stage.current?.project(q) ?? [-100, -100];
  const grips = pieces.map((q, i) => {
    const c = P([spot(i, pieces.length), DISC * 1.22 * Math.sin(q.tilt * DEG), DISC * 1.22 * Math.cos(q.tilt * DEG)]);
    return { x: c[0], y: c[1], name: `Turn number ${i + 1}, a ${NAMES[q.kind]}`, value: `${q.tilt} degrees`, colour: i === pick ? '#ffffff' : COLOURS[q.kind], size: 38 };
  });
  const crossed = pieces.length > 1 && pieces[0].kind === 'polariser' && pieces[pieces.length - 1].kind === 'polariser' && Math.abs(Math.cos((pieces[0].tilt - pieces[pieces.length - 1].tilt) * DEG)) < 0.02;
  const between = pieces.length - 2;
  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={JSON.stringify(pieces) + pick} view={{ turn: -0.5, tilt: 0.24 }} distance={10} label="Light passing through a row of polarisers. Drag the background to turn it." className="h-[320px] sm:h-[430px]" stage={stage} onView={redraw}>
        <Grips
          grips={grips}
          step={7}
          onSelect={setChosen}
          onMove={(i, x, y) => {
            const at = stage.current?.pick(x, y, [spot(i, pieces.length), 0, 0], [1, 0, 0]);
            if (!at) return;
            // An axis has no front end, so 180 degrees is all there is.
            const a = Math.round(Math.atan2(at[1], at[2]) / DEG);
            change(pieces.map((q, k) => (k === i ? { ...q, tilt: ((a % 180) + 180) % 180 } : q)));
          }}
        />
      </Stage3>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((q) => (
            <ActionButton key={q.name} onClick={() => { change(q.pieces); setChosen(Math.min(1, q.pieces.length - 1)); }}>{q.name}</ActionButton>
          ))}
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">Brightness left after each piece, starting from ordinary light</div>
          <div className="flex h-16 items-end gap-1">
            {beams.map((b, i) => (
              <div key={i} className="flex h-full flex-1 flex-col justify-end">
                <span className="text-center font-mono text-[10px] tabular-nums text-foreground">{fmt(100 * b.share, b.share < 0.1 && b.share > 5e-4 ? 1 : 0)}%</span>
                <span className="block rounded-sm" style={{ height: `${Math.max(2, 72 * b.share)}%`, background: INK.E, opacity: 0.85 }} />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup aria-label="Kind of the chosen piece" options={(Object.keys(NAMES) as Kind[]).map((k) => ({ value: k, label: NAMES[k][0].toUpperCase() + NAMES[k].slice(1) }))} value={p.kind} onValueChange={(kind) => change(pieces.map((q, i) => (i === pick ? { ...q, kind } : q)))} />
          <ActionButton disabled={pieces.length >= MOST} onClick={() => { change([...pieces.slice(0, pick + 1), { kind: 'polariser', tilt: Math.round((p.tilt + (pieces[pick + 1]?.tilt ?? p.tilt + 90)) / 2) % 180 }, ...pieces.slice(pick + 1)]); setChosen(pick + 1); }}>Add one after it</ActionButton>
          <ActionButton disabled={pieces.length < 2} onClick={() => { change(pieces.filter((_, i) => i !== pick)); setChosen(Math.max(0, pick - 1)); }}>Take it out</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <LabeledSlider label={`Tilt of piece ${pick + 1} from the upright`} aria-label="Tilt of the chosen piece" value={p.tilt} displayValue={`${p.tilt}°`} min={0} max={179} step={1} onValueChange={(tilt) => change(pieces.map((q, i) => (i === pick ? { ...q, tilt } : q)))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(100 * out.share, 1)}%`} label="of the light comes out" />
          <DemoStat value={!out.light ? 'none' : out.share < 1e-4 ? 'dark' : round > 0.99 ? 'round' : round < 0.01 ? 'along a line' : 'an ellipse'} label="path of the electric field at the far end" />
        </div>
        <DemoCallout>
          {out.share < 5e-4 ? (
            <>Nothing gets through. The first polariser leaves an electric field along its own axis, and none of that lies along the last. Now add another polariser between them.</>
          ) : crossed && between > 0 && pieces.every((q) => q.kind === 'polariser') ? (
            <>The first and last are still crossed and let nothing through by themselves. {between === 1 ? 'The one in the middle lets' : `The ${['', '', 'two', 'three', 'four', 'five', 'six'][between] || between} between them let`} {fmt(100 * out.share, 1)}% through. A polariser does more than block light. What it lets by, it turns.</>
          ) : round > 0.99 ? (
            <>The quarter-wave plate holds one half of the field back by a quarter of a wave, and the electric field goes round and round without changing size. Glasses for films in 3D sort the two eyes’ pictures by which way it turns.</>
          ) : pieces.some((q) => q.kind === 'half') ? (
            <>A half-wave plate swings the direction of the field to the other side of its axis and takes nothing away. The liquid crystal in a flat screen does a job like this, dot by dot, between two crossed polarisers.</>
          ) : (
            <>Each polariser keeps the part of the field along its axis. At an angle θ to the field that is cos θ of it, and cos² θ of the brightness.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>electric field of the light</Key>
          <Key colour="#e2e8f0">direction that a polariser lets through</Key>
          <Key colour={COLOURS.quarter}>quarter-wave plate</Key>
          <Key colour={COLOURS.half}>half-wave plate, both with one marked axis</Key>
        </Legend>
        <DemoNote>Drag the ring on any disc to turn it. The pieces are perfect: real polarisers also lose a tenth or more of the light they should pass. The magnetic field, always at right angles to the electric one, is not drawn. The height of a wave stands for its field, so half the height is a quarter of the brightness.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
