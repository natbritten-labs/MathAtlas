'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { totalStoppingTime } from '@/lib/collatz/core';
import { parseInteger } from '@/lib/collatz/input';
import { branches, layoutTree, treeLevels } from '@/lib/collatz/tree';
import { FONT, PixelSvg, useLoop } from '../shared/chart';
import { NumberField } from '../shared/NumberField';
import { INK } from '../shared/palette';

/**
 * The Collatz map run backwards from 1. Every m has the predecessor 2m; when m ≡ 4 (mod 6) it also
 * has the odd predecessor (m − 1)/3, and the tree branches. Level k holds exactly the numbers that
 * take k steps to reach 1.
 */

const MAX_DEPTH = 26;
const MAX_NODES = 2500;
const COUNT_DEPTH = 40;

export function TreeGrower() {
  const [depth, setDepth] = useState(10);
  const [growing, setGrowing] = useState(false);
  const [text, setText] = useState('7');
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);

  const tree = useMemo(() => layoutTree(depth, MAX_NODES), [depth]);
  const counts = useMemo(() => treeLevels(COUNT_DEPTH).levels.map((l) => l.length), []);
  const pick = useMemo(() => parseInteger(text, { min: 1, maxDigits: 15 }), [text]);
  const pickSteps = pick.ok ? totalStoppingTime(pick.value, 5000) : null;

  useLoop(box, growing, (dt) => {
    clock.current += dt;
    if (clock.current < 0.7) return;
    clock.current = 0;
    if (depth >= MAX_DEPTH) setGrowing(false);
    else setDepth(depth + 1);
  });

  const D = tree.depth;
  // Path from the picked number to 1, if it is in the drawn tree.
  const onPath = useMemo(() => {
    const set = new Set<number>();
    if (!pick.ok) return set;
    const target = Number(pick.value);
    const idx = tree.nodes.findIndex((nd) => nd.value === target);
    for (let i = idx; i >= 0; i = tree.nodes[i].parent) set.add(i);
    return set;
  }, [tree, pick]);

  const level = tree.nodes.filter((nd) => nd.depth === D);
  const branchPoints = level.filter((nd) => branches(nd.value)).length;
  const ratio = counts[D] && counts[D - 1] ? counts[D] / counts[D - 1] : null;

  let callout: string;
  if (!pick.ok) callout = 'Type a whole number to find it in the tree.';
  else if (onPath.size > 0)
    callout = `${pick.value} sits on level ${pickSteps}: it takes ${pickSteps} steps to reach 1, and the yellow path is its flight read upwards. Level ${D} holds the ${level.length} numbers that take exactly ${D} steps; ${branchPoints} of them are ≡ 4 (mod 6) and will branch.`;
  else if (pickSteps !== null && pickSteps > D)
    callout = `${pick.value} takes ${pickSteps} steps to reach 1, so it first appears on level ${pickSteps}. ${
      pickSteps <= MAX_DEPTH ? 'Grow the tree that deep to see it.' : `That is deeper than this drawing goes (${MAX_DEPTH} levels), though every level is finite.`
    }`;
  else callout = `The tree is drawn ${D} levels deep. Each level is finite, and every number that reaches 1 appears on exactly one level: the one equal to its number of steps.`;
  if (ratio !== null) callout += ` From level ${D - 1} to ${D} the count grows by ${ratio.toFixed(3)}; by level ${COUNT_DEPTH} the ratio is ${(counts[COUNT_DEPTH] / counts[COUNT_DEPTH - 1]).toFixed(3)}.`;

  return (
    <DemoFrame>
      <div ref={box} className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={() => 30 + D * Math.max(16, Math.min(30, 420 / Math.max(1, D)))} label={`The tree of numbers reaching 1, ${D} levels deep, ${tree.nodes.length} numbers.`}>
          {(w, h) => {
            const left = 14;
            const right = w - 14;
            const top = 16;
            const rowH = (h - 30) / Math.max(1, D);
            const px = (x: number) => left + x * (right - left);
            const py = (d: number) => top + d * rowH;
            const perLevel = new Map<number, number>();
            for (const nd of tree.nodes) perLevel.set(nd.depth, (perLevel.get(nd.depth) ?? 0) + 1);
            return (
              <>
                {tree.nodes.map((nd, i) =>
                  nd.parent < 0 ? null : (
                    <line
                      key={`e${i}`}
                      x1={px(tree.nodes[nd.parent].x)}
                      y1={py(nd.depth - 1)}
                      x2={px(nd.x)}
                      y2={py(nd.depth)}
                      stroke={onPath.has(i) ? INK.highlight : nd.odd ? INK.odd : INK.even}
                      strokeWidth={onPath.has(i) ? 2.4 : 1.2}
                      strokeOpacity={onPath.has(i) ? 1 : 0.8}
                    />
                  ),
                )}
                {tree.nodes.map((nd, i) => {
                  const crowded = (perLevel.get(nd.depth) ?? 1) * (String(nd.value).length * 6.6 + 6) > right - left;
                  const showLabel = !crowded || onPath.has(i);
                  return (
                    <g key={`n${i}`}>
                      <circle
                        cx={px(nd.x)}
                        cy={py(nd.depth)}
                        r={branches(nd.value) ? 3.2 : 2}
                        fill={onPath.has(i) ? INK.highlight : branches(nd.value) ? INK.background : INK.orbit}
                        stroke={branches(nd.value) ? INK.odd : 'none'}
                        strokeWidth={1.4}
                      />
                      {showLabel && (
                        <text x={px(nd.x)} y={py(nd.depth) - 5} fontSize={FONT.tick} fill={onPath.has(i) ? INK.highlight : INK.text} textAnchor="middle" stroke={INK.background} strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">
                          {nd.value}
                        </text>
                      )}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="Levels (steps from 1)" value={depth} min={1} max={MAX_DEPTH} onValueChange={(v) => setDepth(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setDepth((d) => Math.min(MAX_DEPTH, d + 1))} disabled={depth >= MAX_DEPTH}>
            Grow one level
          </ActionButton>
          <ToggleButton pressed={growing} onPressedChange={setGrowing}>
            {growing ? 'Stop growing' : 'Keep growing'}
          </ToggleButton>
          <ActionButton onClick={() => setDepth(1)}>Back to 1</ActionButton>
        </div>
        <NumberField label="Find a number" value={text} onChange={setText} error={pick.ok ? null : pick.error} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={counts[D] ?? level.length} label={`Numbers taking exactly ${D} steps`} />
          <DemoStat value={branchPoints} label="Branch points on that level" tone="orange" />
          <DemoStat value={tree.nodes.length} label="Numbers drawn" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Read downwards, each line undoes a step: cyan lines double (m → 2m), orange lines undo 3n + 1 (m → (m − 1)/3). Ringed dots are branch points, m ≡ 4 (mod 6). The
          level counts match OEIS A005186.{tree.truncated ? ` The drawing stops at ${MAX_NODES} numbers.` : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
