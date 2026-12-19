'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/qft/numerics';
import { fixLink, gridFluxes, loopCount, makeGaugeGrid, type GaugeGrid } from '@/lib/yang-mills/gauge-graph';
import { Stage } from '../shared/Chart';
import { C, diverging } from '../shared/palette';

const COLS = 5;
const ROWS = 4;

/** Set as many links to zero as gauge transformations allow; what is left is the physics. */
export function FixTheGauge() {
  const [seed, setSeed] = useState(4);
  const start = useMemo(() => makeGaugeGrid(COLS, ROWS, makeRng(seed)), [seed]);
  const [grid, setGrid] = useState<GaugeGrid>(start);
  const [refused, setRefused] = useState<number | null>(null);
  const fluxes = gridFluxes(grid);
  const removed = grid.fixed.filter(Boolean).length;
  const left = loopCount(grid.links.length, COLS * ROWS);
  const most = COLS * ROWS - 1;

  const press = (k: number) => {
    if (grid.fixed[k]) return;
    const r = fixLink(grid, k);
    setRefused(r.done ? null : k);
    setGrid(r.grid);
  };
  const fixAll = () => {
    let g = grid;
    for (let k = 0; k < g.links.length; k++) g = fixLink(g, k).grid;
    setGrid(g);
    setRefused(null);
  };

  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(360, (w * ROWS) / COLS)} label="A grid of links with random phases. Select a link to turn it to zero.">
        {(w, h) => {
          const s = Math.min((w - 50) / (COLS - 1), (h - 50) / (ROWS - 1));
          const x0 = (w - s * (COLS - 1)) / 2;
          const y0 = (h - s * (ROWS - 1)) / 2;
          const at = (i: number) => [x0 + s * (i % COLS), y0 + s * Math.floor(i / COLS)] as const;
          return (
            <>
              {fluxes.map((f, i) => {
                const c = i % (COLS - 1);
                const r = Math.floor(i / (COLS - 1));
                return (
                  <g key={`f${i}`}>
                    <rect x={x0 + s * c} y={y0 + s * r} width={s} height={s} fill={diverging(f / Math.PI)} opacity={0.75} />
                    <text x={x0 + s * (c + 0.5)} y={y0 + s * (r + 0.5) + 4} textAnchor="middle" fontSize={12} fill={C.text}>{f.toFixed(2)}</text>
                  </g>
                );
              })}
              {grid.links.map((l, k) => {
                const [x1, y1] = at(l.a);
                const [x2, y2] = at(l.b);
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2;
                return (
                  <g
                    key={k}
                    role="button"
                    tabIndex={0}
                    aria-label={`Link ${k + 1}, ${grid.fixed[k] ? 'set to zero' : `angle ${l.angle.toFixed(2)}`}`}
                    onClick={() => press(k)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter' && e.key !== ' ') return;
                      e.preventDefault();
                      press(k);
                    }}
                    style={{ cursor: grid.fixed[k] ? 'default' : 'pointer' }}
                  >
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={26} />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={grid.fixed[k] ? C.exact : refused === k ? C.alert : C.gauge} strokeWidth={grid.fixed[k] ? 5 : 3} />
                    {!grid.fixed[k] && (
                      <>
                        <circle cx={mx} cy={my} r={9} fill={C.background} stroke={refused === k ? C.alert : C.gauge} />
                        <line x1={mx} y1={my} x2={mx + 8 * Math.cos(l.angle)} y2={my - 8 * Math.sin(l.angle)} stroke={C.text} strokeWidth={2} />
                      </>
                    )}
                  </g>
                );
              })}
              {Array.from({ length: COLS * ROWS }, (_, i) => <circle key={i} cx={at(i)[0]} cy={at(i)[1]} r={4} fill={C.matter} pointerEvents="none" />)}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={fixAll}>Remove all that can go</ActionButton>
          <ActionButton onClick={() => { setGrid(start); setRefused(null); }}>Start over</ActionButton>
          <ActionButton onClick={() => { setSeed((s) => s + 1); setGrid(makeGaugeGrid(COLS, ROWS, makeRng(seed + 1))); setRefused(null); }}>New field</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={grid.links.length} label="links" />
          <DemoStat value={`${removed} of ${most}`} label="set to zero by a choice of phases" tone="emerald" />
          <DemoStat value={left} label="numbers that cannot be removed" tone="amber" />
        </div>
        <DemoCallout tone={refused !== null ? 'rose' : undefined}>
          {refused !== null ? (
            <><strong>That one cannot go.</strong> Its two ends are already joined by green links, so it closes a loop. Its angle is the flux through that loop, which no choice of phases can alter.</>
          ) : removed === most ? (
            <><strong>Everything removable is gone.</strong> {grid.links.length} links minus {most} free choices leaves {left} numbers, one for each square. The squares’ own numbers never changed.</>
          ) : removed > 0 ? (
            <><strong>{removed} links are now zero.</strong> Other links moved to make room, and the number in every square stayed the same. Keep going until a link refuses.</>
          ) : (
            <><strong>Press any link to turn it to zero.</strong> The number in each square is the total angle round it, the discrete version of a magnetic field.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
