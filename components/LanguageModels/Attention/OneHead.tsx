'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { STATS, Board, Caption, ModelGate, TextField, TokenStrip, plain, Settled } from '../shared/Kit';
import { INK, heat } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

interface HeadData {
  q: Float32Array;
  k: Float32Array;
  v: Float32Array;
  weights: Float32Array;
  headSize: number;
}

/**
 * One attention head's arithmetic, with the model's real numbers: the chosen token's query is compared with every
 * earlier token's key (a dot product, divided by the square root of the head size), the scores go through a softmax,
 * and the weights mix the earlier tokens' values.
 */
const START = '"Come in," said the old woman, "and sit down by the fire," said she.';
const isQuote = (s: string) => s.trim() === '"';

export function OneHead() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const L = lm.info?.config.layers ?? 4;
  const H = lm.info?.config.heads ?? 5;
  const [text, setText] = useState(START);
  const [layer, setLayer] = useState(2);
  const [head, setHead] = useState(3);
  const ids = useMemo(() => (tok ? tok.encode(text).slice(0, 64) : []), [tok, text]);
  const [query, setQuery] = useState<number | null>(null);
  useEffect(() => setQuery(null), [text]);
  // The first view asks from the quotation mark that ends the second speech; any other text starts from its last token.
  const closing = tok && text === START ? ids.findLastIndex((i) => isQuote(tok.text(i))) : -1;
  const qi = query !== null && query < ids.length ? query : closing >= 0 ? closing : ids.length - 1;
  const { result } = useJob<HeadData>(lm, ids.length ? { kind: 'head', ids, layer, head } : null, `${ids.join(',')}|${layer}|${head}`, 120);
  const T = ids.length;
  const rows = useMemo(() => {
    if (!result || result.weights.length !== T * T) return [];
    const hs = result.headSize;
    const out = [];
    for (let s = 0; s <= qi; s++) {
      let dot = 0;
      let vn = 0;
      for (let j = 0; j < hs; j++) {
        dot += result.q[qi * hs + j] * result.k[s * hs + j];
        vn += result.v[s * hs + j] ** 2;
      }
      out.push({ s, score: dot / Math.sqrt(hs), w: result.weights[qi * T + s], vn: Math.sqrt(vn) });
    }
    return out;
  }, [result, qi, T]);
  const best = rows.length ? rows.reduce((a, b) => (b.w > a.w ? b : a)) : null;
  const order = [...rows].sort((a, b) => b.w - a.w).slice(0, 6);
  const name = (s: number) => (tok ? `“${plain(tok.text(ids[s])).trim() || plain(tok.text(ids[s]))}”` : '');
  const behind = best ? qi - best.s : 0;

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>Tap a token to make it the one asking (outlined yellow). Shading shows how much attention this head gives each earlier token; later tokens are hidden from it.</Caption>
          {tok && (
            <TokenStrip
              tokens={ids.map((i) => tok.text(i))}
              picked={qi}
              onPick={setQuery}
              fill={(s) => (s > qi ? 'rgba(148,163,184,0.06)' : rows[s] ? heat(rows[s].w, 45) : undefined)}
              label="Your sentence; press a token to choose the query"
            />
          )}
          <Caption>The arithmetic for the six tokens with the most weight: score = query · key ÷ √{result?.headSize ?? 32}, then weight = e<sup>score</sup> ÷ (sum of e<sup>score</sup> over all {qi + 1} visible tokens).</Caption>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[300px] text-left font-mono text-xs" style={{ color: INK.text }}>
              <thead style={{ color: INK.dim }}>
                <tr>
                  <th className="py-1 pr-2 font-normal">key token</th>
                  <th className="py-1 pr-2 text-right font-normal">score</th>
                  <th className="py-1 pr-2 text-right font-normal">weight</th>
                  <th className="py-1 font-normal">share of the mix</th>
                </tr>
              </thead>
              <tbody>
                {order.map((r) => (
                  <tr key={r.s}>
                    <td className="py-0.5 pr-2">{name(r.s)} <span style={{ color: INK.dim }}>#{r.s + 1}</span></td>
                    <td className="py-0.5 pr-2 text-right tabular-nums">{r.score.toFixed(2)}</td>
                    <td className="py-0.5 pr-2 text-right tabular-nums" style={{ color: INK.attention }}>{(100 * r.w).toFixed(1)}%</td>
                    <td className="py-0.5">
                      <span className="inline-block h-2.5 rounded-sm align-middle" style={{ width: `${Math.max(1, 100 * r.w)}%`, maxWidth: 140, background: INK.attention }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Your sentence (up to 64 tokens; stays on this device)" value={text} onChange={setText} maxLength={300} mono={false} />
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Layer" value={layer} onValueChange={setLayer} options={Array.from({ length: L }, (_, i) => ({ value: i, label: `Layer ${i + 1}` }))} />
          <OptionGroup aria-label="Head" value={head} onValueChange={setHead} options={Array.from({ length: H }, (_, i) => ({ value: i, label: `Head ${i + 1}` }))} />
        </div>
        <Settled lm={lm} empty={!ids.length && 'Type a few words to begin.'}>
          <div className={STATS}>
            <DemoStat value={best ? name(best.s) : '–'} label="gets the most attention" tone="amber" />
            <DemoStat value={best ? `${(100 * best.w).toFixed(0)}%` : '–'} label="of the weight" />
            <DemoStat value={rows.length ? rows.length : '–'} label="tokens it can see" />
          </div>
          <DemoCallout>
            {!best
              ? 'Running the model…'
              : qi > best.s && isQuote(tok!.text(ids[qi])) && isQuote(tok!.text(ids[best.s]))
                ? `From a quotation mark, this head looks back ${behind} tokens to an earlier one, with ${(100 * best.w).toFixed(0)}% of its weight. Whether a speech is open decides what can come next, and this is one way to keep track. Nobody programmed it: training found it useful.`
              : best.s === 0 && qi > 0 && best.w < 0.4
                ? `This head spreads its attention over the text so far. The largest share, ${(100 * best.w).toFixed(0)}%, goes to the very first token, a common resting place when nothing stands out.`
                : best.s === 0 && qi > 0
                ? `This head puts ${(100 * best.w).toFixed(0)}% of its weight on the very first token. Heads often park attention there when nothing else is useful, a pattern researchers call an attention sink.`
                : behind === 1
                  ? `This head looks mostly one token back, at ${name(best.s)}: a previous-token head, which hands each position a copy of its neighbour. Other heads build on that.`
                  : behind === 0
                    ? `This head looks mostly at the token itself, keeping ${(100 * best.w).toFixed(0)}% of the weight there. ${qi === 0 ? 'The first token has nothing before it to look at; choose a later one.' : 'Choose a later token or another head to see it reach further back.'}`
                    : `From ${name(qi)}, this head looks back ${behind} tokens to ${name(best.s)}. The top score beat the others by enough that the softmax gives it ${(100 * best.w).toFixed(0)}% of the weight.`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Queries, keys and values are made from the token’s vector by three learned matrices, one set per head. The head then mixes the values of the tokens it attends to, in these proportions, and passes the result on.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
