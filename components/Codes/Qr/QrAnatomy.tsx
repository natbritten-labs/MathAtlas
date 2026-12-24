'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { LEVELS, MAX_VERSION, blockPlan, encodeQr, interleaving, layoutOf, maskBit, type Level } from '@/lib/codes/qr';
import { Board, Ink, Key, TextField, plural } from '../shared/Kit';
import { INK } from '../shared/palette';
import { QrCanvas } from './QrCanvas';

type View = 'finder' | 'timing' | 'alignment' | 'format' | 'version' | 'blocks' | 'codeword';
const VIEWS: { value: View; label: string }[] = [
  { value: 'finder', label: 'Finder squares' }, { value: 'timing', label: 'Timing lines' }, { value: 'alignment', label: 'Alignment' }, { value: 'format', label: 'Format' },
  { value: 'version', label: 'Version' }, { value: 'blocks', label: 'Data and checks' }, { value: 'codeword', label: 'One codeword' },
];
/** A strong shade for dark modules and a pale one for light modules, so the symbol stays legible. */
const shades = { yellow: ['#a16207', '#fef08a'], sky: ['#0369a1', '#bae6fd'], amber: ['#b45309', '#fde68a'] } as const;

/** A working QR code with each of its parts picked out. */
export function QrAnatomy() {
  const [text, setText] = useState('Every square has a job.');
  const [level, setLevel] = useState<Level>('Q');
  const [view, setView] = useState<View>('blocks');
  const [step, setStep] = useState(0);
  const code = useMemo(() => encodeQr(text || ' ', { level }), [text, level]);
  const info = useMemo(() => {
    if (!code) return null;
    const layout = layoutOf(code.version);
    return { layout, plan: blockPlan(code.version, code.level), order: interleaving(code.version, code.level) };
  }, [code]);
  const at = code ? Math.min(step, code.codewords.length - 1) : 0;
  const colour = useCallback((m: number, dark: boolean) => {
    if (!info) return null;
    const { layout, plan, order } = info;
    const c = layout.codeword[m];
    let shade: readonly [string, string] | null = null;
    if (view === 'codeword') shade = c === at ? shades.yellow : null;
    else if (view === 'blocks') shade = c < 0 ? null : order[c].index < plan.data[order[c].block] ? shades.sky : shades.amber;
    else shade = layout.part[m] === view ? shades.yellow : null;
    if (shade) return shade[dark ? 0 : 1];
    return dark ? '#6b7280' : '#ffffff';
  }, [at, info, view]);

  if (!code || !info) {
    return (
      <DemoFrame>
        <Board><p>That is more than a version {MAX_VERSION} symbol can hold at this level. Shorten the text.</p></Board>
        <DemoControls><TextField label="Text to encode" value={text} onChange={setText} maxLength={200} /></DemoControls>
      </DemoFrame>
    );
  }
  const { layout, plan, order } = info;
  const here = order[at];
  const word = code.codewords[at];
  const cells = layout.path.slice(8 * at, 8 * at + 8);
  const seen = cells.map((m) => code.modules[m]).join('');
  const flips = cells.map((m) => (maskBit(code.mask, Math.floor(m / code.size), m % code.size) ? 1 : 0)).join('');
  const isData = here.index < plan.data[here.block];
  const checkTotal = plan.checks * plan.data.length;

  return (
    <DemoFrame>
      <Board>
        <QrCanvas modules={code.modules} size={code.size} colour={colour} label={`QR code of ${code.size} by ${code.size} modules, with ${VIEWS.find((v) => v.value === view)!.label.toLowerCase()} picked out.`} />
        {view === 'blocks' ? <Key items={[[INK.data, 'message'], [INK.check, 'Reed–Solomon checks'], ['#6b7280', 'fixed patterns and settings']]} /> : <Key items={[[INK.picked, VIEWS.find((v) => v.value === view)!.label.toLowerCase()]]} />}
        {view === 'codeword' && (
          <p className="font-mono text-sm">squares {seen}, mask {flips} → byte <Ink c={isData ? INK.data : INK.check}>{word.toString(2).padStart(8, '0')}</Ink> = {word}</p>
        )}
      </Board>
      <DemoControls>
        <TextField label="Text to encode" value={text} onChange={setText} maxLength={200} mono={false} />
        <OptionGroup aria-label="Part to pick out" value={view} onValueChange={setView} options={VIEWS} />
        <OptionGroup aria-label="Protection level" value={level} onValueChange={setLevel} options={LEVELS.map((l) => ({ value: l, label: `Level ${l}` }))} />
        {view === 'codeword' && <LabeledSlider label="Codeword, in the order they are laid down" value={at + 1} min={1} max={code.codewords.length} onValueChange={(v) => setStep(v - 1)} />}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${code.size} × ${code.size}`} label={`squares: version ${code.version}`} />
          <DemoStat value={plan.dataTotal} label="bytes for the message" />
          <DemoStat value={checkTotal} label="bytes of checks" tone="amber" />
          <DemoStat value={plan.data.length} label={plan.data.length === 1 ? 'block' : 'separate blocks'} />
        </div>
        <DemoCallout>
          {{
            finder: 'Three identical squares in three corners. Any straight line through the middle of one crosses dark and light in the ratio 1 : 1 : 3 : 1 : 1, so a camera can spot them at any angle. The empty corner says which way up the code is.',
            timing: 'Two dotted lines join the finder squares. By counting their dots the reader learns how wide one square is and how many there are.',
            alignment: code.version === 1 ? 'A version 1 symbol is small enough to do without an alignment square. Type more text to make it grow.' : 'Smaller squares pin down the rest of the grid, so that a code on a curved bottle or seen at a slant can be straightened.',
            format: `Fifteen squares, written twice, say how to read everything else: this is level ${code.level} with mask ${code.mask}. Only 5 of the 15 bits are information. The other 10 are checks of their own, strong enough to repair 3 wrong bits.`,
            version: code.version >= 7 ? 'From version 7 upwards, two small patches state the size, with checks of their own.' : `This symbol is version ${code.version}. Only versions 7 and up spell out their size; a smaller one is measured by counting. Type more text to reach version 7.`,
            blocks: `The message fills ${plan.dataTotal} bytes, padding included, and ${checkTotal} more bytes are checks. ${plan.data.length > 1 ? `They are dealt into ${plan.data.length} separate Reed–Solomon blocks, a byte to each in turn, so that a stain is shared between them.` : 'One Reed–Solomon block covers everything.'} ${plan.data.length > 1 ? `Each block can repair ${plural(plan.repairs, 'wrong byte')}.` : `It can repair ${plural(plan.repairs, 'wrong byte')}.`}`,
            codeword: `Eight squares make one byte. This is ${isData ? 'message' : 'check'} byte ${isData ? here.index + 1 : here.index - plan.data[here.block] + 1} of block ${here.block + 1}. Move the slider and watch the bytes snake up and down the symbol, two columns at a time, starting at the bottom corner without a finder square.`,
          }[view]}
        </DemoCallout>
        <DemoNote>
          Encoded on this page from the rules of ISO/IEC 18004, for text up to version {MAX_VERSION} (57 × 57 squares). You can point a phone at it. It holds plain text, not a web address.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
