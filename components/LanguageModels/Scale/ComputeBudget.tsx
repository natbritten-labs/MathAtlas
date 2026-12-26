'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PUBLISHED } from '@/lib/language-models/costs';
import { LAWS, chinchillaLoss, optimalParameters } from '@/lib/language-models/scaling';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, tickText } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Models whose parameters and training tokens were both published. Chinchilla: Hoffmann and others (2022), table 1. */
const MODELS = [
  ...PUBLISHED.filter((p) => Number.isFinite(p.trainingTokens)).map((p) => ({ name: p.name, n: p.active ?? p.parameters, d: p.trainingTokens })),
  { name: 'Chinchilla', n: 70e9, d: 1.4e12 },
].sort((a, b) => a.n * a.d - b.n * b.d);

const big = (x: number) => (x >= 1e12 ? `${+(x / 1e12).toPrecision(3)} trillion` : x >= 1e9 ? `${+(x / 1e9).toPrecision(3)} billion` : x >= 1e6 ? `${+(x / 1e6).toPrecision(3)} million` : x.toPrecision(3));

/**
 * A fixed budget of arithmetic, C ≈ 6·N·D operations, can buy a big model trained briefly or a small one trained long.
 * The fitted law L(N, D) = E + A/N^α + B/D^β gives the loss of every split; its minimum is the compute-optimal size.
 */
export function ComputeBudget() {
  const [lawIndex, setLawIndex] = useState(0);
  const law = LAWS[lawIndex];
  const [logC, setLogC] = useState(23.5);
  const C = 10 ** logC;
  const best = optimalParameters(law, C);
  const [shift, setShift] = useState(0);
  const n = best * 10 ** shift;
  const d = C / (6 * n);
  const loss = chinchillaLoss(law, n, d);
  const bestLoss = chinchillaLoss(law, best, C / (6 * best));
  const ratio = (l: (typeof LAWS)[number]) => {
    const m = optimalParameters(l, C);
    return C / (6 * m) / m;
  };
  const match = MODELS.reduce((a, m) => (Math.abs(Math.log10(6 * m.n * m.d) - logC) < Math.abs(Math.log10(6 * a.n * a.d) - logC) ? m : a));

  return (
    <DemoFrame>
      <Board>
        <Caption>Predicted loss for every way of spending 10<sup>{logC.toFixed(1)}</sup> operations: more parameters means fewer training tokens. The cyan dot is the best split; yellow is yours.</Caption>
        <PixelSvg height={240} label={`With ${C.toExponential(1)} operations the best model has ${big(best)} parameters; yours has ${big(n)} and a predicted loss ${loss.toFixed(3)}.`}>
          {(w, h) => {
            const b = { left: 44, right: w - 12, top: 24, bottom: h - 32 };
            const lo = Math.log10(best) - 2;
            const hi = Math.log10(best) + 2;
            const x = linear(lo, hi, b.left, b.right);
            const ys = Array.from({ length: 81 }, (_, k) => lo + (4 * k) / 80).map((v) => [v, chinchillaLoss(law, 10 ** v, C / (6 * 10 ** v))] as const);
            const top = Math.max(...ys.map(([, l]) => l));
            const y = linear(bestLoss - 0.02, top, b.bottom, b.top);
            const t0 = Math.ceil(lo);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={Array.from({ length: Math.floor(hi) - t0 + 1 }, (_, k) => t0 + k)} yTicks={[bestLoss, (bestLoss + top) / 2, top].map((v) => +v.toFixed(2))} xLabel="parameters N (training tokens D = C ÷ 6N)" yLabel="predicted loss, nats per token" formatX={(v) => tickText(10 ** v)} />
                <path d={pathThrough(ys.map(([v, l]) => [x(v), y(l)]))} fill="none" stroke={INK.stream} strokeWidth={2.5} />
                <circle cx={x(Math.log10(best))} cy={y(bestLoss)} r={6} fill={INK.predict} />
                <circle cx={x(Math.log10(n))} cy={y(loss)} r={6} fill="none" stroke={INK.picked} strokeWidth={2.5} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.predict, 'compute-optimal'], [INK.picked, 'your split']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Fitted law" value={lawIndex} onValueChange={(v) => setLawIndex(v)} options={LAWS.map((l, i) => ({ value: i, label: l.name }))} />
        <LabeledSlider label="Training compute (power of ten, in operations)" value={logC} min={18} max={26} step={0.1} onValueChange={setLogC} displayValue={`10^${logC.toFixed(1)}`} />
        <LabeledSlider label="Your model size, relative to the best (power of ten)" value={shift} min={-1.5} max={1.5} step={0.1} onValueChange={setShift} displayValue={`× ${(10 ** shift).toPrecision(2)}`} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={big(best)} label="best number of parameters" tone="cyan" />
          <DemoStat value={big(C / (6 * best))} label="its training tokens" />
          <DemoStat value={(C / (6 * best) / best).toFixed(0)} label="tokens per parameter" />
        </div>
        <DemoCallout>
          {`${shift === 0 ? 'Your split is the best one.' : `Your model, ${big(n)} parameters trained on ${big(d)} tokens, is predicted to reach ${loss.toFixed(3)} nats per token, ${(loss - bestLoss).toFixed(3)} worse than the best split for the same cost.`} The published model closest to this budget${Math.abs(Math.log10((6 * match.n * match.d) / C)) > 1 ? ` (though it used ${6 * match.n * match.d > C ? 'over ten times more' : 'less than a tenth as much'})` : ''} is ${match.name}: ${big(match.n)}${match.name.includes('DeepSeek') ? ' active' : ''} parameters on ${big(match.d)} tokens, ${(match.d / match.n).toFixed(0)} tokens per parameter.${
            ` ${Math.round(ratio(law)) === Math.round(ratio(LAWS[1 - lawIndex])) ? "The two fits agree here" : "The two fits disagree"}: for this budget the ${law.name.split(' ')[0]} fit gives ${ratio(law).toFixed(0)} tokens per parameter, the ${LAWS[1 - lawIndex].name.split(' ')[0]} fit ${ratio(LAWS[1 - lawIndex]).toFixed(0)}.`
          }`}
        </DemoCallout>
        <DemoNote>
          The law was fitted to models trained on DeepMind’s MassiveText, so its numbers apply to that data only; its shape is what carries over. Many recent models are trained on far more tokens than compute-optimal on purpose: a
          smaller model costs less every time it is used, which can outweigh the extra training. The 6·N·D rule counts about two operations per parameter per token forward and four backward.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
