'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { LEVELS, blockPlan, decodeQr, encodeQr, versionFor, type Level, type QrCode } from '@/lib/codes/qr';
import { Board, Ink, Key, percent } from '../shared/Kit';
import { INK } from '../shared/palette';
import { QrCanvas } from './QrCanvas';

const TEXTS = { short: 'Meet me by the fountain at noon.', long: 'The quick brown fox jumps over the lazy dog, then goes home and writes a long letter about it to a friend.' };

function holeOf(size: number, width: number): Set<number> {
  const from = (size - width) / 2;
  const out = new Set<number>();
  for (let r = 0; r < width; r++) for (let c = 0; c < width; c++) out.add((from + r) * size + from + c);
  return out;
}
function survives(code: QrCode, width: number, known: boolean): boolean {
  if (width === 0) return true;
  const hole = holeOf(code.size, width);
  const reading = decodeQr(code.modules.map((v, i) => (hole.has(i) ? 0 : v)), known ? hole : undefined);
  return reading.ok && reading.text === code.text;
}
/** Widest square hole such that it and every narrower one still decode. Widths are odd, like the symbol. */
function widest(code: QrCode, known: boolean): number {
  let w = 0;
  for (let next = 1; next <= code.size - 12 && survives(code, next, known); next += 2) w = next;
  return w;
}

/** How large a hole each protection level survives, on symbols of the same size with the same text. */
export function LogoHole() {
  const [which, setWhich] = useState<keyof typeof TEXTS>('short');
  const [level, setLevel] = useState<Level>('H');
  const [half, setHalf] = useState(5);
  const [known, setKnown] = useState(false);
  const text = TEXTS[which];
  const codes = useMemo(() => {
    const version = versionFor(text, 'H')!;
    return Object.fromEntries(LEVELS.map((l) => [l, encodeQr(text, { level: l, minVersion: version })!])) as Record<Level, QrCode>;
  }, [text]);
  const limits = useMemo(() => Object.fromEntries(LEVELS.map((l) => [l, widest(codes[l], known)])) as Record<Level, number>, [codes, known]);
  const code = codes[level];
  const width = 2 * half - 1;
  const hole = useMemo(() => holeOf(code.size, width), [code.size, width]);
  const ok = survives(code, width, known);
  const half2 = (code.size - 1) / 2;
  const colour = useCallback((m: number) => {
    if (!hole.has(m)) return null;
    // A plain sun, drawn in the space.
    const r = Math.hypot(Math.floor(m / code.size) - half2, (m % code.size) - half2) / (width / 2);
    return r < 0.42 ? '#f59e0b' : r > 0.58 && r < 0.86 ? '#fde68a' : '#ffffff';
  }, [code.size, half2, hole, width]);
  const share = (w: number) => (w * w) / (code.size * code.size);

  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-4 sm:grid-cols-2">
          <QrCanvas modules={code.modules} size={code.size} colour={colour} label={`QR code with a square hole ${width} squares wide in the middle. It ${ok ? 'still decodes' : 'does not decode'}.`} max={320} />
          <div className="space-y-3">
            <p className="text-base font-semibold" style={{ color: ok ? INK.fixed : INK.hit }}>{ok ? `Reads: “${text}”` : 'Cannot be read'}</p>
            <p className="text-xs" style={{ color: INK.dim }}>Largest hole each level survives, as a share of the symbol</p>
            {LEVELS.map((l) => (
              <div key={l}>
                <div className="flex justify-between text-xs"><span><Ink c={l === level ? INK.picked : INK.text}>Level {l}</Ink></span><span className="font-mono">{limits[l]} × {limits[l]}, {percent(share(limits[l]))}</span></div>
                <div className="relative mt-1 h-3 rounded" style={{ background: INK.panel }}>
                  <div className="h-full rounded" style={{ width: `${Math.min(100, 250 * share(limits[l]))}%`, background: INK.fixed }} />
                  <div className="absolute top-[-2px] h-4 w-0.5" style={{ left: `${Math.min(99.5, 250 * share(width))}%`, background: INK.picked }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <Key items={[[INK.fixed, 'survivable'], [INK.picked, 'your hole, and your level']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Width of the hole" value={half} displayValue={`${width} squares, ${percent(share(width))}`} min={1} max={Math.floor((code.size - 13) / 2) + 1} onValueChange={setHalf} />
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Protection level" value={level} onValueChange={setLevel} options={LEVELS.map((l) => ({ value: l, label: `Level ${l}` }))} />
          <OptionGroup aria-label="Text" value={which} onValueChange={(v) => { setWhich(v); setHalf(5); }} options={[{ value: 'short', label: 'Short text' }, { value: 'long', label: 'Long text' }]} />
          <ToggleButton pressed={known} onPressedChange={setKnown}>Tell the decoder about the hole</ToggleButton>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[20rem] text-left text-xs">
            <thead className="text-muted-foreground"><tr><th className="py-1 font-normal">Level</th><th className="font-normal">message bytes</th><th className="font-normal">check bytes</th><th className="font-normal">blocks</th><th className="font-normal">repairable</th></tr></thead>
            <tbody className="tabular-nums">
              {LEVELS.map((l) => {
                const p = blockPlan(codes[l].version, l);
                return <tr key={l} className="border-t"><td className="py-1">{l}</td><td>{p.dataTotal}</td><td>{p.total - p.dataTotal}</td><td>{p.data.length}</td><td>{percent((p.repairs * p.data.length) / p.total)}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
        <DemoCallout tone={ok ? 'emerald' : 'rose'}>
          {ok
            ? `The logo has destroyed ${percent(share(width))} of the symbol, and the message is untouched. A logo in a QR code is simply damage that somebody has budgeted for, so the code has that much less to spare for real scratches.`
            : `At level ${level} a hole ${width} squares wide is too much${limits[level] ? `; ${limits[level]} is the most` : ''}. ${level === 'H' ? (known ? '' : 'Tell the decoder about the hole, and it can bear more.') : 'Try a higher level.'}`}
        </DemoCallout>
        <DemoNote>All four symbols hold the same text at the same size; the lower levels fill the spare room with padding. The limits were found by cutting holes of every odd width and decoding each. Ordinary phones are not told where a logo is, so the first figures are the realistic ones.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
