'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { cmosGate, evalStages, flipTop, stageInputs, stageValue, transistorCount, type CmosGateKind, type CmosStage, type Inputs } from '@/lib/computers/switches';
import { INK } from '../shared/palette';
import { CmosStageDrawing, stageGeometry, stagePlacement, stageText } from './CmosStageDrawing';

/**
 * CMOS gates at the transistor level. Each stage has a pull-up network of p-type transistors to
 * the supply and a pull-down network of n-type transistors to ground, built as duals so exactly
 * one conducts. AND and OR need a second stage, an inverter, which is why they cost six
 * transistors to NAND's and NOR's four. "Break the pull-up" rewires the pull-up the same way as the
 * pull-down, and the simulation shows the output floating or the supply shorted to ground.
 */

const KINDS: CmosGateKind[] = ['NOT', 'NAND', 'NOR', 'AND', 'OR'];

/**
 * Side-by-side stages share one scale, and later stages are shifted down so every output node sits
 * at the same height: the first stage's output then leads straight across into the inverter.
 */
function twoStageLayout(stages: CmosStage[], w: number) {
  const per = w / stages.length;
  const unit = Math.min(70, ...stages.map((s) => (per - 90) / stageGeometry(s, 1).cells));
  const nodes = stages.map((s) => stagePlacement(s, 0, per, unit).nodeY);
  const top = Math.max(...nodes);
  const offsets = nodes.map((n) => top - n);
  const height = Math.max(...stages.map((s, k) => stageGeometry(s, unit).height + offsets[k])) + 4;
  return { per, unit, offsets, height };
}

const rowsOf = (vars: string[]): Inputs[] =>
  Array.from({ length: 1 << vars.length }, (_, r) => Object.fromEntries(vars.map((v, k) => [v, ((r >> (vars.length - 1 - k)) & 1) as 0 | 1])));

export function CmosGatesDemo() {
  const [kind, setKind] = useState<CmosGateKind>('NAND');
  const [broken, setBroken] = useState(false);
  const [inputs, setInputs] = useState<Inputs>({ A: 1, B: 1 });
  const canBreak = kind === 'NAND' || kind === 'NOR';
  const stages: CmosStage[] = useMemo(() => {
    const s = cmosGate(kind);
    if (broken && canBreak) return [{ ...s[0], pullUp: flipTop(s[0].pullUp) }];
    return s;
  }, [kind, broken, canBreak]);
  const vars = stageInputs(stages);
  const { values, all } = evalStages(stages, inputs);
  const out = values.Y;
  const count = transistorCount(stages);
  const rows = rowsOf(vars).map((r) => ({ r, y: evalStages(stages, r).values.Y }));
  const current = vars.map((v) => inputs[v] ?? 0).join('');
  const bad = rows.filter((x) => x.y === 'Z' || x.y === 'short').length;

  const state = vars.map((v) => `${v} = ${inputs[v] ?? 0}`).join(', ');
  let callout: React.ReactNode;
  if (out === 'Z')
    callout = (
      <>
        <strong style={{ color: INK.unknown }}>The output is floating.</strong> With {state}, the series pull-up has one transistor off and the pull-down is off too, so the output is
        connected to nothing. It keeps whatever charge it last had and drifts: neither 0 nor 1. Exactly one network must conduct for every input.
      </>
    );
  else if (out === 'short')
    callout = (
      <>
        <strong style={{ color: INK.fault }}>Supply shorted to ground.</strong> With {state}, both networks conduct, so current pours straight from the supply to ground through the
        transistors, the output sits somewhere in between, and the chip heats up. The pull-up must be the dual of the pull-down: series where it has parallel.
      </>
    );
  else if (kind === 'NOT')
    callout = (
      <>
        A = {inputs.A ?? 0} turns the {inputs.A ? 'n-type transistor on and the p-type off, so the output is pulled down to ground: 0' : 'p-type transistor on and the n-type off, so the output is pulled up to the supply: 1'}
        . Two transistors, one of each kind, and only one is ever on.
      </>
    );
  else if (kind === 'NAND' || kind === 'NOR') {
    const series = kind === 'NAND' ? 'series' : 'parallel';
    callout =
      out === 0 ? (
        <>
          The pull-down conducts ({kind === 'NAND' ? 'both n-type transistors in series are on' : 'an n-type transistor in parallel is on'}), so the output is 0. {kind} uses four
          transistors: two n-type in {series} below, two p-type in {kind === 'NAND' ? 'parallel' : 'series'} above.
        </>
      ) : (
        <>
          The pull-up conducts, so the output is 1. The p-type transistors are wired as the dual of the n-type ones: wherever the pull-down is in {series}, the pull-up is the other
          way round, so for every input exactly one of the two networks connects.
        </>
      );
  } else
    callout = (
      <>
        A single CMOS stage always inverts: a 1 on a gate can only pull the output down. So {kind} is {kind === 'AND' ? 'NAND' : 'NOR'} followed by NOT: the first stage makes W ={' '}
        {all.W}, the inverter makes Y = {stageText(out)}. Four transistors plus two is six, which is why designers think in NAND and NOR.
      </>
    );

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => twoStageLayout(stages, w).height} label={`CMOS ${kind} gate, output ${stageText(out)}`}>
          {(w) => {
            const { per, unit, offsets } = twoStageLayout(stages, w);
            return (
              <g>
                {stages.map((s, k) => (
                  <CmosStageDrawing key={s.output} stage={s} inputs={all} x0={k * per} width={per} unit={unit} y0={offsets[k]} outputLabel={s.output} />
                ))}
                {stages.slice(1).map((s, k) => {
                  // The first stage's output drives the next stage's gates: an arrow from its output
                  // node to the gate labels, coloured by its value.
                  const from = stagePlacement(stages[k], k * per, per, unit);
                  const to = stagePlacement(s, (k + 1) * per, per, unit);
                  const y = offsets[k] + from.nodeY;
                  const x1 = from.outX + 24;
                  const x2 = to.left + unit * 0.24 - 32;
                  if (x2 - x1 < 12) return null;
                  const colour = all[stages[k].output] === 1 ? INK.one : INK.zero;
                  return (
                    <g key={s.output}>
                      <line x1={x1} x2={x2 - 6} y1={y} y2={y} stroke={colour} strokeWidth={1.6} strokeDasharray="4 3" />
                      <path d={`M ${x2} ${y} l -7 -4 v 8 z`} fill={colour} />
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<CmosGateKind>
          aria-label="Gate"
          value={kind}
          onValueChange={(k) => {
            setKind(k);
            setBroken(false);
          }}
          options={KINDS.map((k) => ({ value: k, label: k }))}
        />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Inputs">
          {vars.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={inputs[v] === 1}
              onClick={() => setInputs((s) => ({ ...s, [v]: s[v] ? 0 : 1 }))}
              className="rounded border px-3 py-1 font-mono text-sm"
              style={{ borderColor: inputs[v] ? INK.one : undefined, color: inputs[v] ? INK.one : undefined }}
            >
              {v} = {inputs[v] ?? 0}
            </button>
          ))}
          {canBreak && (
            <ToggleButton pressed={broken} onPressedChange={setBroken} tone="rose">
              Break the pull-up
            </ToggleButton>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="font-mono text-xs">
            <thead>
              <tr className="text-muted-foreground">
                {vars.map((v) => (
                  <th key={v} className="px-2 font-normal">
                    {v}
                  </th>
                ))}
                <th className="px-2 font-normal">Y</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ r, y }) => {
                const key = vars.map((v) => r[v]).join('');
                return (
                  <tr key={key} style={key === current ? { background: 'rgba(192, 132, 252, 0.18)' } : undefined}>
                    {vars.map((v) => (
                      <td key={v} className="px-2 text-center">
                        {r[v]}
                      </td>
                    ))}
                    <td className="px-2 text-center" style={{ color: y === 1 ? INK.one : y === 'Z' ? INK.unknown : y === 'short' ? INK.fault : undefined }}>
                      {stageText(y)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count} label="transistors" />
          <DemoStat value={stages.length} label={stages.length === 1 ? 'stage' : 'stages'} />
          <DemoStat value={stageText(stageValue(stages[stages.length - 1], all))} label="output Y" alarming={bad > 0 && (out === 'Z' || out === 'short')} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Yellow: the path connecting the output to the supply. Blue: the path to ground. Purple: a transistor that is on but not on a connecting path. Dashed: off. A bubble on the
          gate marks a p-type transistor, which is on when its input is 0.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
