'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { cutHead, headCount, heads, hydraFrom, hydraOrdinal, ordinalText, type HydraNode } from '@/lib/set-theory/well-orders';
import { formatBig } from '@/lib/set-theory/counting';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Demo 3, second tab: the Kirby–Paris hydra. Tap a head to cut it. At step n, if the head grew from
 * the root it is simply gone; otherwise the neck it grew on (with the head removed) regrows n more
 * times on the node below. Identical copies are drawn once with a count. The hydra's ordinal (each
 * node is the sum of ω^(child) over its children) falls at every cut, so Hercules always wins.
 */

const VIEW_W = 600;
const LEVEL = 62;

const PRESETS: { id: string; name: string; spec: unknown[] }[] = [
  { id: 'path', name: 'One long neck', spec: [[[[]]]] },
  { id: 'fork', name: 'A fork and a stub', spec: [[[], []], []] },
  { id: 'long', name: 'Long neck and a stub', spec: [[[[]]], []] },
  { id: 'bushy', name: 'Bushy', spec: [[[[]], []], [[]]] },
];

interface Placed {
  x: number;
  y: number;
  px: number;
  py: number;
  path: number[];
  head: boolean;
  count: number;
}

function depthOf(n: HydraNode): number {
  return n.groups.length === 0 ? 0 : 1 + Math.max(...n.groups.map((g) => depthOf(g.node)));
}

function leaves(n: HydraNode): number {
  return n.groups.length === 0 ? 1 : n.groups.reduce((s, g) => s + leaves(g.node), 0);
}

/** Place each drawn node: root at the bottom, children spread over the width their leaves need. */
function place(root: HydraNode, height: number): Placed[] {
  const out: Placed[] = [];
  const total = leaves(root);
  const unit = (VIEW_W - 40) / Math.max(1, total);
  const go = (n: HydraNode, left: number, depth: number, path: number[], px: number, py: number) => {
    let at = left;
    n.groups.forEach((g, i) => {
      const w = leaves(g.node) * unit;
      const x = at + w / 2;
      const y = height - 30 - (depth + 1) * LEVEL;
      const p = [...path, i];
      out.push({ x, y, px, py, path: p, head: g.node.groups.length === 0, count: g.count });
      go(g.node, at, depth + 1, p, x, y);
      at += w;
    });
  };
  go(root, 20, 0, [], VIEW_W / 2, height - 30);
  return out;
}

export function HydraPanel() {
  const [presetId, setPresetId] = useState('path');
  const preset = PRESETS.find((p) => p.id === presetId)!;
  const [hydra, setHydra] = useState<HydraNode>(() => hydraFrom(preset.spec));
  const [step, setStep] = useState(1);
  const [lastCut, setLastCut] = useState<{ step: number; regrew: boolean; before: string } | null>(null);
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(false);
  const carry = useRef(0);

  const ordinal = useMemo(() => hydraOrdinal(hydra), [hydra]);
  const height = 60 + Math.max(1, depthOf(hydra)) * LEVEL;
  const placed = useMemo(() => place(hydra, height), [hydra, height]);
  const won = hydra.groups.length === 0;

  const cut = (path: number[]) => {
    const next = cutHead(hydra, path, step);
    if (!next) return;
    setLastCut({ step, regrew: path.length > 1, before: ordinalText(ordinal, 3) });
    setHydra(next);
    setStep((s) => s + 1);
    if (next.groups.length === 0) setRunning(false);
  };

  const herculesCut = () => {
    const hs = heads(hydra);
    if (hs.length === 0) {
      setRunning(false);
      return;
    }
    cut(hs[hs.length - 1]);
  };

  useAnimationLoop((dt) => {
    carry.current += Math.min(dt, 0.1) * (fast ? 30 : 2);
    if (carry.current < 1) return;
    carry.current = 0;
    herculesCut();
  }, running);

  const reset = (id = presetId) => {
    setHydra(hydraFrom(PRESETS.find((p) => p.id === id)!.spec));
    setStep(1);
    setLastCut(null);
    setRunning(false);
  };

  return (
    <>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a hydra"
          options={PRESETS.map((p) => ({ value: p.id, label: p.name }))}
          value={presetId}
          onValueChange={(id) => {
            setPresetId(id);
            reset(id);
          }}
        />
      </div>
      <div style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${VIEW_W} ${height}`} className="block w-full" style={{ maxHeight: 420 }} role="group" aria-label={`A hydra with ${headCount(hydra)} heads and ordinal ${ordinalText(ordinal)}. Each head is a button that cuts it.`}>
          {placed.map((p) => (
            <line key={`l${p.path.join('.')}`} x1={p.px} y1={p.py} x2={p.x} y2={p.y} stroke={INK.ordinal} strokeWidth={3} strokeLinecap="round" opacity={0.75} />
          ))}
          <circle cx={VIEW_W / 2} cy={height - 30} r={10} fill={INK.ordinal} />
          <text x={VIEW_W / 2} y={height - 8} textAnchor="middle" fontSize={12} fill={INK.dim}>
            root
          </text>
          {placed.map((p) => (
            <g key={`n${p.path.join('.')}`}>
              {p.head ? (
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={`Cut this head${p.path.length > 1 ? `: its neck regrows ${step} more times` : ', which grows from the root'}`}
                  onClick={() => !running && cut(p.path)}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !running) {
                      e.preventDefault();
                      cut(p.path);
                    }
                  }}
                  className="cursor-pointer outline-none [&:focus-visible>circle:last-child]:stroke-white"
                >
                  <circle cx={p.x} cy={p.y} r={18} fill="transparent" />
                  <circle cx={p.x} cy={p.y} r={10} fill={INK.b} stroke={INK.background} strokeWidth={2} />
                </g>
              ) : (
                <circle cx={p.x} cy={p.y} r={6} fill={INK.ordinal} />
              )}
              {p.count > 1 && (
                <text
                  x={p.x > VIEW_W - 90 ? p.x - 14 : p.x + 14}
                  y={p.y - 10}
                  textAnchor={p.x > VIEW_W - 90 ? 'end' : 'start'}
                  fontSize={13}
                  fill={INK.c}
                  fontWeight={600}
                >
                  ×{formatBig(BigInt(p.count))}
                </text>
              )}
            </g>
          ))}
          {won && (
            <text x={VIEW_W / 2} y={height / 2} textAnchor="middle" fontSize={16} fill={INK.good}>
              No heads left: Hercules has won
            </text>
          )}
        </svg>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (won) reset();
            setRunning((r) => !r);
          }}
          onStep={herculesCut}
          onReset={() => reset()}
        >
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Faster
          </ToggleButton>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={won ? '—' : String(step)} label="next cut is step" />
          <DemoStat value={formatBig(won ? BigInt(0) : headCount(hydra))} label="heads" />
          <DemoStat value={<MathText>{ordinalText(ordinal, 3)}</MathText>} label="the hydra’s ordinal" />
          <DemoStat value={String(step - 1)} label="cuts so far" />
        </div>
        <DemoCallout tone={won ? 'emerald' : undefined}>
          {won
            ? `Hercules has won after ${step - 1} cuts. The ordinal fell at every cut, so this was bound to happen, whatever order the heads were cut in.`
            : lastCut
              ? `Step ${lastCut.step}: ${
                  lastCut.regrew ? `the neck regrew ${lastCut.step} more times on the node below` : 'the head grew from the root, so nothing regrew'
                }. The ordinal went from ${lastCut.before} down to ${ordinalText(ordinal, 3)}, even if the hydra looks bigger.`
              : 'Tap any head to cut it, or press Play to let Hercules cut the rightmost head each time. At step n a cut neck regrows n more times.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.b}>heads (tap to cut)</Key>
          <Key colour={INK.ordinal}>necks and the root</Key>
          <Key colour={INK.c}>×k: k identical copies, drawn once</Key>
        </Legend>
        <DemoNote>
          Cutting one head of a group of copies cuts just one of them. The ordinal of a node adds up ω raised to the ordinal of each child, largest first, so a
          lone head counts 1 and a neck carrying one head counts ω.
        </DemoNote>
      </DemoControls>
    </>
  );
}
