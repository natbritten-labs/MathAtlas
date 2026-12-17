'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { dfaStep, stateName, type Automaton } from '@/lib/computation/automata';
import { TURNSTILE, VENDING } from '@/lib/computation/first-machines';
import { StateDiagram } from '../shared/StateDiagram';
import { INK } from '../shared/palette';

/**
 * A first finite automaton, run by tapping its inputs: a coin-operated turnstile, or a vending
 * machine whose state is the credit so far. The current state lights up yellow, and the arrow
 * just taken too.
 */

type MachineId = 'turnstile' | 'vending';

interface MachineSpec {
  automaton: Automaton;
  positions: { x: number; y: number }[];
  inputs: { symbol: string; label: string; edge: string }[];
}

const MACHINES: Record<MachineId, MachineSpec> = {
  turnstile: {
    automaton: TURNSTILE,
    positions: [
      { x: 0.15, y: 0.55 },
      { x: 0.85, y: 0.55 },
    ],
    inputs: [
      { symbol: 'c', label: 'Insert a coin', edge: 'coin' },
      { symbol: 'p', label: 'Push', edge: 'push' },
    ],
  },
  vending: {
    automaton: VENDING,
    positions: [
      { x: 0, y: 0.75 },
      { x: 0.25, y: 0.3 },
      { x: 0.5, y: 0.75 },
      { x: 0.75, y: 0.3 },
      { x: 1, y: 0.75 },
    ],
    inputs: [
      { symbol: '5', label: '5p coin', edge: '5p' },
      { symbol: 't', label: '10p coin', edge: '10p' },
      { symbol: 'v', label: 'Vend', edge: 'vend' },
    ],
  },
};

const MAX_HISTORY = 40;

export function FirstMachineDemo() {
  const [id, setId] = useState<MachineId>('turnstile');
  const [history, setHistory] = useState<{ symbol: string; from: number; to: number }[]>([]);
  const spec = MACHINES[id];
  const a = spec.automaton;
  const state = history.length ? history[history.length - 1].to : a.start;
  const last = history[history.length - 1];
  const labelOf = (symbol: string) => spec.inputs.find((i) => i.symbol === symbol)?.edge ?? symbol;

  const press = (symbol: string) => {
    const to = dfaStep(a, state, symbol) ?? state;
    setHistory((h) => [...h, { symbol, from: state, to }].slice(-MAX_HISTORY));
  };
  const choose = (next: MachineId) => {
    setId(next);
    setHistory([]);
  };

  const coins = history.filter((h) => h.symbol === 'c').length;
  const pushes = history.filter((h) => h.symbol === 'p' && h.from === 1).length;

  let callout: React.ReactNode;
  if (id === 'turnstile') {
    if (!last) callout = 'The turnstile starts Locked. Pushing a locked turnstile does nothing; a coin opens it.';
    else if (last.symbol === 'c' && last.from === 1) callout = 'It was already Open, so the extra coin changes nothing: the machine has no state for “paid twice”, and the coin is simply kept.';
    else if (last.symbol === 'c') callout = 'Coin in: the state moves to Open. The machine does not remember how many coins it has ever had, only which of its two states it is in.';
    else if (last.from === 1) callout = 'Someone pushed through, and the turnstile locks again behind them.';
    else callout = 'Pushing while Locked: the arrow loops back to Locked. Nothing happens.';
  } else {
    const credit = ['0p', '5p', '10p', '15p', '20p'][state];
    if (!last) callout = 'The state is the credit so far. The snack costs 20p; the double ring marks the state where it can be bought.';
    else if (last.symbol === 't' && last.from === 3) callout = 'A 10p coin at 15p: the credit reaches 20p and the machine returns 5p change. It has no state for 25p.';
    else if ((last.symbol === '5' || last.symbol === 't') && last.from === 4) callout = 'Already at 20p: the machine refuses the coin and gives it back. The state stays put.';
    else if (last.symbol === 'v' && last.from === 4) callout = 'Vend: the snack drops and the credit goes back to 0p.';
    else if (last.symbol === 'v') callout = `Vend pressed at ${credit}: not enough credit, so nothing happens.`;
    else callout = `Credit ${credit}. ${state === 4 ? 'Enough: press Vend.' : `Another ${20 - 5 * state}p needed.`}`;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <StateDiagram
          states={spec.positions.map((p, q) => ({ ...p, label: stateName(a, q), accepting: a.accepting[q] }))}
          edges={a.edges.map((e) => ({ from: e.from, to: e.to, label: labelOf(e.symbol) }))}
          start={a.start}
          active={[state]}
          activeEdges={last ? [[last.from, last.to]] : []}
          label={`${id === 'turnstile' ? 'Turnstile' : 'Vending machine'} state diagram, current state ${stateName(a, state)}`}
          aspect={id === 'turnstile' ? 0.4 : 0.5}
          minHeight={id === 'turnstile' ? 170 : 230}
        />
        <div className="flex min-h-7 flex-wrap gap-1 font-mono text-xs" aria-label="Inputs so far">
          {history.length === 0 ? (
            <span style={{ color: INK.dim }}>No inputs yet.</span>
          ) : (
            history.map((h, i) => (
              <span key={i} className="rounded px-1.5 py-0.5" style={{ background: 'rgba(56, 189, 248, 0.14)', color: INK.symbol }}>
                {labelOf(h.symbol)}
              </span>
            ))
          )}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<MachineId>
          aria-label="Machine"
          value={id}
          onValueChange={choose}
          options={[
            { value: 'turnstile', label: 'Turnstile' },
            { value: 'vending', label: 'Vending machine' },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          {spec.inputs.map((input) => (
            <ActionButton key={input.symbol} primary onClick={() => press(input.symbol)}>
              {input.label}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setHistory([])} disabled={history.length === 0}>
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={stateName(a, state)} label="current state" />
          <DemoStat value={history.length} label="inputs read" />
          {id === 'turnstile' ? <DemoStat value={`${coins} / ${pushes}`} label="coins in / people through" /> : <DemoStat value={a.states} label="states, all the memory it has" />}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A finite automaton reads one input at a time and moves along the matching arrow. That is all it does; it has no memory beyond which state it is in. The input list keeps the last{' '}
          {MAX_HISTORY}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
