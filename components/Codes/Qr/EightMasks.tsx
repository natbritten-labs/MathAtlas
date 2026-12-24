'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { encodeQr, layoutOf, maskBit } from '@/lib/codes/qr';
import { Board, Caption, Key, TextField } from '../shared/Kit';
import { INK } from '../shared/palette';
import { QrCanvas } from './QrCanvas';

type View = 'symbol' | 'pattern' | 'bare';

/** The same data under each of the eight masks, with the standard's penalty scores. */
export function EightMasks() {
  const [text, setText] = useState('0000000000000000000000000000000000000000');
  const [chosen, setChosen] = useState<number | null>(null);
  const [view, setView] = useState<View>('symbol');
  const codes = useMemo(() => Array.from({ length: 8 }, (_, mask) => encodeQr(text || ' ', { level: 'L', mask })), [text]);
  const best = useMemo(() => {
    const p = codes[0]?.penalties;
    return p ? p.reduce((b, x, i) => (x.total < p[b].total ? i : b), 0) : 0;
  }, [codes]);
  const mask = chosen ?? best;
  const code = codes[mask];
  const shown = useMemo(() => {
    if (!code) return [];
    const { part } = layoutOf(code.version);
    return code.modules.map((v, i) => {
      const flip = maskBit(mask, Math.floor(i / code.size), i % code.size) ? 1 : 0;
      return part[i] !== 'data' || view === 'symbol' ? v : view === 'pattern' ? flip : v ^ flip;
    });
  }, [code, mask, view]);
  const colour = useCallback((m: number, dark: boolean) => (view === 'pattern' && code && layoutOf(code.version).part[m] !== 'data' ? (dark ? '#9ca3af' : '#f3f4f6') : null), [code, view]);

  return (
    <DemoFrame>
      <Board>
        {!code ? <p>Too long for this demo. Shorten the text.</p> : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Caption>{{ symbol: `Finished symbol, mask ${mask}`, pattern: `Mask ${mask} on its own`, bare: 'The data before any mask' }[view]}</Caption>
              <QrCanvas modules={shown} size={code.size} colour={colour} label={`QR symbol with mask ${mask}, penalty ${code.penalties[mask].total}.`} max={300} />
            </div>
            <div className="space-y-1">
              <Caption>All eight, with their scores. Lower is better. Press one.</Caption>
              <div className="grid grid-cols-4 gap-2">
                {codes.map((c, i) => c && (
                  <button key={i} type="button" onClick={() => setChosen(i)} aria-pressed={i === mask} aria-label={`Mask ${i}, score ${c.penalties[i].total}${i === best ? ', the best' : ''}`} className="rounded p-1 focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ border: `2px solid ${i === mask ? INK.picked : 'transparent'}` }}>
                    <QrCanvas modules={c.modules} size={c.size} label={`Mask ${i}`} quiet={1} max={140} />
                    <span className="mt-1 block text-center font-mono text-xs" style={{ color: i === best ? INK.fixed : INK.text }}>{c.penalties[i].total}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        <Key items={[[INK.picked, 'chosen'], [INK.fixed, 'best score: the mask an encoder would use']]} />
      </Board>
      <DemoControls>
        <TextField label="Text" value={text} onChange={(t) => { setText(t); setChosen(null); }} maxLength={90} mono={false} />
        <OptionGroup aria-label="What to show" value={view} onValueChange={setView} options={[{ value: 'symbol', label: 'Finished symbol' }, { value: 'pattern', label: 'Mask alone' }, { value: 'bare', label: 'Without a mask' }]} />
        {code && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={code.penalties[mask].runs} label="for long runs of one colour" />
            <DemoStat value={code.penalties[mask].squares} label="for solid 2 × 2 blocks" />
            <DemoStat value={code.penalties[mask].lookalikes} label="for lookalikes of a finder square" />
            <DemoStat value={code.penalties[mask].balance} label="for uneven dark and light" />
          </div>
        )}
        <DemoCallout tone={mask === best ? 'emerald' : 'amber'}>
          {view === 'bare'
            ? 'Without a mask, repetitive data makes stripes and large blank areas, and a camera loses count of the squares in them.'
            : mask === best
              ? `Mask ${mask} scores lowest. An encoder draws all eight, scores them and keeps this one. The format squares record which was used, so the reader can undo it.`
              : `Mask ${mask} scores ${code?.penalties[mask].total}, against ${code?.penalties[best].total} for mask ${best}. It would still decode, but it is a little harder for a camera to read.`}
        </DemoCallout>
        <DemoNote>A mask flips a fixed pattern of squares. It adds no protection and hides nothing. Its only purpose is to make the symbol look evenly speckled whatever the data.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
