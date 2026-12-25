'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { parseExpr } from '@/lib/proof-assistants/parser';
import { RECURSIONS, type Trial, tryMeasure } from '@/lib/proof-assistants/recursion';
import { Board, Box, Code, Key, PixelSvg, Stat, Stats, TextField } from '../shared/Kit';
import { INK } from '../shared/palette';

const TONES = { ends: INK.known, down: INK.good, bad: INK.bad };

export function GoingDown() {
  const [id, setId] = useState('gcd');
  const [text, setText] = useState('a');
  const r = RECURSIONS.find((x) => x.id === id)!;
  const two = r.args.length === 2;
  const limit = two ? 23 : 99;
  const seen = useMemo((): { trial?: Trial; error?: string } => {
    try {
      return { trial: tryMeasure(r, parseExpr(text), limit) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, [r, text, limit]);
  const t = seen.trial;
  const cols = two ? limit + 1 : 20;
  const rows = two ? limit + 1 : 5;
  const call = (xs: readonly number[]) => `${r.name} ${xs.join(' ')}`;
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.type} title="A function that calls itself"><Code text={r.text} /></Box>
        {t && (
          <PixelSvg height={(w) => Math.min(two ? 300 : 110, (w / cols) * rows) + (two ? 34 : 4)} label={`${t.calls} calls tested. ${t.bad ? 'Some do not go down.' : 'All go down.'}`}>
            {(w, h) => {
              const top = two ? 18 : 0;
              const s = Math.min(w / cols, (h - (two ? 34 : 4)) / rows);
              const left = (w - s * cols) / 2;
              return (
                <>
                  {two && <text x={left} y={12} fontSize={12} fill={INK.dim}>a goes down the page, b goes across</text>}
                  {t.grid.map((g, i) => {
                    const [row, col] = [Math.floor(i / cols), i % cols];
                    return (
                      <g key={i}>
                        <rect x={left + col * s} y={top + row * s} width={s - 1} height={s - 1} fill={TONES[g]} opacity={g === 'ends' ? 0.45 : 0.85} />
                        {!two && s >= 14 && <text x={left + (col + 0.5) * s - 0.5} y={top + (row + 0.5) * s + 3.5} fontSize={Math.min(11, s * 0.7)} textAnchor="middle" fill={INK.background}>{i}</text>}
                      </g>
                    );
                  })}
                  {two && [0, 10, 20].map((v) => <text key={v} x={left + (v + 0.5) * s} y={top + rows * s + 13} fontSize={11} textAnchor="middle" fill={INK.dim}>{v}</text>)}
                </>
              );
            }}
          </PixelSvg>
        )}
        <Key items={[[INK.good, 'the measure goes down'], [INK.bad, 'it does not'], [INK.known, 'stops here, no call']]} />
        {t && <Stats><Stat value={t.calls} label="calls tested" /><Stat value={t.grid.filter((g) => g === 'bad').length} label="where the measure fails" tone={t.bad ? INK.bad : INK.good} /></Stats>}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Function" options={RECURSIONS.map((x) => ({ value: x.id, label: x.name }))} value={id} onValueChange={(v) => { setId(v); setText(RECURSIONS.find((x) => x.id === v)!.first); }} />
        <TextField label={`Measure: a number worked out from ${r.args.join(' and ')}, with + - * / %`} value={text} onChange={setText} maxLength={40} error={seen.error} />
        {r.works && <ActionButton onClick={() => setText(r.works!)}>Show one that works</ActionButton>}
        <DemoCallout tone={!t || t.bad ? 'rose' : 'emerald'}>
          {!t ? 'This is not a number that can be worked out.'
            : t.bad ? `Not a measure. ${call(t.bad.from)} calls ${call(t.bad.to)}, and the value goes from ${t.bad.before} to ${t.bad.after}. ${r.works ? 'Look for something that always gets smaller.' : r.note}`
              : `It goes down at every call tested. ${text.replace(/\s/g, '') === (r.works ?? '').replace(/\s/g, '') ? `${r.note} ` : ''}A natural number cannot go down for ever, so if this holds at every call, the function always stops.`}
        </DemoCallout>
        <DemoNote>This page tests calls {two ? `with a and b up to ${limit}` : `for n up to ${limit}`}. A proof assistant wants a proof for all of them, and then it accepts the function. Subtraction here stops at 0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
