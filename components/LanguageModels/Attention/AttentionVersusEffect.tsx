'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { rankCorrelation } from '@/lib/language-models/heads';
import { softmax } from '@/lib/language-models/model';
import { topIndices } from '@/lib/language-models/sampling';
import { STATS, Axes, Board, Caption, Key, ModelGate, PixelSvg, TextField, TokenStrip, linear, plain, probText, Settled } from '../shared/Kit';
import { INK, heat } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

/**
 * Do attention weights show what the model used? For the prediction after the last token, compare how much attention
 * each earlier token received (averaged over all heads and layers) with how much the prediction actually changes when
 * that token is left out (Kullback–Leibler divergence, in bits).
 */
export function AttentionVersusEffect() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [text, setText] = useState('The queen looked into her magic mirror and asked who was the fairest of them');
  const ids = useMemo(() => (tok ? tok.encode(text).slice(-40) : []), [tok, text]);
  const key = ids.join(',');
  const { result } = useJob<{ effect: Float32Array; attention: Float32Array }>(lm, ids.length > 2 ? { kind: 'occlusion', ids } : null, key, 200);
  const { result: next } = useJob<{ logits: Float32Array }>(lm, ids.length ? { kind: 'next', ids } : null, key, 200);
  const ok = result && result.effect.length === ids.length - 1;
  const p = useMemo(() => (next ? softmax(next.logits) : null), [next]);
  const top = p ? topIndices(p, 1)[0] : -1;
  const rho = ok ? rankCorrelation(result.attention, result.effect) : NaN;
  const maxE = ok ? Math.max(1e-3, ...result.effect) : 1;
  const maxA = ok ? Math.max(1e-3, ...result.attention) : 1;
  const mostAtt = ok ? result.attention.indexOf(Math.max(...result.attention)) : -1;
  const mostEff = ok ? result.effect.indexOf(Math.max(...result.effect)) : -1;
  const name = (s: number) => (tok && s >= 0 ? `“${plain(tok.text(ids[s])).trim() || plain(tok.text(ids[s]))}”` : '');
  const [hover, setHover] = useState<number | null>(null);

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>
            The model’s guess after your text: <span style={{ color: INK.predict }}>{tok && top >= 0 ? `“${plain(tok.text(top))}” (${probText(p![top])})` : '…'}</span>. Each token is shaded by how much the guess changes without it.
          </Caption>
          {tok && <TokenStrip tokens={ids.map((i) => tok.text(i))} fill={(s) => (ok && s < ids.length - 1 ? heat(Math.sqrt(result.effect[s] / maxE), 350) : undefined)} picked={hover} onPick={setHover} label="Your text, shaded by the effect of leaving each token out" size="sm" />}
          <PixelSvg height={240} label={`Rank correlation between attention and effect: ${Number.isFinite(rho) ? rho.toFixed(2) : 'not yet measured'}.`}>
            {(w, h) => {
              const b = { left: 46, right: w - 14, top: 26, bottom: h - 34 };
              const x = linear(0, maxA * 1.05, b.left, b.right);
              const y = linear(0, maxE * 1.05, b.bottom, b.top);
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={[0, maxA / 2, maxA].map((v) => +v.toFixed(2))} yTicks={[0, maxE / 2, maxE].map((v) => +v.toFixed(1))} xLabel="attention from the last token (mean over heads)" yLabel="change in the guess, bits" formatX={(v) => `${Math.round(100 * v)}%`} />
                  {ok &&
                    Array.from(result.effect, (e, s) => (
                      <g key={s}>
                        <circle cx={x(result.attention[s])} cy={y(e)} r={s === hover ? 7 : 5} fill={s === hover ? INK.picked : s === 0 ? INK.attention : INK.loss} opacity={0.85} />
                        {(s === mostAtt || s === mostEff || s === hover) && (
                          <text x={Math.min(b.right - 50, x(result.attention[s]) + 8)} y={y(e) - 6} fontSize={12} fill={INK.text}>{name(s)}</text>
                        )}
                      </g>
                    ))}
                </>
              );
            }}
          </PixelSvg>
          <Key items={[[INK.loss, 'an earlier token'], [INK.attention, 'the first token'], [INK.picked, 'the token you tapped']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Your text (the last 40 tokens are used; stays on this device)" value={text} onChange={setText} maxLength={300} mono={false} />
        <Settled lm={lm} empty={ids.length < 3 && 'Type a sentence of a few words to begin.'}>
          <div className={STATS}>
            <DemoStat value={ok ? name(mostAtt) : '–'} label="most attended" tone="amber" />
            <DemoStat value={ok ? name(mostEff) : '–'} label="most effect when left out" tone="rose" />
            <DemoStat value={Number.isFinite(rho) ? rho.toFixed(2) : '–'} label="rank correlation" />
          </div>
          <DemoCallout>
            {!ok
              ? 'Leaving out each token in turn and running the model again…'
              : mostAtt === mostEff
                ? `Here attention and effect agree on the top token, ${name(mostEff)}, and their rank correlation is ${rho.toFixed(2)}. Try other sentences: they often disagree.`
                : result.effect[mostEff] < 1.5 * result.effect[mostAtt]
                  ? `The most attended token, ${name(mostAtt)}, matters nearly as much as any: leaving it out changes the guess by ${result.effect[mostAtt].toFixed(2)} bits, against ${result.effect[mostEff].toFixed(2)} for ${name(mostEff)}. Try other sentences: attention and effect often disagree more than this.`
                  : `The most attended token is ${name(mostAtt)}, but leaving out ${name(mostEff)} changes the guess most (${result.effect[mostEff].toFixed(2)} bits against ${result.effect[mostAtt].toFixed(2)}). Attention weights say where information was read from, not how much it mattered.`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Leaving a token out also shifts the positions of those after it, which is part of its effect. Sarthak Jain and Byron Wallace argued in 2019 that attention weights often fail to identify the inputs that matter; Sarah Wiegreffe and
          Yuval Pinter replied the same year that it depends on what is meant by explanation. Both sides agree that weights alone are not a measurement of influence.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
