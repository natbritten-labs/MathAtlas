'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import type { Bit } from '@/lib/computers/logic';
import { SENSE_THRESHOLD, cellCharge, dramAdvance, dramCreate, dramRow, retentionTime, type DramState } from '@/lib/computers/memory';
import { INK, wireColour } from '../shared/palette';

/**
 * SRAM against DRAM. An SRAM cell is a pair of inverters in a loop and holds its bit while the
 * power is on. A DRAM cell is a capacitor whose charge leaks; a refresh circuit visits the rows in
 * turn and writes each back at full charge. Set the leak rate and the refresh interval and watch
 * whether the ones survive. The time units and the leak time constant are illustrative.
 */

const ROWS = 4;
const PATTERN: Bit[] = [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 1];
/** Simulated time units per second of real time. */
const SPEED = 4;
const OFF = 41;

export function DramDemo() {
  const [tau, setTau] = useState(12);
  const [interval, setIntervalValue] = useState(6);
  const refresh = interval >= OFF ? Infinity : interval;
  const [state, setState] = useState<DramState>(() => dramCreate(PATTERN, ROWS, 6));
  const [running, setRunning] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useLoop(ref, running, (dt) => setState((s) => dramAdvance(s, dt * SPEED, tau, refresh)));

  const restart = (iv = refresh) => setState(dramCreate(PATTERN, ROWS, iv));
  const retention = retentionTime(tau);
  const ones = PATTERN.filter((b) => b === 1).length;
  const safe = refresh < retention;

  let callout: React.ReactNode;
  if (!Number.isFinite(refresh))
    callout = (
      <>
        With no refresh, every capacitor drains. After {retention.toFixed(1)} time units a full cell is below half charge and the sense amplifier reads it as 0: {state.lost} of
        the {ones} ones {state.lost === 1 ? 'is' : 'are'} already gone. The SRAM row has not changed and never will while it has power.
      </>
    );
  else if (safe)
    callout = (
      <>
        Each row is refreshed every {refresh} time units, and a full cell takes {retention.toFixed(1)} to fall to half charge (τ ln 2 with τ = {tau}). Every row is read and
        rewritten before any 1 fades too far, so {state.lost === 0 ? 'no bit has been lost' : `only the ${state.lost} lost before you changed the settings are gone`}. Slow the
        refresh past {retention.toFixed(1)} and see.
      </>
    );
  else
    callout = (
      <>
        <strong style={{ color: INK.fault }}>Too slow.</strong> Rows are refreshed every {refresh} time units but a full cell drops below half after {retention.toFixed(1)}. By
        the time the refresh reaches a row, its ones read as 0, and the refresh faithfully writes back the 0: {state.lost} of {ones} ones lost so far. Refresh only preserves what
        it can still read.
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={274} label="An SRAM row and a DRAM array with the charge on each cell">
          {(w) => {
            const left = 46;
            const cols = PATTERN.length / ROWS;
            const cellW = Math.min(46, (w - left - 12) / cols - 8);
            const step = cellW + 8;
            const barH = 30;
            const sramY = 26;
            const dramY = 96;
            return (
              <g fontFamily="ui-monospace, monospace">
                <text x={4} y={14} fontSize={11} fill={INK.dim}>
                  SRAM: two inverters per bit, a loop that holds
                </text>
                <text x={4} y={sramY + 22} fontSize={12} fill={INK.text}>
                  row
                </text>
                {PATTERN.slice(0, cols).map((b, k) => (
                  <g key={k}>
                    <rect x={left + k * step} y={sramY} width={cellW} height={barH} rx={4} fill={b ? 'rgba(250, 204, 21, 0.25)' : INK.panel} stroke={wireColour(b)} strokeWidth={1.6} />
                    <text x={left + k * step + cellW / 2} y={sramY + 20} textAnchor="middle" fontSize={13} fontWeight={700} fill={wireColour(b)}>
                      {b}
                    </text>
                  </g>
                ))}
                <text x={4} y={dramY - 12} fontSize={11} fill={INK.dim}>
                  DRAM: one transistor and a capacitor per bit
                </text>
                {Array.from({ length: ROWS }, (_, r) => {
                  const y = dramY + r * (barH + 8);
                  const next = Number.isFinite(refresh) && state.nextRow === r;
                  return (
                    <g key={r}>
                      <text x={4} y={y + 20} fontSize={12} fill={next ? INK.selected : INK.text}>
                        {next ? '▶' : ''}r{r}
                      </text>
                      {dramRow(state, r).map((k, c) => {
                        const q = cellCharge(state, k, tau);
                        const cell = state.cells[k];
                        const lost = cell.bit === 1 && cell.reads === 0;
                        const x = left + c * step;
                        return (
                          <g key={k}>
                            <rect x={x} y={y} width={cellW} height={barH} rx={4} fill={INK.panel} stroke={lost ? INK.fault : INK.machineDim} strokeWidth={lost ? 2 : 1.2} />
                            <rect x={x + 2} y={y + 2 + (barH - 4) * (1 - q)} width={cellW - 4} height={(barH - 4) * q} rx={2} fill={q >= SENSE_THRESHOLD ? 'rgba(250, 204, 21, 0.6)' : 'rgba(251, 146, 60, 0.5)'} />
                            <line x1={x} x2={x + cellW} y1={y + barH / 2} y2={y + barH / 2} stroke={INK.grid} strokeDasharray="3 3" />
                            <text x={x + cellW / 2} y={y + 20} textAnchor="middle" fontSize={13} fontWeight={700} fill={lost ? INK.fault : wireColour(cell.reads)}>
                              {cell.reads}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
                <text x={4} y={dramY + ROWS * (barH + 8) + 8} fontSize={11} fill={INK.dim}>
                  bar: charge · dashed: half · ▶: next refresh
                </text>
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Refresh every (time units per full sweep)"
          value={interval}
          min={2}
          max={OFF}
          onValueChange={(v) => {
            setIntervalValue(v);
            restart(v >= OFF ? Infinity : v);
          }}
          displayValue={interval >= OFF ? 'never' : interval}
        />
        <LabeledSlider
          label="Leak time constant τ (illustrative)"
          value={tau}
          min={4}
          max={40}
          onValueChange={(v) => {
            setTau(v);
            restart();
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={running} onPressedChange={setRunning}>
            Run time
          </ToggleButton>
          <ActionButton onClick={() => restart()}>Write the pattern again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={retention.toFixed(1)} label="time a 1 lasts unrefreshed" />
          <DemoStat value={Number.isFinite(refresh) ? refresh : 'never'} label="refresh interval" alarming={!safe} />
          <DemoStat value={`${state.lost} of ${ones}`} label="ones lost" alarming={state.lost > 0} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The leak model, an exponential decay of charge with time constant τ, and the time units are illustrative, not measurements of any chip. Real leakage differs from cell to
          cell and grows with temperature.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
