'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { Axes, Board, Caption, Key, PixelSvg, linear, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Llama 3 405B's training set, 15.6 trillion tokens (Meta, arXiv 2407.21783, July 2024): the starting point. */
const START_YEAR = 2024;
const START_TOKENS = 15.6e12;
/** Villalobos and others (ICML 2024): effective stock of public human text, 300 trillion tokens, 90% interval 100T–1000T. */
const STOCK = 300e12;
const STOCK_LO = 100e12;
const STOCK_HI = 1000e12;

const yearOf = (target: number, growth: number) => START_YEAR + Math.log(target / START_TOKENS) / Math.log(growth);
const trillions = (t: number) => `${Math.round(t / 1e12).toLocaleString('en-US')} trillion`;

/**
 * When would one training run need more text than people have published? Grow the largest training set from
 * Llama 3's 15.6 trillion tokens at a chosen rate until it meets Epoch's estimate of the stock, allowing each token to
 * be read several times.
 */
export function RunningOutOfText() {
  const [growth, setGrowth] = useState(2.5);
  const [epochs, setEpochs] = useState(1);
  const mid = yearOf(STOCK * epochs, growth);
  const early = yearOf(STOCK_LO * epochs, growth);
  const late = yearOf(STOCK_HI * epochs, growth);

  return (
    <DemoFrame>
      <Board>
        <Caption>The largest training set, growing from the 15.6 trillion tokens of Meta’s largest Llama 3 model in 2024, against the estimated stock of public human text (band: the 90% interval), on a scale where each step is ten times more.</Caption>
        <PixelSvg height={240} label={`At ${growth.toFixed(1)} times a year, training sets reach the central estimate of the stock around ${Math.floor(mid)}.`}>
          {(w, h) => {
            const bx = { left: 48, right: w - 20, top: 24, bottom: h - 32 };
            const x = linear(2020, 2040, bx.left, bx.right);
            const y = linear(11, 16, bx.bottom, bx.top);
            const lg = (t: number) => Math.max(11, Math.min(16, Math.log10(t)));
            const size = (yr: number) => START_TOKENS * growth ** (yr - START_YEAR);
            // Stop the line where it leaves the top of the chart rather than flattening it there.
            const top = START_YEAR + (16 - Math.log10(START_TOKENS)) / Math.log10(growth);
            const years = Array.from({ length: 81 }, (_, i) => 2020 + i / 4).filter((yr) => yr < top);
            const pts = [...years, Math.min(2040, top)].map((yr) => `${x(yr)},${y(lg(size(yr)))}`).join(' ');
            return (
              <>
                <Axes box={bx} x={x} y={y} xTicks={[2020, 2025, 2030, 2035, 2040]} yTicks={[11, 12, 13, 14, 15, 16]} yLabel="tokens" formatY={(v) => `10${superscript(v)}`} />
                <rect x={bx.left} width={bx.right - bx.left} y={y(lg(STOCK_HI * epochs))} height={Math.max(0, y(lg(STOCK_LO * epochs)) - y(lg(STOCK_HI * epochs)))} fill={INK.mlp} opacity={0.15} />
                <line x1={bx.left} x2={bx.right} y1={y(lg(STOCK * epochs))} y2={y(lg(STOCK * epochs))} stroke={INK.mlp} strokeWidth={2} />
                <polyline points={pts} fill="none" stroke={INK.token} strokeWidth={2.5} />
                <circle cx={x(START_YEAR)} cy={y(lg(START_TOKENS))} r={4} fill={INK.text} />
                {mid <= 2040 && <line x1={x(mid)} x2={x(mid)} y1={bx.top} y2={bx.bottom} stroke={INK.picked} strokeDasharray="4 3" />}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.token, 'largest training set'], [INK.mlp, epochs > 1 ? `stock of text, read ${epochs} times` : 'stock of public human text'], [INK.text, 'Llama 3, 2024'], [INK.picked, 'where they meet']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Growth of training sets per year" value={growth} min={1.2} max={4} step={0.1} onValueChange={setGrowth} displayValue={`${growth.toFixed(1)}×`} />
        <LabeledSlider label="Times each token may be read" value={epochs} min={1} max={4} step={1} onValueChange={setEpochs} />
        <DemoCallout>
          {`Growing ${growth.toFixed(1)} times a year, the largest training set reaches the central estimate of ${trillions(STOCK * epochs)} usable tokens around ${Math.floor(mid)}; anywhere from ${Math.floor(early)} to ${Math.floor(late)} across the estimate’s range. ${
            epochs > 1 ? `Reading every token ${epochs} times buys ${(mid - yearOf(STOCK, growth)).toFixed(1)} years.` : 'Allow each token to be read more than once and see how much time that buys.'
          } Doubling the stock would add only ${(Math.log(2) / Math.log(growth)).toFixed(1)} years: growth that multiplies every year uses up any fixed supply quickly.`}
        </DemoCallout>
        <DemoNote>
          Pablo Villalobos and colleagues at Epoch AI (2024) estimated the stock at about 300 trillion tokens of public human text (90% interval 100 to 1,000 trillion) and put full use between 2026 and 2032. Niklas Muennighoff and
          colleagues (2023) found that reading data up to four times is nearly as good as fresh data. The starting point is from Meta’s report on Llama 3 (2024). The growth rate is your assumption, not a measured one. Private data, other languages, images and video, and text written by models
          are all proposed ways past the limit; whether they work as well is open.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
