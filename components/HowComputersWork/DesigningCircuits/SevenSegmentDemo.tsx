'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { evalSop, minimalSop, SEGMENTS, segmentTable, termText, type Cell, type Implicant, type Segment } from '@/lib/computers/boolean';
import { multiOutputCost } from '@/lib/computers/kmap';
import { INK, seriesColour } from '../shared/palette';
import { KMapGrid, nextCell } from './KMapGrid';

/**
 * Design the decoder that drives a seven-segment display. Each segment is its own function of the
 * four input bits A B C D (A worth 8, D worth 1). Pick a segment, edit its Karnaugh map, and the
 * minimised circuit for all seven segments drives the displays below: every digit is computed from
 * the minimal sums of products, so the don't-cares decide what inputs 10 to 15 look like.
 */

const NAMES = ['A', 'B', 'C', 'D'];

type Tables = Record<Segment, Cell[]>;
const standard = (maxDigit: number): Tables => Object.fromEntries(SEGMENTS.map((s) => [s, segmentTable(s, maxDigit)])) as Tables;

/** Segment polygons in a 60 × 100 box, the usual layout: a top, b upper right, c lower right, d bottom, e lower left, f upper left, g middle. */
const SHAPES: Record<Segment, string> = {
  a: '12,4 48,4 42,10 18,10',
  b: '50,6 50,46 44,42 44,12',
  c: '50,54 50,94 44,88 44,58',
  d: '12,96 48,96 42,90 18,90',
  e: '10,54 16,58 16,88 10,94',
  f: '10,6 16,12 16,42 10,46',
  g: '12,50 18,46 42,46 48,50 42,54 18,54',
};

function Display({ lit, selected, size, dim = false }: { lit: ReadonlySet<Segment>; selected?: Segment; size: number; dim?: boolean }) {
  return (
    <svg width={size * 0.6} height={size} viewBox="0 0 60 100" aria-hidden="true">
      {SEGMENTS.map((s) => (
        <polygon
          key={s}
          points={SHAPES[s]}
          fill={lit.has(s) ? (dim ? 'rgba(250, 204, 21, 0.55)' : INK.one) : 'rgba(148, 163, 184, 0.14)'}
          stroke={s === selected ? INK.machine : 'none'}
          strokeWidth={s === selected ? 2.5 : 0}
        />
      ))}
    </svg>
  );
}

export function SevenSegmentDemo() {
  const [hexDigits, setHexDigits] = useState(false);
  const [tables, setTables] = useState<Tables>(() => standard(9));
  const [seg, setSeg] = useState<Segment>('e');
  const [digit, setDigit] = useState(2);
  const terms = useMemo(() => Object.fromEntries(SEGMENTS.map((s) => [s, minimalSop(tables[s], 4)])) as Record<Segment, Implicant[]>, [tables]);
  const canonical = useMemo(
    () => SEGMENTS.map((s) => tables[s].flatMap((v, i) => (v === 1 ? [{ value: i, mask: 0 }] : []))),
    [tables],
  );
  const costMin = multiOutputCost(SEGMENTS.map((s) => terms[s]), 4);
  const costCan = multiOutputCost(canonical, 4);
  const litFor = (d: number) => new Set(SEGMENTS.filter((s) => evalSop(terms[s], d)));
  const maxDigit = hexDigits ? 15 : 9;
  const ref = standard(15);
  // Digits whose display differs from the usual shape (only defined digits).
  const wrong = Array.from({ length: maxDigit + 1 }, (_, d) => d).filter((d) => SEGMENTS.some((s) => evalSop(terms[s], d) !== (ref[s][d] === 1)));
  const segWrong = wrong.length ? SEGMENTS.filter((s) => evalSop(terms[s], wrong[0]) !== (ref[s][wrong[0]] === 1)) : [];
  const segTerms = terms[seg];
  const expr = segTerms.length ? segTerms.map((t) => termText(t, NAMES)).join(' + ') : '0';

  let callout: React.ReactNode;
  if (wrong.length)
    callout = (
      <>
        <strong style={{ color: INK.unknown }}>Digit {wrong[0].toString(16).toUpperCase()} no longer looks right:</strong> segment{segWrong.length > 1 ? 's' : ''}{' '}
        {segWrong.join(', ')} {segWrong.length > 1 ? 'are' : 'is'} wrong. {wrong.length > 1 ? `${wrong.length} digits are affected. ` : ''}Tap the cell for that digit on segment{' '}
        {segWrong[0]}’s map to put it back, or press Reset the tables.
      </>
    );
  else
    callout = (
      <>
        Segment <strong style={{ color: INK.machine }}>{seg}</strong> lights for{' '}
        {Array.from({ length: maxDigit + 1 }, (_, d) => d)
          .filter((d) => tables[seg][d] === 1)
          .map((d) => d.toString(16).toUpperCase())
          .join(', ')}
        , and its minimal circuit is {seg} = {expr}.{' '}
        {hexDigits
          ? 'With all sixteen inputs defined there are no don’t-cares, so the circuits are bigger.'
          : 'Inputs 10 to 15 never occur, so their cells are don’t-cares; the minimiser fills them in however makes the groups biggest, which is why those displays show odd shapes.'}{' '}
        All seven segments together take {costMin.gates} gates with {costMin.inputs} inputs between them
        {costMin.sharedTerms ? `, sharing ${costMin.sharedTerms} AND term${costMin.sharedTerms === 1 ? '' : 's'} between segments` : ''}, against {costCan.inputs} inputs for the canonical form.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="flex flex-wrap items-start justify-center gap-4">
          <div className="flex flex-col items-center gap-1">
            <Display lit={litFor(digit)} selected={seg} size={130} />
            <span className="font-mono text-xs" style={{ color: INK.dim }}>
              input {digit.toString(2).padStart(4, '0')} = {digit}
            </span>
          </div>
          <KMapGrid
            n={4}
            table={tables[seg]}
            names={NAMES}
            terms={segTerms}
            current={digit}
            onCycle={(m) => setTables((t) => ({ ...t, [seg]: t[seg].map((v, i) => (i === m ? nextCell(v) : v)) }))}
            cell={46}
            label={`Karnaugh map for segment ${seg}`}
          />
        </div>
        <p className="text-center font-mono text-sm" style={{ color: INK.text }}>
          {seg} ={' '}
          {segTerms.length === 0
            ? '0'
            : segTerms.map((t, k) => (
                <React.Fragment key={k}>
                  {k > 0 && ' + '}
                  <span style={{ color: seriesColour(k) }}>{termText(t, NAMES)}</span>
                </React.Fragment>
              ))}
        </p>
        <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Every input on the display">
          {Array.from({ length: 16 }, (_, d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDigit(d)}
              aria-label={`show input ${d}`}
              aria-pressed={d === digit}
              className="flex flex-col items-center rounded px-0.5 pt-0.5"
              style={{ border: `1px solid ${d === digit ? INK.selected : wrong.includes(d) ? INK.unknown : 'transparent'}` }}
            >
              <Display lit={litFor(d)} size={38} dim={d > maxDigit} />
              <span className="font-mono text-[10px]" style={{ color: d > maxDigit ? INK.dim : INK.text }}>
                {d}
              </span>
            </button>
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<Segment> aria-label="Segment" value={seg} onValueChange={setSeg} options={SEGMENTS.map((s) => ({ value: s, label: `segment ${s}` }))} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton
            pressed={hexDigits}
            onPressedChange={(p) => {
              setHexDigits(p);
              setTables(standard(p ? 15 : 9));
            }}
          >
            Show A–F as well (no don’t-cares)
          </ToggleButton>
          <ActionButton onClick={() => setTables(standard(maxDigit))}>Reset the tables</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={costCan.inputs} label={`gate inputs, canonical (${costCan.gates} gates)`} />
          <DemoStat value={costMin.inputs} label={`gate inputs, minimised (${costMin.gates} gates)`} tone="emerald" />
          <DemoStat value={segTerms.length} label={`terms for segment ${seg}`} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Inputs are four bits A B C D, with A worth 8 and D worth 1. Tap a map cell to cycle 0, 1, × (don’t care). Dimmed displays are inputs whose cells are don’t-cares. Counts
          share inverters and identical AND terms between segments. Gate inputs (one per wire into a gate) track transistors and wiring better than the number of
          gates, because a four-input AND costs more than a two-input one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
