'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { noisyVoltages, sigmaFor } from '@/lib/codes/channel';
import { makeRng, randomBits, shuffle } from '@/lib/codes/random';
import { turboDecode, turboEncode } from '@/lib/codes/turbo';
import { Board, Caption, Key, Panels, PixelSvg, plural } from '../shared/Kit';
import { PaintGrid } from '../shared/PaintGrid';
import { INK } from '../shared/palette';

const COLS = 30;
const ROWS = 20;
const N = COLS * ROWS;
const TURNS = 16;

/** A turbo code: two weak decoders that see the message in different orders and exchange opinions. */
export function TwoDecoders() {
  const [energy, setEnergy] = useState(10);
  const [seed, setSeed] = useState(1);
  const [turn, setTurn] = useState(1);
  const { message, rounds } = useMemo(() => {
    const rng = makeRng(seed);
    const order = shuffle(N, rng);
    const bits = randomBits(N, rng);
    const word = turboEncode(bits, order);
    const sigma = sigmaFor(energy / 10, 1 / 3);
    const heard = (b: readonly number[]) => noisyVoltages(b, sigma, rng).map((v) => (2 * v) / sigma ** 2);
    const llr = { message: heard(word.message), first: heard(word.first), second: heard(word.second) };
    return { message: bits, rounds: [{ decoder: 0, opinion: llr.message }, ...turboDecode(llr, order, TURNS)] };
  }, [energy, seed]);
  const wrongAt = rounds.map((r) => r.opinion.filter((v, i) => (v < 0 ? 1 : 0) !== message[i]).length);
  const { opinion, decoder } = rounds[turn];
  const colour = useCallback((i: number) => {
    const strength = 0.2 + 0.8 * Math.min(1, Math.abs(opinion[i]) / 12);
    return (opinion[i] < 0 ? 1 : 0) === message[i] ? `rgba(56,189,248,${strength.toFixed(2)})` : INK.hit;
  }, [message, opinion]);
  const wrong = wrongAt[turn];
  const settled = wrongAt[TURNS];

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div className="space-y-2">
            <Caption>First picture: the {N} message bits. {turn === 0 ? 'Nobody has spoken yet.' : `Decoder ${decoder} has just spoken.`}</Caption>
            <PaintGrid cols={COLS} rows={ROWS} colour={colour} max={420} label={`${N} message bits, ${wrong} wrong.`} />
          </div>
          <div className="space-y-2">
            <Caption>Second picture: wrong bits after each turn</Caption>
            <PixelSvg height={(w) => Math.min(280, w * 0.66)} label={`Wrong bits by turn: ${wrongAt.join(', ')}.`}>
              {(w, h) => {
                const cell = w / (TURNS + 1);
                const most = Math.max(...wrongAt, 1);
                return wrongAt.map((v, r) => {
                  const bar = (v / most) * (h - 40);
                  return (
                    <g key={r} onClick={() => setTurn(r)} style={{ cursor: 'pointer' }}>
                      <rect x={r * cell} width={cell} y={0} height={h} fill="transparent" />
                      <rect x={r * cell + 1.5} width={cell - 3} y={h - 18 - bar} height={bar} fill={INK.hit} opacity={r <= turn ? 1 : 0.3} />
                      <text x={(r + 0.5) * cell} y={h - 23 - bar} textAnchor="middle" fontSize={11} fill={INK.text}>{v}</text>
                      <text x={(r + 0.5) * cell} y={h - 3} textAnchor="middle" fontSize={11} fontWeight={r === turn ? 700 : 400} fill={r === turn ? INK.picked : INK.dim}>{r === 0 ? '–' : r % 2 ? 1 : 2}</text>
                    </g>
                  );
                });
              }}
            </PixelSvg>
            <Caption>The number under each bar is the decoder that spoke.</Caption>
          </div>
        </Panels>
        <Key items={[[INK.data, 'right: the brighter, the more confident'], [INK.hit, 'wrong']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Turns taken" value={turn} displayValue={`${turn} of ${TURNS}`} min={0} max={TURNS} onValueChange={setTurn} />
          <LabeledSlider label="Energy per message bit against the noise" value={energy} displayValue={`${(energy / 10).toFixed(1)} dB`} min={-10} max={30} onValueChange={setEnergy} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={turn === TURNS} onClick={() => setTurn((t) => Math.min(TURNS, t + 1))}>{`Decoder ${turn % 2 ? 2 : 1} speaks`}</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New message and noise</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={wrongAt[0]} label="bits wrong before decoding" tone="rose" />
          <DemoStat value={wrongAt[1]} label="after one decoder working alone" tone="amber" />
          <DemoStat value={wrong} label={`after ${plural(turn, 'turn')}`} tone={wrong ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout tone={wrong === 0 ? 'emerald' : turn === TURNS ? 'rose' : undefined}>
          {turn === 0
            ? 'These are raw opinions from the noisy signal. Let the first decoder speak.'
            : wrong === 0 && turn === 1
              ? 'The first decoder has managed it alone. There is plenty of energy here; lower it to see why two are better than one.'
            : wrong === 0
              ? 'All 600 bits are right. Each decoder used a code far too weak to do this by itself. What helped was hearing a second opinion, formed from different neighbours.'
              : turn === TURNS
                ? `${plural(wrong, 'bit')} still wrong after ${TURNS} turns. ${energy < 5 ? 'With so little energy the two decoders have nothing useful to tell each other.' : 'An unlucky pattern has caught both decoders at once, and more turns seldom free them.'}`
                : `Decoder ${decoder} passes on only what is new, never what it was just told, or the two would talk each other into certainty. ${settled === 0 ? 'Keep going.' : 'More turns may or may not finish the job.'}`}
        </DemoCallout>
        <DemoNote>For each message bit three pulses are sent: the bit, a check from a four-state encoder, and a check from the same encoder reading the message shuffled. This is a much shorter and simpler code than the one published in 1993. At this rate the limit for the noise is about −0.5 dB.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
