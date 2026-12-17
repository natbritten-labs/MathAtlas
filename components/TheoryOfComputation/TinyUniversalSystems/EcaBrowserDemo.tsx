'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { equivalentRules, randomRow, ruleTable, runECA, singleCell } from '@/lib/computation/cellular';
import { INK } from '../shared/palette';
import { WordField } from '../shared/CodeField';

/**
 * All 256 elementary cellular automata. Pick a rule by number, by its table of eight cases, or
 * through its mirror image and complement; start from one live cell or a seeded random row; the
 * space-time diagram (time running down) is computed for each choice.
 */

const WIDTH = 201;
const GENERATIONS = 150;
const NEIGHBOURHOODS = ['111', '110', '101', '100', '011', '010', '001', '000'];

const FAMOUS: Record<number, string> = {
  30: 'Rule 30 looks random from a single cell; Wolfram used its centre column as a random number generator.',
  90: 'Rule 90 adds neighbours mod 2: from one cell it draws Pascal’s triangle mod 2, the Sierpiński triangle.',
  110: 'Rule 110 is universal (Cook 2004): its gliders, moving through a periodic background, can simulate any Turing machine.',
  184: 'Rule 184 is a traffic model: each 1 moves right if the cell ahead is empty.',
  54: 'Rule 54 also has gliders and is suspected to be universal, but no proof is known.',
  0: 'Rule 0 kills everything at once.',
  204: 'Rule 204 is the identity: every cell keeps its value.',
};

export function EcaBrowserDemo() {
  const [rule, setRule] = useState(110);
  const [text, setText] = useState('110');
  const [start, setStart] = useState<'single' | 'random'>('single');
  const [seed, setSeed] = useState(1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rows = useMemo(() => runECA(start === 'single' ? singleCell(WIDTH, rule === 110 ? WIDTH - 20 : undefined) : randomRow(WIDTH, seed), rule, GENERATIONS), [rule, start, seed]);
  const table = ruleTable(rule);
  const eq = equivalentRules(rule);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx) return;
    c.width = WIDTH;
    c.height = rows.length;
    const img = ctx.createImageData(WIDTH, rows.length);
    rows.forEach((row, t) =>
      row.forEach((v, i) => {
        const k = (t * WIDTH + i) * 4;
        // Live cells in the module's teal, dead cells the panel colour.
        img.data[k] = v ? 45 : 17;
        img.data[k + 1] = v ? 212 : 17;
        img.data[k + 2] = v ? 191 : 42;
        img.data[k + 3] = 255;
      }),
    );
    ctx.putImageData(img, 0, 0);
  }, [rows]);

  const choose = (r: number) => {
    const v = Math.max(0, Math.min(255, Math.round(r)));
    setRule(v);
    setText(String(v));
  };
  const parsedError = /^\s*\d{1,3}\s*$/.test(text) && Number(text) <= 255 ? null : 'a whole number from 0 to 255';
  const live = rows[rows.length - 1].reduce((a, b) => a + b, 0);
  const same = [eq.mirror, eq.complement, eq.both].filter((r) => r !== rule);
  const callout = `${FAMOUS[rule] ?? `Rule ${rule}: the eight cases above, read as a binary number from left to right, spell ${rule.toString(2).padStart(8, '0')}, which is ${rule}.`} ${
    same.length ? `Its mirror image is rule ${eq.mirror}, its complement (swap 0 and 1) rule ${eq.complement}, and both together rule ${eq.both}; they behave alike up to symmetry.` : 'It is its own mirror image and its own complement.'
  } ${live} of ${WIDTH} cells are alive in the last row.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={`Rule ${rule} table: tap a case to flip its result`}>
          {NEIGHBOURHOODS.map((nb, i) => {
            const out = table[i];
            return (
              <button
                key={nb}
                type="button"
                onClick={() => choose(rule ^ (1 << (7 - i)))}
                className="flex flex-col items-center gap-0.5 rounded p-1 hover:bg-white/5"
                aria-label={`Neighbourhood ${nb} gives ${out}; tap to flip`}
              >
                <span className="flex gap-px">
                  {nb.split('').map((b, j) => (
                    <span key={j} className="inline-block h-3.5 w-3.5 border" style={{ background: b === '1' ? INK.machine : INK.panel, borderColor: INK.grid }} />
                  ))}
                </span>
                <span className="inline-block h-3.5 w-3.5 border" style={{ background: out ? INK.machine : INK.panel, borderColor: INK.current }} />
                <span className="text-[11px]" style={{ color: INK.dim }}>
                  {out}
                </span>
              </button>
            );
          })}
        </div>
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Rule ${rule}, ${GENERATIONS} generations of ${WIDTH} cells, time running down.`}
          style={{ width: '100%', aspectRatio: `${WIDTH} / ${GENERATIONS + 1}`, imageRendering: 'pixelated', display: 'block', background: INK.panel }}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Rule" value={rule} min={0} max={255} onValueChange={choose} />
        <div className="flex flex-wrap items-end gap-2">
          <WordField label="Rule number" value={text} onChange={(t) => {
            setText(t);
            if (/^\s*\d{1,3}\s*$/.test(t) && Number(t) <= 255) setRule(Number(t));
          }} error={parsedError} className="w-32" />
          <ActionButton onClick={() => choose(rule - 1)} disabled={rule === 0} aria-label="Previous rule">
            −1
          </ActionButton>
          <ActionButton onClick={() => choose(rule + 1)} disabled={rule === 255} aria-label="Next rule">
            +1
          </ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          {[30, 90, 110, 184, 54].map((r) => (
            <ActionButton key={r} onClick={() => choose(r)} primary={r === rule}>
              Rule {r}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="self-center text-muted-foreground">Same behaviour:</span>
          <ActionButton onClick={() => choose(eq.mirror)}>mirror {eq.mirror}</ActionButton>
          <ActionButton onClick={() => choose(eq.complement)}>complement {eq.complement}</ActionButton>
          <ActionButton onClick={() => choose(eq.both)}>both {eq.both}</ActionButton>
        </div>
        <OptionGroup
          aria-label="Start"
          options={[
            { value: 'single', label: 'One live cell' },
            { value: 'random', label: 'Random row' },
          ]}
          value={start}
          onValueChange={setStart}
        />
        {start === 'random' && (
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New random row (seed {seed})</ActionButton>
        )}
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each cell’s next value depends on itself and its two neighbours: eight cases, so 2⁸ = 256 rules, numbered as Stephen Wolfram did in 1983. The row wraps around; rule 110 starts
          its single cell near the right, since its pattern grows to the left.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
