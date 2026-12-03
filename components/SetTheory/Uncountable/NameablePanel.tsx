'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { approxBig, coverLength, formatReal, stringsUpTo, unitFractions } from '@/lib/set-theory/diagonal';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Demo 3, fourth tab: nameable numbers. Every description of a number is a finite string over a
 * fixed alphabet (here 100 characters), so the descriptions can be listed: by length, then in
 * dictionary order. The counter shows how many strings of length at most L there are, exactly. The
 * picture shows what a list does to the line: cover the n-th listed number with an interval of length
 * ε/2ⁿ⁺¹, and however many are covered, the total length stays below ε. The fractions stand in for
 * the named numbers (they are named by short strings like "3/7").
 */

const ALPHABET = 100;
const H = 200;
const MARGIN = 24;
const COUNTS = [10, 100, 1000, 5000] as const;

export function NameablePanel() {
  const [len, setLen] = useState(10);
  const [epsExp, setEpsExp] = useState(-1); // ε = 10^epsExp
  const [count, setCount] = useState<(typeof COUNTS)[number]>(100);

  const strings = useMemo(() => stringsUpTo(len, ALPHABET), [len]);
  const fractions = useMemo(() => unitFractions(5000).map(([p, q]) => p / q), []);
  const eps = Math.pow(10, epsExp);
  const points = useMemo(() => fractions.slice(0, count), [fractions, count]);
  const covered = useMemo(() => coverLength(points, eps), [points, eps]);

  const ref = useCanvas(
    (ctx, width) => {
      const left = MARGIN;
      const right = width - MARGIN;
      const px = (v: number) => left + v * (right - left);
      const lineY = 120;

      ctx.strokeStyle = INK.b;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px(0), lineY);
      ctx.lineTo(px(1), lineY);
      ctx.stroke();
      label(ctx, '0', px(0), lineY + 20, INK.muted, 'center');
      label(ctx, '1', px(1), lineY + 20, INK.muted, 'center');

      // Covers, true to scale: most are far thinner than a pixel.
      points.forEach((x, n) => {
        const half = eps / Math.pow(2, n + 2);
        const a = px(Math.max(0, x - half));
        const b = px(Math.min(1, x + half));
        ctx.fillStyle = INK.resultSoft;
        ctx.fillRect(a, lineY - 30, b - a, 60);
        if (n < 400) disc(ctx, px(x), lineY, n < 30 ? 2.5 : 1.2, INK.result);
      });
      label(ctx, `${count} listed numbers, covered by intervals of total length ≤ ${formatReal(eps, Math.max(0, -epsExp))}`, px(0.5), 30, INK.text, 'center');
      label(ctx, `covered: ${formatReal(covered, 6)} of the length 1`, px(0.5), 50, INK.result, 'center');
    },
    [points, eps, covered, count, epsExp],
  );

  const digits = strings.toString().length;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="block w-full"
          style={{ height: H }}
          role="img"
          aria-label={`The line from 0 to 1 with the first ${count} fractions covered by intervals whose lengths add up to at most ${eps}; covered length ${covered.toFixed(6)}.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Longest description, in characters"
          value={len}
          min={1}
          max={1000}
          onValueChange={setLen}
          displayValue={String(len)}
        />
        <DemoCallout>
          {`There are ${approxBig(strings)} strings of at most ${len} characters over a ${ALPHABET}-character alphabet${
            digits > 30 ? ` (a number with ${digits} digits)` : ''
          }. Each names at most one number. However large L gets, the descriptions can be listed, shortest first, so the nameable numbers are countable, and the first demo shows the line is not: almost every real number has no finite description at all.`}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Total length allowed for the covers, ε"
            value={epsExp}
            min={-4}
            max={0}
            step={1}
            onValueChange={setEpsExp}
            displayValue={formatReal(eps, Math.max(0, -epsExp))}
          />
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">Listed numbers to cover</span>
            <OptionGroup
              aria-label="How many listed numbers to cover"
              options={COUNTS.map((c) => ({ value: c, label: String(c) }))}
              value={count}
              onValueChange={setCount}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={approxBig(strings)} label={`descriptions of ≤ ${len} characters`} />
          <DemoStat value={formatReal(covered, 6)} label="length covered by the list" />
          <DemoStat value={`≤ ${formatReal(eps, Math.max(0, -epsExp))}`} label="the cover lengths add up to at most" />
        </div>
        <Legend>
          <Key colour={INK.result}>listed numbers and their covers (true width)</Key>
          <Key colour={INK.b}>the line, of length 1</Key>
        </Legend>
        <DemoNote>
          Here the listed numbers are the fractions ½, ⅓, ⅔, ¼, … in order; the n-th gets a cover of length ε/2ⁿ⁺¹, and these lengths add up to at most ε. The same works
          for any list, including the list of every number with a finite description, so the nameable numbers take up no length at all. A “description” means a
          finite string in one fixed language.
        </DemoNote>
      </DemoControls>
    </>
  );
}
