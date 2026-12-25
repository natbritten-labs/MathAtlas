'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { colour, type Edge } from '@/lib/algebraic-geometry/colouring';
import { clamp, count, DemoCallout, INK, label } from '../shared/kit';
import { Plane } from '../shared/Plane';

const MAPS = {
  nevada: { name: 'Nevada and its neighbours', places: ['Nevada', 'Oregon', 'Idaho', 'Utah', 'Arizona', 'California'], tags: ['NV', 'OR', 'ID', 'UT', 'AZ', 'CA'], at: [[0, 0], [-1.05, 1.5], [0.85, 1.6], [1.8, 0.1], [0.95, -1.55], [-1.6, -0.4]], edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1]] },
  luxembourg: { name: 'Luxembourg and its neighbours', places: ['Luxembourg', 'Belgium', 'Germany', 'France', 'Netherlands'], tags: ['LU', 'BE', 'DE', 'FR', 'NL'], at: [[0, -0.1], [-1.35, 0.65], [1.6, 0.5], [-0.5, -1.65], [0, 1.75]], edges: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1], [4, 1], [4, 2]] },
  ring: { name: 'A ring of six', places: ['One', 'Two', 'Three', 'Four', 'Five', 'Six'], tags: ['1', '2', '3', '4', '5', '6'], at: [[1.8, 0], [0.9, 1.56], [-0.9, 1.56], [-1.8, 0], [-0.9, -1.56], [0.9, -1.56]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
} as const;
type Id = keyof typeof MAPS;
const PAINT = [{ hex: '#a78bfa', name: 'violet' }, { hex: '#fbbf24', name: 'gold' }, { hex: '#38bdf8', name: 'blue' }, { hex: '#fb7185', name: 'rose' }];

export function MapColouring() {
  const [id, setId] = useState<Id>('nevada');
  const [gone, setGone] = useState<string[]>([]);
  const M = MAPS[id];
  const [spots, setSpots] = useState<[number, number][]>(() => MAPS.nevada.at.map(([x, y]) => [x, y]));
  const edges: Edge[] = useMemo(() => M.edges.filter((e) => !gone.includes(e.join())), [M, gone]);
  const r = useMemo(() => colour(M.places.length, edges), [M, edges]);
  const used = new Set(r.paint).size;
  const toggle = (k: string) => setGone((g) => (g.includes(k) ? g.filter((v) => v !== k) : [...g, k]));
  return (
    <DemoFrame>
      <Plane
        window={{ cx: 0, cy: 0, span: 2.55 }}
        label={`${M.name} as a network, coloured with ${used} colours`}
        grid={false}
        deps={[edges, r, spots]}
        draw={(ctx, f) => {
          ctx.lineCap = 'round';
          for (const [i, j] of M.edges) {
            const off = gone.includes(`${i},${j}`);
            ctx.strokeStyle = off ? 'rgba(148, 163, 184, 0.2)' : 'rgba(226, 232, 240, 0.65)';
            ctx.lineWidth = off ? 1 : 3;
            ctx.setLineDash(off ? [3, 6] : []);
            ctx.beginPath();
            ctx.moveTo(f.x(spots[i][0]), f.y(spots[i][1]));
            ctx.lineTo(f.x(spots[j][0]), f.y(spots[j][1]));
            ctx.stroke();
          }
          ctx.setLineDash([]);
          spots.forEach(([x, y], i) => {
            ctx.fillStyle = PAINT[r.paint[i]].hex;
            ctx.beginPath();
            ctx.arc(f.x(x), f.y(y), 24, 0, 7);
            ctx.fill();
            label(ctx, id === 'ring' ? M.places[i] : `${M.places[i]} (${M.tags[i]})`, f.x(x), f.y(y) + 39, INK.text, 'center');
          });
        }}
        onTap={(x, y) => {
          // the border nearest to the finger
          const away = M.edges.map(([i, j]) => {
            const [a, b] = [spots[i], spots[j]];
            const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
            const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
            return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y);
          });
          const k = away.indexOf(Math.min(...away));
          if (away[k] < 0.25) toggle(M.edges[k].join());
        }}
        handles={spots.map(([x, y], i) => ({ id: String(i), x, y, label: `${M.places[i]}, ${PAINT[r.paint[i]].name}`, colour: '#0a0a1a' }))}
        onMove={(k, x, y) => setSpots((s) => s.map((v, i) => (i === Number(k) ? [x, y] : v)))}
      />
      <DemoControls>
        <OptionGroup aria-label="Map" options={(Object.keys(MAPS) as Id[]).map((k) => ({ value: k, label: MAPS[k].name }))} value={id} onValueChange={(k) => { setId(k); setGone([]); setSpots(MAPS[k].at.map(([x, y]) => [x, y])); }} />
        <fieldset>
          <legend className="mb-1.5 text-xs text-muted-foreground">Borders. Press one, here or in the picture, to open it. Then its two sides may share a colour.</legend>
          <div className="flex flex-wrap gap-1.5">
            {M.edges.map((e) => {
              const k = e.join();
              const off = gone.includes(k);
              return (
                <button key={k} type="button" aria-pressed={!off} aria-label={`Border of ${M.places[e[0]]} and ${M.places[e[1]]}`} onClick={() => toggle(k)} className={`rounded-full border px-2.5 py-1 font-mono text-xs ${off ? 'text-muted-foreground line-through opacity-70' : 'border-primary/60 bg-primary/15'}`}>
                  {M.tags[e[0]]}–{M.tags[e[1]]}
                </button>
              );
            })}
          </div>
        </fieldset>
        <ActionButton onClick={() => setGone([])}>Close all borders</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={r.ways === null ? '—' : count(r.ways)} label="ways to use three colours, from the algebra" />
          <DemoStat value={M.places.length + edges.length} label="equations" />
          <DemoStat value={r.pairs} label="pairs looked at" />
        </div>
        <DemoCallout>
          {r.possible === null ? (
            <p>The system is too large to settle here. Close some borders again.</p>
          ) : r.possible ? (
            <p><strong>Three colours are enough{r.ways ? `, in ${count(r.ways)} ways` : ''}.</strong> Each solution of the equations is one colouring, so the size of the quotient ring counts them all. One is shown.</p>
          ) : (
            <p><strong>Three colours cannot do it.</strong> The basis is 1: the equations contradict each other. A fourth colour is used in the picture. Open any one border{id === 'luxembourg' ? ' between two of Luxembourg, Belgium, Germany and France' : ''} and see what the algebra says then.</p>
          )}
          <p className="mt-2 font-mono text-xs text-muted-foreground"><MathText>{'For each place: x^{3} = 1.   For each border: x^{2} + xy + y^{2} = 0'}</MathText></p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
