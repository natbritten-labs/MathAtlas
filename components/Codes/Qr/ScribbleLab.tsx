'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { LEVELS, blockPlan, decodeQr, encodeQr, finderDamage, interleaving, layoutOf, type Level } from '@/lib/codes/qr';
import { makeRng } from '@/lib/codes/random';
import { Board, Ink, Key, TextField, percent, plural } from '../shared/Kit';
import { INK } from '../shared/palette';
import { QrCanvas } from './QrCanvas';

const PEN = '#1d4ed8';
const PAINT = '#fcd9b8';
type Brush = 'pen' | 'paint';
type Marks = ReadonlyMap<number, number>;

/** The modules within a round brush. */
function dab(centre: number, size: number, width: number): number[] {
  const r0 = Math.floor(centre / size);
  const c0 = centre % size;
  const reach = Math.floor(width / 2);
  const out: number[] = [];
  for (let r = r0 - reach; r <= r0 + reach; r++) for (let c = c0 - reach; c <= c0 + reach; c++) if (r >= 0 && c >= 0 && r < size && c < size) out.push(r * size + c);
  return out;
}
/** A wavy pen stroke across the symbol, clear of the finder squares. */
function stroke(size: number): Marks {
  const marks = new Map<number, number>();
  for (let c = 10; c < size - 2; c++) marks.set(Math.round(size * 0.55 + 3 * Math.sin(c / 3)) * size + c, 1);
  return marks;
}

/** A live QR code to draw on, with the state of every Reed–Solomon block. */
export function ScribbleLab() {
  const [text, setText] = useState('Scratch me and I still work.');
  const [level, setLevel] = useState<Level>('H');
  const [marks, setMarks] = useState<Marks>(() => stroke(33));
  const [brush, setBrush] = useState<Brush>('pen');
  const [width, setWidth] = useState(1);
  const [known, setKnown] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [seed, setSeed] = useState(1);
  const code = useMemo(() => encodeQr(text || ' ', { level }), [text, level]);

  const state = useMemo(() => {
    if (!code) return null;
    const seen = code.modules.map((v, i) => marks.get(i) ?? v);
    const touched = new Set([...marks.keys()].filter((m) => m < seen.length));
    const reading = decodeQr(seen, known ? touched : undefined);
    const layout = layoutOf(code.version);
    const plan = blockPlan(code.version, code.level);
    const wrong = new Set<number>();
    layout.codeword.forEach((c, m) => { if (c >= 0 && seen[m] !== code.modules[m]) wrong.add(c); });
    const order = interleaving(code.version, code.level);
    // A damaged format can still decode, to the wrong level or mask; every byte is then read wrongly.
    const format = !reading.format ? 'lost' : reading.format.level === code.level && reading.format.mask === code.mask ? 'read' : 'misread';
    const intact = decodeQr(code.modules).blocks;
    const blocks = plan.data.map((_, b) => {
      const mine = [...wrong].filter((c) => order[c].block === b).length;
      const report = format === 'read' ? reading.blocks[b] : undefined;
      const gaps = report?.erased ?? 0;
      const fate = format !== 'read' ? 'not reached' : !report?.result.ok ? 'lost' : report.result.word.some((v, i) => v !== intact[b].result.word[i]) ? 'fooled' : mine || gaps ? 'repaired' : 'intact';
      const budget = plan.checks - plan.heldBack;
      // Known damage costs one unit whether or not it changed the byte; unknown damage costs two.
      const cost = known ? gaps : 2 * mine;
      return { mine, gaps, budget, cost, fate };
    });
    const changed = seen.reduce((n, v, i) => n + (v !== code.modules[i] ? 1 : 0), 0);
    return { seen, reading, format, plan, blocks, wrong: wrong.size, changed, finders: finderDamage(seen) };
  }, [code, known, marks]);

  const size = code?.size ?? 21;
  const paint = useCallback((cells: number[]) => {
    setMarks((old) => {
      const next = new Map(old);
      for (const c of cells) for (const m of dab(c, size, width)) next.set(m, brush === 'pen' ? 1 : 0);
      return next;
    });
  }, [brush, size, width]);
  const colour = useCallback((m: number) => (marks.has(m) ? (marks.get(m) ? PEN : PAINT) : null), [marks]);
  const blot = () => {
    const rng = makeRng(800 + seed);
    const next = new Map(marks);
    const centre = Math.floor(rng() * size) * size + Math.floor(rng() * size);
    for (const m of dab(centre, size, 5)) next.set(m, brush === 'pen' ? 1 : 0);
    setMarks(next);
    setSeed((s) => s + 1);
  };

  const fooled = !!(state?.reading.ok && state.reading.text !== (code!.text));
  const good = !!(state?.reading.ok && !fooled);
  const misled = !!state?.blocks.some((b) => b.fate === 'fooled');

  return (
    <DemoFrame>
      <Board>
        {!code || !state ? (
          <p>That is too much text for this demo at level {level}. Shorten it.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <QrCanvas modules={state.seen} size={size} colour={colour} onPaint={paint} drawing={drawing} label={`QR code to scribble on, ${size} by ${size} squares.`} />
            <div className="space-y-3">
              <div>
                <p className="text-xs" style={{ color: INK.dim }}>The decoder reads</p>
                <p className="break-words text-base font-semibold" style={{ color: good ? INK.fixed : fooled ? INK.fooled : INK.hit }}>{state.reading.ok ? `“${state.reading.text}”` : `Nothing: ${state.reading.problem}.`}</p>
              </div>
              <div className="space-y-2">
                <p className="text-xs" style={{ color: INK.dim }}>Each block’s repair budget</p>
                {state.blocks.map((b, i) => (
                  <div key={i}>
                    <div className="relative h-4 overflow-hidden rounded" style={{ background: INK.panel }} role="img" aria-label={`Block ${i + 1}: ${b.cost} of ${b.budget} used`}>
                      <div className="h-full" style={{ width: `${Math.min(100, (100 * b.cost) / b.budget)}%`, background: b.cost > b.budget ? INK.hit : known ? INK.erased : INK.check }} />
                    </div>
                    <p className="text-xs" style={{ color: INK.dim }}>
                      block {i + 1}: {known ? `${plural(b.gaps, 'gap')}` : `${plural(b.mine, 'wrong byte')}, cost ${b.cost}`} of {b.budget}{' '}
                      <Ink c={b.fate === 'fooled' ? INK.fooled : b.fate === 'repaired' || b.fate === 'intact' ? INK.fixed : INK.hit}>{b.fate === 'fooled' ? 'wrongly “repaired”' : b.fate}</Ink>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        <Key items={[[PEN, 'your pen (reads as dark)'], [PAINT, 'your paint (reads as light)'], [known ? INK.erased : INK.check, 'budget used'], [INK.hit, 'budget exceeded']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Brush" value={brush} onValueChange={setBrush} options={[{ value: 'pen', label: 'Dark pen' }, { value: 'paint', label: 'Light paint' }]} />
          <OptionGroup aria-label="Brush width" value={width} onValueChange={setWidth} options={[{ value: 1, label: 'Thin' }, { value: 3, label: 'Thick' }]} />
          <ToggleButton className="pointer-fine:hidden" pressed={drawing} onPressedChange={setDrawing}>Draw with a finger</ToggleButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setMarks(new Map())}>Clean it</ActionButton>
          <ActionButton onClick={blot}>Add a blot</ActionButton>
          <ToggleButton pressed={known} onPressedChange={setKnown}>Tell the decoder where the damage is</ToggleButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Text" value={text} maxLength={110} onChange={setText} mono={false} />
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Protection</p>
            <OptionGroup aria-label="Protection level" value={level} onValueChange={setLevel} options={LEVELS.map((l) => ({ value: l, label: `Level ${l}` }))} />
          </div>
        </div>
        {code && state && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={state.changed} label="squares changed" tone="rose" />
              <DemoStat value={`${state.wrong} of ${state.plan.total}`} label="bytes wrong" tone="rose" />
              <DemoStat value={percent((state.plan.repairs * state.plan.data.length) / state.plan.total)} label="of bytes repairable, if spread evenly" />
            </div>
            <DemoCallout tone={good ? 'emerald' : fooled ? 'amber' : 'rose'}>
              {state.changed === 0
                ? 'Undamaged. Draw on the code with the pen or the paint, or drop a blot on it.'
                : good
                  ? `${plural(state.changed, 'square')} ${state.changed === 1 ? 'is' : 'are'} wrong and ${plural(state.wrong, 'byte')} ${state.wrong === 1 ? 'is' : 'are'} ruined, yet the text is exactly right.${known ? '' : ' The decoder was not told where the marks are.'}`
                  : fooled
                    ? 'The decoder returned a text, and it is not yours. Too much damage has led it to a different valid word.'
                    : state.format === 'misread'
                      ? 'The format squares, beside the finders, are so badly damaged that they spell a different setting. The reader now uses the wrong mask or level, so every block looks like nonsense, however few of its bytes you have touched.'
                    : state.format === 'lost'
                      ? 'Both copies of the format squares, beside the finders, are spoiled. Without them the reader does not know which mask or level to use, and the blocks are never tried.'
                      : misled && state.blocks.every((b) => b.fate !== 'lost')
                        ? 'At least one block was “repaired” to the wrong bytes, and what came out is not a readable message.'
                        : `${known ? 'The gaps outnumber the checks' : 'Too many bytes are wrong'} in at least one block. ${known ? '' : 'Try telling the decoder where the damage is: a known gap costs half as much. '}All the blocks must succeed, so one bad block loses the message.`}
              {state.finders > 6 ? ` A camera would also struggle here: ${state.finders} squares of the finder patterns are damaged, and it needs those to find the code at all.` : ''}
            </DemoCallout>
          </>
        )}
        <DemoNote>This decoder starts from the grid of squares. A phone must first find the code in a photo, straighten it and judge each square as dark or light, so real scanning can fail earlier. The pen counts as dark and the paint as light even where they change nothing.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
