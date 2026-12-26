'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { insideQuotes, probeScores, type Probe } from '@/lib/language-models/probe';
import { Axes, Board, Caption, Key, ModelGate, PixelSvg, TextField, linear, plain, shown, useSeen, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { useSample } from '../shared/useSample';

interface ProbeResult {
  layers: { train: number; test: number; probe: Probe }[];
  trainCount: number;
  testCount: number;
}

const PASSAGES = 60;
const MAX_TOKENS = 96;

/**
 * Train a straight-line classifier on the story model's residual stream, layer by layer, to say whether each token
 * is inside a quotation, and test it on passages it never saw. Then point the probe at the reader's own text.
 */
export function LinearProbe() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const L = lm.info?.config.layers ?? 4;
  const d = lm.info?.config.width ?? 160;
  const sample = useSample();
  const [frame, seen] = useSeen();
  const [layer, setLayer] = useState(4);
  const [text, setText] = useState('The fox looked up and said, "I am so hungry today." The hen did not answer. "Go away," she said at last, and the fox went home.');

  // Passages with dialogue from the training sample: two in every three train the probe, the third tests it.
  const sets = useMemo(() => {
    if (!tok || !sample.text) return null;
    const paras = sample.text.split('\n').filter((p) => (p.match(/"/g) ?? []).length >= 2 && p.length > 150 && p.length < 600).slice(0, PASSAGES);
    const enc = paras.map((p) => tok.encode(p).slice(0, MAX_TOKENS));
    const lab = (ids: number[]) => insideQuotes(ids.map((i) => tok.text(i)));
    const train = enc.filter((_, i) => i % 3 !== 2);
    const test = enc.filter((_, i) => i % 3 === 2);
    return { train, test, trainLabels: train.map(lab), testLabels: test.map(lab) };
  }, [tok, sample.text]);
  const { result, busy, error } = useJob<ProbeResult>(lm, sets && seen ? { kind: 'probe', ...sets } : null, sets && seen ? `probe${sets.train.length}` : '', 50);

  const ids = useMemo(() => (tok ? tok.encode(text).slice(0, 128) : []), [tok, text]);
  const own = useJob<{ streams: Float32Array[] }>(lm, ids.length ? { kind: 'contextual', texts: [ids] } : null, ids.join(','), 150).result;
  const truth = useMemo(() => (tok ? insideQuotes(ids.map((i) => tok.text(i))) : []), [tok, ids]);
  const scores = useMemo(() => {
    if (!result || !own || own.streams[0].length !== (L + 1) * ids.length * d) return null;
    const T = ids.length;
    return probeScores(result.layers[layer].probe, own.streams[0].subarray(layer * T * d, (layer + 1) * T * d), d);
  }, [result, own, layer, ids.length, L, d]);
  let judged = 0;
  let right = 0;
  if (scores)
    truth.forEach((y, t) => {
      if (y === null) return;
      judged++;
      if (scores[t] > 0.5 === y) right++;
    });
  const stage = (l: number) => (l === 0 ? 'before any layer' : `after layer ${l}`);
  const best = result ? result.layers.reduce((b, r, l) => (r.test > result.layers[b].test ? l : b), 0) : 0;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the story model">
        <Board boardRef={frame}>
          <Caption>
            A probe for each stage of the stream, trained on {sets ? sets.train.length : 40} passages of dialogue and tested on {sets ? sets.test.length : 20} others. Scores are balanced, so guessing, or always answering “outside”, scores
            50%.
          </Caption>
          {sample.error || error ? (
            <p style={{ color: INK.loss }}>Could not train the probes: {sample.error ?? error}</p>
          ) : !result ? (
            <p className="flex min-h-40 items-center justify-center" style={{ color: INK.dim }} role="status">
              {busy || !sets ? 'Reading the passages and training five probes (a few seconds)…' : 'Waiting…'}
            </p>
          ) : (
            <PixelSvg height={200} label={`Probe accuracy on unseen passages rises from ${Math.round(100 * result.layers[0].test)}% before any layer to ${Math.round(100 * result.layers[L].test)}% after the last.`}>
              {(w, h) => {
                const bx = { left: 40, right: w - 8, top: 22, bottom: h - 30 };
                const x = linear(-0.5, L + 0.5, bx.left, bx.right);
                const y = linear(0.4, 1, bx.bottom, bx.top);
                const bw = Math.min(56, ((bx.right - bx.left) / (L + 1)) * 0.6);
                return (
                  <>
                    <Axes box={bx} x={x} y={y} xTicks={[]} yTicks={[0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]} yLabel="accuracy on unseen passages" formatY={(v) => `${Math.round(v * 100)}%`} />
                    <line x1={bx.left} x2={bx.right} y1={y(0.5)} y2={y(0.5)} stroke={INK.faint} strokeDasharray="4 3" />
                    {result.layers.map((r, l) => (
                      <g key={l} onClick={() => setLayer(l)} style={{ cursor: 'pointer' }}>
                        <rect x={x(l) - bw / 2} width={bw} y={y(Math.max(0.4, r.test))} height={Math.max(0, bx.bottom - y(Math.max(0.4, r.test)))} fill={l === layer ? INK.picked : INK.stream} opacity={0.9} />
                        <line x1={x(l) - bw / 2} x2={x(l) + bw / 2} y1={y(r.train)} y2={y(r.train)} stroke={INK.text} strokeWidth={1.5} />
                        <text x={x(l)} y={bx.bottom + 14} fontSize={11} fill={INK.dim} textAnchor="middle">
                          {l === 0 ? 'start' : `L${l}`}
                        </text>
                        <text x={x(l)} y={y(Math.max(0.4, r.test)) - 4} fontSize={11} fill={INK.text} textAnchor="middle">
                          {Math.round(100 * r.test)}%
                        </text>
                      </g>
                    ))}
                  </>
                );
              }}
            </PixelSvg>
          )}
          <Key items={[[INK.stream, 'tested on unseen passages'], [INK.text, 'on its own training passages'], [INK.picked, 'the stage applied to your text below']]} />
          <Caption>Your text, each token tinted by how sure the probe {stage(layer)} is that it lies inside a quotation. Underlined tokens really are inside one.</Caption>
          <p className="flex flex-wrap gap-y-1 font-mono text-xs leading-relaxed" aria-label="Your text, coloured by the probe">
            {ids.map((id, t) => {
              const p = scores ? scores[t] : 0;
              return (
                <span
                  key={t}
                  className="whitespace-pre rounded-sm"
                  title={truth[t] === null ? 'contains a quote mark: not judged' : `${Math.round(100 * p)}% inside`}
                  style={{ background: `rgba(167, 139, 250, ${(0.75 * p).toFixed(2)})`, textDecoration: truth[t] ? 'underline' : 'none', textUnderlineOffset: 3, color: truth[t] === null ? INK.dim : INK.text }}
                >
                  {shown(plain(tok?.text(id) ?? ''))}
                </span>
              );
            })}
          </p>
        </Board>
      </ModelGate>
      <DemoControls>
        <OptionGroup
          aria-label="Stage of the stream"
          value={layer}
          onValueChange={setLayer}
          options={Array.from({ length: L + 1 }, (_, l) => ({ value: l, label: l === 0 ? 'Start' : `Layer ${l}` }))}
        />
        <TextField label="Your text, with some quotation marks (stays on this device)" value={text} onChange={setText} maxLength={500} mono={false} />
        <Settled lm={lm}>
          <DemoCallout>
            {!result
              ? 'Training the probes…'
              : `Before any layer, where each vector holds only its own token and position, the probe scores ${Math.round(100 * result.layers[0].test)}%: some words, like “I” and “you”, are simply commoner in speech. ${
                  best === 0 ? 'Later stages do no better here.' : `It does best ${stage(best)}, at ${Math.round(100 * result.layers[best].test)}%: the layers have worked out from the quote marks earlier in the text whether a token is being spoken, and written that where a straight line can read it.`
                }${scores && judged ? ` On your text, the probe ${stage(layer)} is right about ${right} of the ${judged} tokens it can judge.` : ''}`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          A probe shows that information can be read from the stream, not that the model uses it: John Hewitt and Percy Liang (2019) showed that a flexible enough probe can learn almost anything itself, which is why this one is a
          straight line. Tokens that contain a quote mark are left out, since they are half in and half out. The passages come from the model’s training books; the score is on passages the probe, not the model, never saw.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
