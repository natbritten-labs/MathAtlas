'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { gateCount } from '@/lib/computers/logic';
import { ramRead, ramSelect, ramSelected, ramSim, ramWord, ramWrite } from '@/lib/computers/memory';
import { BitCells } from '../shared/BitCells';
import { INK, wireColour } from '../shared/palette';

/**
 * A RAM built from gates and flip-flops on the simulator: an address decoder lights one word
 * line; reading passes that word's flip-flops through to the data-out lines, and writing loads
 * the data-in lines into that word alone on a clock pulse.
 */

const WIDTH = 4;
/** Starting contents, so reads show something before the first write. */
const START = [3, 9, 5, 14, 7, 0, 10, 6];

/** A RAM with the starting contents written in by the circuit itself, reading `address`. */
function fresh(abits: number, address: number) {
  const sim = ramSim(abits, WIDTH);
  for (let k = 0; k < 1 << abits; k++) ramWrite(sim, abits, WIDTH, k, START[k]);
  ramSelect(sim, abits, address);
  return sim;
}

const bin = (v: number, n: number) => v.toString(2).padStart(n, '0');

export function RamDemo() {
  const [abits, setAbits] = useState(2);
  const simRef = useRef<ReturnType<typeof ramSim> | null>(null);
  if (!simRef.current) simRef.current = fresh(2, 2);
  const [address, setAddress] = useState(2);
  const [data, setData] = useState<(0 | 1)[]>([1, 1, 0, 0]);
  const [lastWrite, setLastWrite] = useState<{ address: number; value: number } | null>(null);
  const [, setVersion] = useState(0);
  const sim = simRef.current!;
  const words = 1 << abits;
  const value = data.reduce<number>((v, b) => v * 2 + b, 0);

  const counts = useMemo(() => {
    const ffs = sim.circuit.gates.filter((g) => g.kind === 'DFF').length;
    return { ffs, gates: gateCount(sim.circuit) - ffs };
  }, [sim]);

  const choose = (a: number) => {
    ramSelect(simRef.current!, abits, a);
    setAddress(a);
    setVersion((v) => v + 1);
  };

  const resize = (n: number) => {
    const a = Math.min(address, (1 << n) - 1);
    simRef.current = fresh(n, a);
    setAbits(n);
    setLastWrite(null);
    setAddress(a);
    setVersion((v) => v + 1);
  };

  const write = () => {
    ramWrite(simRef.current!, abits, WIDTH, address, value);
    setLastWrite({ address, value });
    setVersion((v) => v + 1);
  };

  const selected = ramSelected(sim, abits);
  const out = ramRead(sim, WIDTH);
  const stored = Array.from({ length: words }, (_, k) => ramWord(sim, k, WIDTH));

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={58 + words * 34} label={`A RAM of ${words} words of ${WIDTH} bits`}>
          {(w) => {
            const top = 30;
            const rowH = 34;
            const decX = 8;
            const decW = 70;
            const cellsX = Math.max(decX + decW + 44, Math.min(w - 4 * 34 - 80, 180));
            const cell = 30;
            const outX = cellsX + WIDTH * (cell + 4) + 18;
            return (
              <g fontFamily="ui-monospace, monospace">
                <text x={decX} y={16} fontSize={11} fill={INK.dim}>
                  address {bin(address, abits)}
                </text>
                <rect x={decX} y={top} width={decW} height={words * rowH - 6} rx={5} fill={INK.panelLight} stroke={INK.machine} />
                <text x={decX + decW / 2} y={top + (words * rowH) / 2} textAnchor="middle" fontSize={12} fill={INK.text}>
                  decoder
                </text>
                <text x={cellsX} y={16} fontSize={11} fill={INK.dim}>
                  word: bits 3 … 0
                </text>
                {stored.map((v, k) => {
                  const y = top + k * rowH;
                  const lit = selected === k;
                  return (
                    <g key={k}>
                      <line x1={decX + decW} x2={cellsX - 4} y1={y + cell / 2} y2={y + cell / 2} stroke={wireColour(lit ? 1 : 0)} strokeWidth={lit ? 2.6 : 1.4} />
                      <text x={decX + decW + 6} y={y + cell / 2 - 4} fontSize={11} fill={lit ? INK.one : INK.dim}>
                        {k}
                      </text>
                      {Array.from({ length: WIDTH }, (_, j) => {
                        const i = WIDTH - 1 - j;
                        const b = sim.get(`w${k}_${i}`);
                        return (
                          <g key={i}>
                            <rect
                              x={cellsX + j * (cell + 4)}
                              y={y}
                              width={cell}
                              height={cell - 4}
                              rx={4}
                              fill={b === 1 ? 'rgba(250, 204, 21, 0.2)' : INK.panel}
                              stroke={lit ? INK.one : INK.machineDim}
                              strokeWidth={lit ? 2 : 1.2}
                            />
                            <text x={cellsX + j * (cell + 4) + cell / 2} y={y + cell / 2 + 2} textAnchor="middle" fontSize={13} fontWeight={700} fill={wireColour(b)}>
                              {b === 2 ? 'X' : b}
                            </text>
                          </g>
                        );
                      })}
                      <text x={outX} y={y + cell / 2 + 2} fontSize={12} fill={lit ? INK.one : INK.dim}>
                        = {v ?? 'X'}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
        <p className="mt-2 font-mono text-sm" style={{ color: INK.text }}>
          data out: <span style={{ color: INK.one }}>{out === null ? 'X' : bin(out, WIDTH)}</span> = {out ?? 'X'}
        </p>
      </div>
      <DemoControls>
        <OptionGroup<number>
          aria-label="Size"
          value={abits}
          onValueChange={resize}
          options={[
            { value: 2, label: '4 words (2 address bits)' },
            { value: 3, label: '8 words (3 address bits)' },
          ]}
        />
        <OptionGroup<number> aria-label="Address" value={address} onValueChange={choose} options={Array.from({ length: words }, (_, k) => ({ value: k, label: bin(k, abits) }))} />
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">data in</span>
          <BitCells bits={data} label="Data to write" onToggle={(i) => setData((d) => d.map((b, k) => (k === i ? ((1 - b) as 0 | 1) : b)))} />
          <ActionButton primary onClick={write}>
            Write {value} to address {address}
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={counts.ffs} label="flip-flops" />
          <DemoStat value={counts.gates} label="gates for decoding, loading and reading" />
          <DemoStat value={out ?? 'X'} label={`read from address ${address}`} />
        </div>
        <DemoCallout>
          Address {bin(address, abits)} is {address}, so decoder line {address} is the only one lit. Reading needs no clock: each data-out bit is an OR of word-line AND stored-bit
          over all {words} words, and only word {address}’s ANDs can pass a 1, so the output is {out === null ? 'X' : `${bin(out, WIDTH)} = ${out}`}.{' '}
          {lastWrite
            ? `The last write put ${lastWrite.value} at address ${lastWrite.address}: write enable AND line ${lastWrite.address} made that word's load signal 1, so only its flip-flops took the data-in bits at the clock edge; every other word kept its value.`
            : 'Press Write: the write-enable line ANDs with the lit word line, and only that word’s flip-flops load the data-in bits at the next clock edge.'}
        </DemoCallout>
        <DemoNote>
          Every word line, AND and flip-flop is simulated. Doubling the words adds an address bit and roughly doubles the flip-flops and gates: {words} words of {WIDTH} bits
          need {counts.ffs} flip-flops and {counts.gates} gates here.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
