'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ballSize, perfectKind, type PerfectKind } from '@/lib/codes/distance';
import { Board, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

const MAX_N = 95;
const MAX_T = 7;
const COLOUR: Record<PerfectKind, string> = { no: INK.panel, repetition: INK.data, Hamming: INK.check, Golay: INK.fixed, 'numbers only': INK.hit, 'one word': 'transparent' };
const JUMPS = [['7 bits, 1 flip', 7, 1], ['15 bits, 1 flip', 15, 1], ['23 bits, 3 flips', 23, 3], ['90 bits, 2 flips', 90, 2]] as const;

/** Where spheres could fill the whole space of words with nothing left over. */
export function PerfectMap() {
  const [n, setN] = useState(23);
  const [t, setT] = useState(3);
  const map = useMemo(() => Array.from({ length: MAX_T }, (_, j) => Array.from({ length: MAX_N }, (__, i) => perfectKind(i + 1, j + 1))), []);
  const kind = map[t - 1][n - 1];
  const ball = ballSize(n, t);
  const log = Math.log2(Number(ball));
  const whole = kind !== 'no';

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={MAX_T * 26 + 44} label={`Map of word lengths up to ${MAX_N} and repairable flips up to ${MAX_T}. You are at length ${n}, ${t} flips: ${kind}.`}>
          {(w) => {
            const left = 26;
            const cw = (w - left - 4) / MAX_N;
            const y = (j: number) => 6 + (MAX_T - 1 - j) * 26;
            return (
              <>
                {map.map((row, j) => (
                  <g key={j}>
                    <text x={left - 8} y={y(j) + 17} fontSize={11} textAnchor="end" fill={INK.dim}>{j + 1}</text>
                    {row.map((k, i) => {
                      const special = k !== 'no' && k !== 'one word';
                      return <rect key={i} x={left + i * cw - (special ? 1 : 0)} y={y(j)} width={special ? Math.max(cw, 5) : cw * 0.8} height={23} fill={COLOUR[k]} onClick={() => { setN(i + 1); setT(j + 1); }} style={{ cursor: 'pointer' }} />;
                    })}
                  </g>
                ))}
                <rect x={left + (n - 1) * cw - 3} y={y(t - 1) - 2} width={Math.max(cw, 5) + 4} height={27} fill="none" stroke={INK.picked} strokeWidth={2} pointerEvents="none" />
                {[1, 20, 40, 60, 80].map((v) => <text key={v} x={left + (v - 0.5) * cw} y={MAX_T * 26 + 20} fontSize={11} textAnchor="middle" fill={INK.dim}>{v}</text>)}
                <text x={w / 2} y={MAX_T * 26 + 37} fontSize={12} textAnchor="middle" fill={INK.text}>length of the word (up: flips to repair)</text>
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.panel, 'something is left over'], [INK.data, 'repetition'], [INK.check, 'Hamming'], [INK.fixed, 'Golay'], [INK.hit, 'the numbers fit, but no code exists']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Length of the word" value={n} min={1} max={MAX_N} onValueChange={setN} />
          <LabeledSlider label="Flips to repair" value={t} min={1} max={MAX_T} onValueChange={setT} />
        </div>
        <div className="flex flex-wrap gap-2">
          {JUMPS.map(([name, a, b]) => <ActionButton key={name} onClick={() => { setN(a); setT(b); }}>{name}</ActionButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={ball.toLocaleString('en-US')} label="words in each sphere" />
          <DemoStat value={whole ? `2^${Math.round(log)}` : `2^${log.toFixed(3)}`} label="the same, as a power of two" tone={whole ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={kind === 'no' ? undefined : kind === 'numbers only' ? 'rose' : 'emerald'}>
          {{
            no: `A sphere holds ${ball.toLocaleString('en-US')} words, which does not divide the 2^${n} words there are. Some words always fall between the spheres.`,
            repetition: `Say one bit ${n} times and take a vote. The two spheres of radius ${t} split all the words between them exactly.`,
            Hamming: `Hamming’s code of length ${n}. Each sphere holds ${ball} words: the codeword and its ${n} neighbours, and nothing is wasted.`,
            Golay: 'Marcel Golay noticed in 1949 that 1 + 23 + 253 + 1,771 = 2,048, a power of two, and then found the code to go with it. Voyager used its 24-bit extension to send colour pictures of Jupiter and Saturn.',
            'numbers only': `1 + 90 + 4,005 = 4,096, a power of two, so the spheres would fit. Golay spotted this too. Yet no such code exists: the arithmetic allows it and the geometry does not.`,
            'one word': `A sphere of radius ${t} already holds every word of length ${n}, so there is room for only one message.`,
          }[kind]}
        </DemoCallout>
        <DemoNote>Every square is computed exactly. A perfect code needs the sphere size to divide 2 to the power of the length, so it must itself be a power of two.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
