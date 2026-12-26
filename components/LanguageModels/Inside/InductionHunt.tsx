'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Axes, Board, Caption, Key, ModelGate, PixelSvg, linear, pathThrough, plain, bits } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

interface HeadsResult {
  ids: number[];
  n: number;
  shift: number;
  prev: Float32Array;
  induction: Float32Array;
  duplicate: Float32Array;
  first: number;
  second: number;
  firstOff: Float32Array;
  secondOff: Float32Array;
}
interface LogRow {
  step: number;
  firstCopy: number;
  secondCopy: number;
}

const GAP = 3;
const name = (k: number, H: number) => `layer ${Math.floor(k / H) + 1} head ${(k % H) + 1}`;

/**
 * The copying model reads random words, a short gap, then the same words again. Every head is scored for looking
 * at the previous token and for the induction pattern; switching heads off shows which ones the copying needs.
 */
export function InductionHunt() {
  const lm = useLM('copy');
  const tok = lm.tokenizer;
  const L = lm.info?.config.layers ?? 2;
  const H = lm.info?.config.heads ?? 4;
  const words = useMemo(() => (lm.info?.meta.words as number[] | undefined) ?? [], [lm.info]);
  const log = useMemo(() => (lm.info?.meta.log as LogRow[] | undefined) ?? [], [lm.info]);
  const [seed, setSeed] = useState(3);
  const [length, setLength] = useState(10);
  const [off, setOff] = useState<number[]>([]);
  const { run, gap } = useMemo(() => {
    const r = makeRandom(seed * 7919 + length);
    const pick = () => words[Math.floor(r() * words.length)];
    return { run: words.length ? Array.from({ length }, pick) : [], gap: words.length ? Array.from({ length: GAP }, pick) : [] };
  }, [seed, length, words]);
  const key = `${run.join(',')}|${gap.join(',')}`;
  const heads = useJob<HeadsResult>(lm, run.length ? { kind: 'heads', run, gap } : null, key, 60).result;
  const ids = heads?.ids ?? [];
  const offKey = [...off].sort((a, b) => a - b).join(',');
  const curveJob = useJob<{ losses: Float32Array }>(lm, ids.length ? { kind: 'losses', ids, ablate: off } : null, `${ids.join(',')}|${offKey}`, 60);
  const curve = curveJob.result;
  const base = useJob<{ losses: Float32Array }>(lm, ids.length ? { kind: 'losses', ids } : null, `base${ids.join(',')}`, 60).result;

  // The head whose removal hurts the repeat most, and the one whose removal hurts it least.
  const byHarm = heads ? Array.from({ length: L * H }, (_, k) => k).sort((a, b) => heads.secondOff[b] - heads.secondOff[a]) : [];
  const worst = byHarm[0] ?? -1;
  const harmless = byHarm[byHarm.length - 1] ?? -1;
  const n = heads?.n ?? length;
  const shift = heads?.shift ?? n + GAP;
  const mean = (ls: Float32Array | undefined, a: number, b: number) => {
    if (!ls) return NaN;
    let s = 0;
    for (let t = a; t < b; t++) s += ls[t];
    return s / (b - a);
  };
  const firstNow = mean(curve?.losses, 0, n - 1);
  const secondNow = mean(curve?.losses, shift, ids.length - 1);
  const blind = Math.log2(words.length || 64);
  const toggle = (k: number) => setOff((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]));
  const word = (id: number) => (tok ? plain(tok.text(id)).trim() : '');
  // When the repeat first became much easier than the first run during training.
  const learnt = log.find((row) => row.firstCopy - row.secondCopy > 0.5);

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the copying model">
        <Board>
          <Caption>
            Random words, {GAP} other words, then the same words again. Each bar is how surprised the model is by that word, in bits. Nothing predicts a random word the first time; the second time, a model that can copy should know.
          </Caption>
          <PixelSvg height={190} label={`Surprise at each word. First run about ${bits(firstNow).toFixed(1)} bits per word, repeat about ${bits(secondNow).toFixed(1)} bits.`}>
            {(w, h) => {
              const bx = { left: 36, right: w - 8, top: 22, bottom: h - 26 };
              const T = ids.length;
              const x = linear(0, Math.max(1, T), bx.left, bx.right);
              const y = linear(0, 8, bx.bottom, bx.top);
              const bw = Math.max(1, (bx.right - bx.left) / Math.max(1, T) - 2);
              return (
                <>
                  <Axes box={bx} x={x} y={y} xTicks={[]} yTicks={[0, 2, 4, 6, 8]} yLabel="surprise (bits)" />
                  <line x1={bx.left} x2={bx.right} y1={y(blind)} y2={y(blind)} stroke={INK.faint} strokeDasharray="4 3" />
                  {curve &&
                    ids.slice(1).map((_, t) => {
                      const v = Math.min(8, bits(curve.losses[t]));
                      const inRepeat = t + 1 > shift;
                      const inGap = t + 1 >= n && t + 1 <= shift;
                      const was = base ? Math.min(8, bits(base.losses[t])) : v;
                      return (
                        <g key={t}>
                          <rect x={x(t + 1) + 1} width={bw} y={y(v)} height={Math.max(0, bx.bottom - y(v))} fill={inRepeat ? INK.predict : inGap ? INK.faint : INK.token} opacity={0.85} />
                          {off.length > 0 && <line x1={x(t + 1) + 1} x2={x(t + 1) + 1 + bw} y1={y(was)} y2={y(was)} stroke={INK.text} strokeWidth={1.5} />}
                        </g>
                      );
                    })}
                  <text x={bx.right} y={bx.bottom + 16} fontSize={11} fill={INK.dim} textAnchor="end">
                    word in the sequence →
                  </text>
                </>
              );
            }}
          </PixelSvg>
          <p className="break-words font-mono text-[11px] leading-relaxed" style={{ color: INK.dim }}>
            <span style={{ color: INK.token }}>{run.slice(0, n).map(word).join(' ')}</span> <span>{gap.map(word).join(' ')}</span> <span style={{ color: INK.predict }}>{run.slice(0, n).map(word).join(' ')}</span>
          </p>
          <Key
            items={[
              [INK.token, 'first run'],
              [INK.faint, `the ${GAP} words between and the repeat’s first word; dashes: a blind guess (${blind.toFixed(0)} bits)`],
              [INK.predict, 'the repeat'],
              ...(off.length ? ([[INK.text, 'with every head on']] as const) : []),
            ]}
          />
          <Caption>Every attention head. Press one to switch it off; press again to switch it back on.</Caption>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${H}, minmax(0, 1fr))` }}>
            {Array.from({ length: L * H }, (_, k) => {
              const isOff = off.includes(k);
              const ind = heads?.induction[k] ?? 0;
              const prev = heads?.prev[k] ?? 0;
              const dup = heads?.duplicate[k] ?? 0;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggle(k)}
                  aria-pressed={isOff}
                  aria-label={`${name(k, H)}: ${Math.round(100 * prev)}% of its attention on the previous word, ${Math.round(100 * dup)}% on the earlier copy of the current word, ${Math.round(100 * ind)}% on the word after that copy. ${isOff ? 'Switched off; press to switch on.' : 'Press to switch off.'}`}
                  className="rounded border px-1.5 py-1 text-left text-[11px] leading-tight focus-visible:outline-2 focus-visible:outline-yellow-300"
                  style={{ borderColor: isOff ? INK.loss : INK.faint, background: isOff ? 'rgba(251,113,133,0.12)' : 'transparent', color: INK.text }}
                >
                  <span className="block font-semibold" style={{ color: isOff ? INK.loss : INK.dim }}>
                    L{Math.floor(k / H) + 1} H{(k % H) + 1}
                    {isOff ? ' · off' : ''}
                  </span>
                  {(
                    [
                      [prev, INK.attention],
                      [dup, INK.token],
                      [ind, INK.stream],
                    ] as const
                  ).map(([v, colour], j) => (
                    <span key={j} className="mt-1 block h-1.5 rounded-sm" style={{ background: INK.panel }}>
                      <span className="block h-1.5 rounded-sm" style={{ width: `${Math.round(100 * v)}%`, background: colour }} />
                    </span>
                  ))}
                </button>
              );
            })}
          </div>
          <Key items={[[INK.attention, 'attention on the word just before'], [INK.token, 'in the repeat: on the earlier copy of this word'], [INK.stream, 'in the repeat: on the word after that copy']]} />
          {log.length > 1 && (
            <>
              <Caption>The same test during training: surprise at the first run and at the repeat, every 50 steps.</Caption>
              <PixelSvg height={160} label={learnt ? `The repeat became easier than the first run at about step ${learnt.step}.` : 'Training history of the copying model.'}>
                {(w, h) => {
                  const bx = { left: 36, right: w - 14, top: 22, bottom: h - 34 };
                  const last = log[log.length - 1].step;
                  const x = linear(0, last, bx.left, bx.right);
                  const y = linear(0, 8, bx.bottom, bx.top);
                  return (
                    <>
                      <Axes box={bx} x={x} y={y} xTicks={[0, Math.round(last / 2), last]} yTicks={[0, 4, 8]} yLabel="surprise (bits)" xLabel="training step" />
                      <path d={pathThrough(log.map((r) => [x(r.step), y(Math.min(8, bits(r.firstCopy)))]))} fill="none" stroke={INK.token} strokeWidth={2} />
                      <path d={pathThrough(log.map((r) => [x(r.step), y(Math.min(8, bits(r.secondCopy)))]))} fill="none" stroke={INK.predict} strokeWidth={2} />
                      {learnt && <line x1={x(learnt.step)} x2={x(learnt.step)} y1={bx.top} y2={bx.bottom} stroke={INK.picked} strokeDasharray="4 3" />}
                    </>
                  );
                }}
              </PixelSvg>
            </>
          )}
        </Board>
      </ModelGate>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New random words</ActionButton>
          <ActionButton onClick={() => setOff([])} disabled={!off.length}>
            Switch every head back on
          </ActionButton>
          {heads && (
            <ActionButton onClick={() => setOff([worst])} disabled={off.length === 1 && off[0] === worst}>
              Switch off the head the repeat needs most
            </ActionButton>
          )}
        </div>
        <LabeledSlider label="Words in the run" value={length} min={6} max={16} step={1} onValueChange={setLength} />
        <DemoCallout>
          {curveJob.error
            ? `Could not score the heads: ${curveJob.error}`
            : !heads || !curve
            ? 'Scoring every head…'
            : `${off.length ? `With ${off.length === 1 ? name(off[0], H) : `${off.length} heads`} off, the` : 'With every head on, the'} model is ${bits(secondNow).toFixed(1)} bits surprised per word of the repeat, against ${bits(firstNow).toFixed(1)} on the first run (a blind guess is ${blind.toFixed(0)}). ${
                off.length === 0
                  ? `Switching off ${name(worst, H)} alone would raise the repeat to ${bits(heads.secondOff[worst]).toFixed(1)} bits; switching off ${name(harmless, H)} would leave it at ${bits(heads.secondOff[harmless]).toFixed(1)}. Try them.`
                  : secondNow - heads.second > 0.5 * Math.max(0.1, heads.first - heads.second)
                    ? `That undoes ${Math.min(100, Math.round((100 * (secondNow - heads.second)) / Math.max(1e-6, heads.first - heads.second)))}% of the repeat’s advantage${secondNow > heads.first + 0.2 ? ', and worse: the model now confidently expects the wrong words' : ''}, while the first run ${Math.abs(firstNow - heads.first) < 0.15 ? 'is barely affected' : `changes by ${firstNow >= heads.first ? '+' : '−'}${Math.abs(bits(firstNow - heads.first)).toFixed(1)} bits`}.`
                    : `The repeat stays ${secondNow - heads.second < 0.05 ? 'as easy as before' : 'much easier than the first run'}: ${off.length === 1 ? 'this head is' : 'these heads are'} not what the copying depends on.`
              }`}
        </DemoCallout>
        <DemoNote>
          The model has 2 layers of {H} heads and was trained for this page only on runs of 4 to 16 random words that repeat, so copying is the only thing it could learn{learnt ? `; the repeat pulled ahead of the first run at about step ${learnt.step} of ${log[log.length - 1].step}` : ''}. Catherine Olsson and colleagues at
          Anthropic (2022) found a pair in models trained on ordinary text: a previous-token head feeding an induction head that looks at the word after the earlier copy. This model found another route: its first-layer heads look
          straight at the earlier copy, and the second layer works from there. Switching heads off shows which ones it needs; the attention bars alone do not say how they combine. Switching a head off replaces its output with zeros.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
