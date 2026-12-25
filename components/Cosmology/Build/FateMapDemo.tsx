'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { FATE_RANGE, fateGrid, supernovaGrid } from '@/lib/cosmology/build';
import { classify } from '@/lib/cosmology/universe';
import { history, type Universe } from '@/lib/relativity/cosmology';
import { Callout, chart, clamp, fmt, Grip, INK, Key, label, LabeledSlider, layout, Legend, Pair, Panel, SMALL, Stage, type Axes } from '../shared/kit';

const [NX, NY] = [125, 125];
const AXES: Axes = { x: FATE_RANGE.matter, y: FATE_RANGE.dark, xTicks: [0, 0.5, 1, 1.5, 2, 2.5], yTicks: [-1, 0, 1, 2], xName: 'matter', yName: 'dark energy (a constant one)', left: 28 };
const COLOURS = { bounce: '#334155', crunch: '#7f1d3a', forever: '#0e5265' } as const;
/** Every universe of matter and a constant dark energy, sorted by how it begins and ends. */
export function FateMapDemo() {
  const [m, setM] = useState(1.3);
  const [d, setD] = useState(0.4);
  const [sky, setSky] = useState(false);
  const grid = useMemo(() => fateGrid(NX, NY), []);
  const allowed = useMemo(() => (sky ? supernovaGrid(NX, NY) : null), [sky]);
  const c = classify(m, d);
  const u: Universe = useMemo(() => ({ matter: m, dark: d, radiation: 0, w0: -1, wa: 0, h0: 67.4 }), [m, d]);
  const h = useMemo(() => history(u, 5), [u]);
  const G = 977.792 / 67.4;
  const total = m + d;
  const move = (x: number, y: number, w: number, hh: number) => {
    const p = layout(w, hh, AXES);
    setM(Number(p.atX(x).toFixed(3)));
    setD(Number(p.atY(y).toFixed(3)));
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The map: every point is a universe">
          <Stage<true>
            label="Map of universes by matter and dark energy, coloured by fate"
            height={(w) => clamp(w * 0.95, 320, 440)}
            pointer={{ start: (x, y, w, hh) => (move(x, y, w, hh), true), move: (x, y, _s, w, hh) => move(x, y, w, hh) }}
            overlay={(w, hh) => {
              const p = layout(w, hh, AXES);
              return <Grip x={p.X(m)} y={p.Y(d)} colour={INK.here} name="Your universe" value={`matter ${fmt(m, 2)}, dark energy ${fmt(d, 2)}`} onMove={(x, y) => move(x, y, w, hh)} onNudge={(dx, dy) => { setM((v) => clamp(v + dx * 0.02, 0, 2.5)); setD((v) => clamp(v + dy * 0.02, -1, 2.5)); }} />;
            }}
            draw={(ctx, w, hh) => {
              const p = layout(w, hh, AXES);
              const [cw, ch] = [(p.right - p.left) / NX, (p.bottom - p.top) / NY];
              for (let j = 0; j < NY; j++)
                for (let i = 0; i < NX; i++) {
                  const k = j * NX + i;
                  ctx.fillStyle = COLOURS[grid.fate[k]];
                  ctx.fillRect(p.left + i * cw, p.bottom - (j + 1) * ch, cw + 0.6, ch + 0.6);
                  // Universes that nearly stood still shine.
                  if (grid.fate[k] !== 'bounce' && grid.coasting[k] < 0.5) {
                    ctx.fillStyle = `rgba(253, 224, 71, ${0.75 * (1 - grid.coasting[k] / 0.5) ** 2})`;
                    ctx.fillRect(p.left + i * cw, p.bottom - (j + 1) * ch, cw + 0.6, ch + 0.6);
                  }
                  if (allowed && allowed[k] < 11.83) {
                    ctx.fillStyle = allowed[k] < 2.3 ? 'rgba(251, 113, 133, 0.9)' : allowed[k] < 6.18 ? 'rgba(251, 113, 133, 0.6)' : 'rgba(251, 113, 133, 0.32)';
                    ctx.fillRect(p.left + i * cw, p.bottom - (j + 1) * ch, cw + 0.6, ch + 0.6);
                  }
                }
              const q = chart(ctx, w, hh, AXES);
              q.curve([[0, 1], [2.5, -1.5]], INK.here, 1.6, [6, 4]);
              label(ctx, 'no bang', q.X(0.35), q.Y(2.2), INK.text, 'center');
              label(ctx, 'grows for ever', q.X(0.9), q.Y(0.85), INK.text, 'center');
              label(ctx, 'ends in a crunch', q.X(1.7), q.Y(-0.55), INK.text, 'center');
              label(ctx, 'flat space', q.X(0.38), q.Y(0.5), INK.here, 'center', SMALL);
            }}
          />
        </Panel>
        <Panel title="The life of your universe" tone={INK.model}>
          <Stage
            label="Size against time for the chosen universe"
            height={(w) => clamp(w * 0.95, 320, 440)}
            draw={(ctx, w, hh) => {
              const q = chart(ctx, w, hh, { x: [-24, 40], y: [0, 3], xTicks: [-20, 0, 20, 40], xText: (v) => (v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}` : 'now'), yTicks: [0, 1, 2, 3], xName: 'billions of years', yName: 'distances, today = 1', left: 28 });
              q.upright(0, INK.axis);
              q.curve(h.points.map((s) => [s.t * G, Math.min(9, s.a)]), INK.model, 3);
              q.dot(0, 1, INK.here, 5);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour="#facc15" dot>almost stood still on the way</Key>
          {sky && <Key colour={INK.data} dot>allowed by 2,087 supernovae</Key>}
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Matter" value={m} min={0} max={2.5} step={0.01} displayValue={fmt(m, 2)} onValueChange={setM} />
          <LabeledSlider label="Dark energy" value={d} min={-1} max={2.5} step={0.01} displayValue={fmt(d, 2)} onValueChange={setD} />
        </div>
        <ToggleButton pressed={sky} onPressedChange={setSky}>Show what the supernovae allow</ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={h.beginning === 'bang' ? `${fmt(h.age * G, 1)} bn years` : 'no bang'} label="age" />
          <DemoStat value={Math.abs(total - 1) < 0.01 ? 'flat' : total > 1 ? 'closed: finite' : 'open'} label="space, if it is as simple as it can be" />
          <DemoStat value={c.fate === 'crunch' ? 'crunch' : 'for ever'} label="end" />
        </div>
        <Callout>
          {!c.bang ? <>Up here dark energy is so strong that the universe never was small. The oldest light says that ours was a thousand times smaller once, so this whole region is out.</> : c.coasting < 0.3 ? <>On the bright line pull and push once almost balanced, and the universe loitered. Einstein’s static universe of 1917 is such a balance made perfect. Arthur Eddington showed in 1930 that it could not last: the slightest nudge tips it over.</> : c.fate === 'crunch' ? <>{d < 0 ? 'Negative dark energy pulls. However little matter there is, it wins in the end, and everything falls back.' : 'With so much matter, gravity stops the expansion and everything falls back.'}</> : d <= 0.005 ? <>No push at all. Gravity slows the expansion and never quite stops it.</> : total > 1.01 ? <>Space is closed like the surface of a ball, and yet it grows for ever. The old rule “closed means crunch” holds only without dark energy.</> : <>This universe grows for ever, and in the end faster and faster.</>}{' '}
          {sky ? 'Real supernovae pick out a slanted band. They alone do not say whether space is flat; the microwave background does.' : ''}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
