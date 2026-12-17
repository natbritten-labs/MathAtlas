'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { branches, layoutTree, oddPredecessorResidue, residueCountsByLevel, treeLevels } from '@/lib/collatz/tree';
import { Axes, PixelSvg, linear } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * The tree coloured by residue mod 3. Multiples of 3 never branch, and above each of them sits only
 * the chain m, 2m, 4m, …, so pruning them loses no branch point. A third of all branch points sprout
 * a multiple of 3, a dead end, as their odd predecessor.
 */

const MAX_DEPTH = 20;
const COUNT_DEPTH = 40;
const RESIDUE_COLOURS = [INK.fails, INK.orbit, INK.open] as const;
const RESIDUE_NAMES = ['rose', 'blue', 'violet'] as const;

export function ResidueBranches() {
  const [depth, setDepth] = useState(14);
  const [prune, setPrune] = useState(false);
  const tree = useMemo(() => layoutTree(depth, 3000), [depth]);
  const levels = useMemo(() => treeLevels(COUNT_DEPTH).levels, []);
  const byLevel = useMemo(() => residueCountsByLevel(levels), [levels]);

  // Branch statistics over all levels counted.
  const stats = useMemo(() => {
    let multiples = 0;
    let branchAtMultiple = 0;
    let branchPoints = 0;
    const odd = [0, 0, 0];
    for (const level of levels)
      for (const m of level) {
        if (m % 3 === 0) {
          multiples++;
          if (branches(m)) branchAtMultiple++;
        }
        const r = oddPredecessorResidue(m);
        if (r !== null) {
          branchPoints++;
          odd[r]++;
        }
      }
    const total = levels.reduce((a, l) => a + l.length, 0);
    return { total, multiples, branchAtMultiple, branchPoints, odd };
  }, [levels]);

  // Which drawn nodes survive pruning: a node is dropped if it or an ancestor is a multiple of 3.
  const keep = useMemo(() => {
    const k = tree.nodes.map(() => true);
    if (!prune) return k;
    tree.nodes.forEach((nd, i) => {
      k[i] = nd.value % 3 !== 0 && (nd.parent < 0 || k[nd.parent]);
    });
    return k;
  }, [tree, prune]);
  const drawn = tree.nodes.filter((_, i) => keep[i]);
  const drawnBranches = drawn.filter((nd) => branches(nd.value)).length;
  const allBranches = tree.nodes.filter((nd) => branches(nd.value)).length;
  const D = tree.depth;

  const callout = prune
    ? `With the multiples of 3 and everything above them removed, ${drawn.length} of ${tree.nodes.length} numbers remain, and all ${drawnBranches} of the ${allBranches} branch points are still there. Every pruned branch was a bare chain m, 2m, 4m, … that never splits again.`
    : `Rose numbers are multiples of 3. None of the ${stats.multiples.toLocaleString('en-US')} multiples of 3 on levels 0 to ${COUNT_DEPTH} is a branch point (${stats.branchAtMultiple} found), and each sits at the top of a chain that only doubles. Of the ${stats.branchPoints.toLocaleString('en-US')} branch points there, ${(
        (100 * stats.odd[0]) /
        stats.branchPoints
      ).toFixed(1)}% sprout a multiple of 3 as their odd predecessor: exactly those with m ≡ 10 (mod 18).`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <PixelSvg height={() => 30 + D * Math.max(16, Math.min(26, 380 / Math.max(1, D)))} label={`The tree to depth ${D}, coloured by residue mod 3.`}>
          {(w, h) => {
            const left = 12;
            const right = w - 12;
            const top = 12;
            const rowH = (h - 26) / Math.max(1, D);
            const px = (x: number) => left + x * (right - left);
            const py = (d: number) => top + d * rowH;
            return (
              <>
                {tree.nodes.map((nd, i) =>
                  nd.parent < 0 || !keep[i] ? null : (
                    <line key={`e${i}`} x1={px(tree.nodes[nd.parent].x)} y1={py(nd.depth - 1)} x2={px(nd.x)} y2={py(nd.depth)} stroke={RESIDUE_COLOURS[nd.value % 3]} strokeOpacity={0.7} strokeWidth={1.2} />
                  ),
                )}
                {tree.nodes.map((nd, i) =>
                  keep[i] ? <circle key={`n${i}`} cx={px(nd.x)} cy={py(nd.depth)} r={branches(nd.value) ? 3 : 1.8} fill={RESIDUE_COLOURS[nd.value % 3]} /> : null,
                )}
              </>
            );
          }}
        </PixelSvg>
        <PixelSvg height={(w) => Math.min(170, Math.max(130, w * 0.26))} label={`Share of each residue mod 3 on levels 1 to ${COUNT_DEPTH}.`}>
          {(w, h) => {
            const b = { left: 40, right: w - 8, top: 8, bottom: h - 30 };
            const x = linear(1, COUNT_DEPTH + 1, b.left, b.right);
            const y = linear(0, 1, b.bottom, b.top);
            const bw = (b.right - b.left) / COUNT_DEPTH;
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[1, 10, 20, 30, 40]} yTicks={[0, 0.5, 1]} formatY={(v) => `${v * 100}%`} xLabel="level" />
                {byLevel.slice(1).map((c, i) => {
                  const total = c[0] + c[1] + c[2];
                  let acc = 0;
                  return (
                    <g key={i}>
                      {[0, 1, 2].map((r) => {
                        const y0 = y(acc / total);
                        acc += c[r];
                        const y1 = y(acc / total);
                        return <rect key={r} x={x(i + 1)} y={y1} width={Math.max(1, bw - 1)} height={Math.max(0, y0 - y1)} fill={RESIDUE_COLOURS[r]} fillOpacity={0.8} />;
                      })}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="Levels drawn" value={depth} min={2} max={MAX_DEPTH} onValueChange={(v) => setDepth(Math.round(v))} />
        <ToggleButton pressed={prune} onPressedChange={setPrune}>
          {prune ? 'Show the multiples of 3' : 'Prune the multiples of 3'}
        </ToggleButton>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={`${drawn.length}`} label="Numbers drawn" />
          <DemoStat value={`${drawnBranches} / ${allBranches}`} label="Branch points kept" tone="emerald" />
          <DemoStat value={`${((100 * stats.multiples) / stats.total).toFixed(1)}%`} label={`Multiples of 3 on levels 0–${COUNT_DEPTH}`} tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Colours by n mod 3: {RESIDUE_NAMES[0]} for 0, {RESIDUE_NAMES[1]} for 1, {RESIDUE_NAMES[2]} for 2. Large dots are branch points. The bars show each level’s mix of
          residues, counted over every number on it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
