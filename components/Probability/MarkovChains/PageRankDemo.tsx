'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { pageRank, surf } from '@/lib/probability/markov';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * PageRank as a Markov chain. A surfer follows a random link with probability d and otherwise
 * jumps to a random page. The long-run share of time on each page is its rank: the stationary
 * distribution, computed by power iteration and checked against a simulated surfer. Tap a page,
 * then another, to add or remove a link.
 */

const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
const PRESETS: Record<string, number[][]> = {
  web: [[1, 2], [2], [0], [2, 4], [3, 5], [2]],
  hub: [[5], [5], [5], [5], [5], [0, 1, 2, 3, 4]],
  'dead end': [[1], [2], [], [0, 2], [3], [4]],
};
const STEPS = 200_000;

export function PageRankDemo() {
  const [links, setLinks] = useState<number[][]>(PRESETS.web);
  const [preset, setPreset] = useState('web');
  const [d, setD] = useState(0.85);
  const [from, setFrom] = useState<number | null>(null);
  const [seed, setSeed] = useState(1);
  const n = links.length;

  const rank = useMemo(() => pageRank(links, d), [links, d]);
  const visits = useMemo(() => surf(mulberry32(seed * 1998 + Math.round(d * 100)), links, d, STEPS), [links, d, seed]);
  const share = visits.map((v) => v / STEPS);
  const order = rank.pi.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]);
  const top = order[0][1];
  const inbound = (j: number) => links.filter((out) => out.includes(j)).length;

  const tap = (i: number) => {
    if (from === null) return setFrom(i);
    if (from !== i) {
      const next = links.map((o) => o.slice());
      next[from] = next[from].includes(i) ? next[from].filter((t) => t !== i) : [...next[from], i].sort();
      setLinks(next);
      setPreset('custom');
    }
    setFrom(null);
  };

  let callout = `Page ${NAMES[top]} ranks highest at ${pct(rank.pi[top], 1)}, with ${inbound(top)} incoming link${inbound(top) === 1 ? '' : 's'}. A simulated surfer making ${int(STEPS)} moves spent ${pct(share[top], 1)} of the time there. Power iteration converged in ${rank.steps} steps.`;
  const dead = links.findIndex((o) => o.length === 0);
  if (dead >= 0) callout += ` Page ${NAMES[dead]} has no outgoing links, so a surfer there jumps to a random page.`;
  if (d > 0.97) callout += ' With almost no random jumps the surfer can get trapped in a corner of the web, and the ranks take longer to settle.';
  if (d < 0.3) callout += ' With mostly random jumps, links barely matter and every page gets about the same rank.';
  if (from !== null) callout = `Page ${NAMES[from]} selected. Tap another page to add or remove a link from ${NAMES[from]} to it, or tap ${NAMES[from]} again to cancel.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={220} label="Six web pages with their links; circle size shows PageRank. Tap a page, then another, to toggle a link.">
          {(w, h) => {
            const cx = w / 2;
            const cy = h / 2;
            const R = Math.min(w, h) * 0.36;
            const at = (i: number) => [cx + R * Math.sin((2 * Math.PI * i) / n), cy - R * Math.cos((2 * Math.PI * i) / n)] as const;
            const rad = (i: number) => 10 + 60 * Math.sqrt(rank.pi[i] / Math.PI);
            return (
              <>
                <defs>
                  <marker id="pr-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0,0 L10,5 L0,10 z" fill={INK.dim} />
                  </marker>
                </defs>
                {links.flatMap((out, i) =>
                  out.map((j) => {
                    const [x1, y1] = at(i);
                    const [x2, y2] = at(j);
                    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
                    const ux = (x2 - x1) / len;
                    const uy = (y2 - y1) / len;
                    // Offset sideways so links in both directions do not overlap.
                    const ox = -uy * 4;
                    const oy = ux * 4;
                    return (
                      <line
                        key={`${i}-${j}`}
                        x1={x1 + ux * rad(i) + ox}
                        y1={y1 + uy * rad(i) + oy}
                        x2={x2 - ux * (rad(j) + 2) + ox}
                        y2={y2 - uy * (rad(j) + 2) + oy}
                        stroke={INK.dim}
                        strokeWidth={1.5}
                        markerEnd="url(#pr-arrow)"
                      />
                    );
                  }),
                )}
                {NAMES.map((name, i) => {
                  const [x, y] = at(i);
                  return (
                    <g key={name} onClick={() => tap(i)} style={{ cursor: 'pointer' }}>
                      <circle cx={x} cy={y} r={rad(i)} fill={i === top ? INK.sim : INK.panel} fillOpacity={i === top ? 0.85 : 1} stroke={from === i ? INK.pick : INK.sim} strokeWidth={from === i ? 3 : 1.5} />
                      <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={600} fill={i === top ? INK.background : INK.text}>
                        {name}
                      </text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <BarChart
          labels={NAMES}
          observed={share}
          exact={rank.pi}
          xLabel="page"
          yLabel="share of time"
          height={170}
          label="PageRank of each page against the share of time a simulated surfer spent there."
        />
        <Legend
          items={[
            { colour: INK.exact, label: 'PageRank, exact', outline: true },
            { colour: INK.sim, label: 'simulated surfer' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Pages">
          {NAMES.map((name, i) => (
            <ActionButton key={name} onClick={() => tap(i)} primary={from === i} title={`Page ${name}: links to ${links[i].map((j) => NAMES[j]).join(', ') || 'nothing'}`}>
              {name} → {links[i].map((j) => NAMES[j]).join('') || '∅'}
            </ActionButton>
          ))}
        </div>
        <OptionGroup
          aria-label="Web"
          options={[
            { value: 'web', label: 'Small web' },
            { value: 'hub', label: 'Hub' },
            { value: 'dead end', label: 'Dead end' },
            { value: 'custom', label: 'Your own', disabled: preset !== 'custom' },
          ]}
          value={preset}
          onValueChange={(v) => {
            if (v === 'custom') return;
            setPreset(v);
            setLinks(PRESETS[v]);
            setFrom(null);
          }}
        />
        <LabeledSlider label="Follow a link with probability d" value={d} min={0.05} max={0.99} step={0.01} displayValue={d.toFixed(2)} onValueChange={setD} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New surfer</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={NAMES[top]} label="top page" />
          <DemoStat value={pct(rank.pi[top], 1)} label="its PageRank" tone="cyan" />
          <DemoStat value={fix(Math.abs(share[top] - rank.pi[top]) * 100, 2)} label="simulation off by (points)" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The buttons list each page&rsquo;s outgoing links; press one, then another, to toggle a link (keyboard friendly). d = 0.85 is the value suggested in the
          original PageRank paper.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
