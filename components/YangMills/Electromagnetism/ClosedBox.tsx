'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/qft/numerics';
import { CUBE_EDGES, CUBE_FACES, cubeReport } from '@/lib/yang-mills/u1';
import { Stage } from '../shared/Chart';
import { C } from '../shared/palette';

const PI = Math.PI;
const START = [0.6, 0.3, -0.4, 0.9, -0.2, 0.5, 0.1, -0.7, 0.4, 0.2, -0.5, 0.8];

/** A cube with a phase on each edge: the fluxes through its faces always cancel, up to whole turns. */
export function ClosedBox() {
  const [edges, setEdges] = useState(START);
  const [picked, setPicked] = useState(0);
  const [seed, setSeed] = useState(1);
  const report = cubeReport(edges);
  const spread = Math.max(...edges.map(Math.abs));

  return (
    <DemoFrame>
      <div className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Stage height={270} label="A cube whose twelve edges each carry an angle. Select an edge to change it.">
          {(w, h) => {
            const s = Math.min(w, h) * 0.5;
            const at = (v: number) => {
              const [x, y, z] = [v & 1, (v >> 1) & 1, (v >> 2) & 1];
              return [w / 2 + s * (x - 0.5 + 0.42 * (y - 0.5)), h / 2 - s * (z - 0.5 + 0.34 * (y - 0.5))] as const;
            };
            return (
              <>
                {CUBE_EDGES.map(([a, b], k) => {
                  const [x1, y1] = at(a);
                  const [x2, y2] = at(b);
                  const back = (a & 2) !== 0 && (b & 2) !== 0;
                  const on = k === picked;
                  const pick = () => setPicked(k);
                  return (
                    <g key={k} role="button" tabIndex={0} aria-label={`Edge ${k + 1}, angle ${edges[k].toFixed(2)}`} onClick={pick} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }} style={{ cursor: 'pointer' }}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={22} />
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? C.data : C.gauge} strokeWidth={on ? 5 : 2.5} opacity={on ? 1 : back ? 0.45 : 0.85} />
                      <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 5} fontSize={11} textAnchor="middle" fill={on ? C.data : C.text} stroke={C.background} strokeWidth={3} paintOrder="stroke">{edges[k].toFixed(1)}</text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </Stage>
        <Stage height={270} label="The flux out of each of the six faces">
          {(w, h) => {
            const mid = w / 2 + 20;
            const s = (w / 2 - 40) / PI;
            return (
              <>
                <text x={12} y={20} fontSize={12} fill={C.text}>flux out through each face</text>
                <line x1={mid} x2={mid} y1={30} y2={h - 12} stroke={C.dim} />
                {CUBE_FACES.map((f, i) => {
                  const v = report.physical[i];
                  const y = 38 + i * 36;
                  return (
                    <g key={f.name}>
                      <rect x={Math.min(mid, mid + s * v)} y={y} width={Math.abs(s * v)} height={20} fill={v < 0 ? C.matter : C.gauge} />
                      <text x={10} y={y + 14} fontSize={12} fill={C.text}>{f.name}</text>
                      <text x={v < 0 ? mid + 6 : mid - 6} y={y + 14} fontSize={11} textAnchor={v < 0 ? 'start' : 'end'} fill={C.text}>{(Math.abs(v) < 0.005 ? 0 : v).toFixed(2)}</text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </Stage>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Edge to change" value={picked + 1} min={1} max={12} onValueChange={(v) => setPicked(v - 1)} />
          <LabeledSlider label="Its angle" tone="amber" value={edges[picked]} displayValue={edges[picked].toFixed(2)} min={-3.1} max={3.1} step={0.05} onValueChange={(v) => setEdges((e) => e.map((x, i) => (i === picked ? v : x)))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { const rng = makeRng(seed); setSeed(seed + 1); setEdges(edges.map(() => 0.7 * (2 * rng.uniform() - 1))); }}>Small random angles</ActionButton>
          <ActionButton
            primary
            onClick={() => {
              // Draw until a monopole turns up; it happens about once in ten tries.
              let s = seed;
              let next = edges;
              for (let k = 0; k < 400; k++) {
                const rng = makeRng(1000 + s++);
                next = edges.map(() => 3.1 * (2 * rng.uniform() - 1));
                if (cubeReport(next).monopole !== 0) break;
              }
              setSeed(s);
              setEdges(next);
            }}
          >
            Wild angles with a monopole
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={Math.abs(report.physical.reduce((a, b) => a + b, 0)) < 1e-9 ? '0.00' : report.physical.reduce((a, b) => a + b, 0).toFixed(2)} label="total flux out of the box" tone="emerald" />
          <DemoStat value={report.monopole} label="the same, in units of 2π" alarming={report.monopole !== 0} />
        </div>
        <DemoCallout tone={report.monopole ? 'rose' : undefined}>
          {report.monopole !== 0 ? (
            <><strong>A magnetic monopole, of charge {report.monopole}.</strong> Flux is an angle, so it is only known up to whole turns. With angles this wild the turns need not cancel, and the box holds exactly {Math.abs(report.monopole)} {Math.abs(report.monopole) === 1 ? 'unit' : 'units'}, never a fraction.</>
          ) : spread < 1 ? (
            <><strong>The total is zero, whichever edge you change.</strong> Each edge borders two faces and is walked once in each direction, so it cancels. This is the law that magnetic field lines never end.</>
          ) : (
            <><strong>Still zero.</strong> Keep pushing edges towards ±3 and sooner or later one face will wrap round past a half turn.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
