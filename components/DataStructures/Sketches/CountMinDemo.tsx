'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { CountMinSketch, countMinBound } from '@/lib/data-structures/sketches';
import { aliceFrequencies, aliceWords } from '@/lib/data-structures/trie';
import { INK } from '../shared/palette';

const SHOW = 10;

/** Count the words of Alice, chapter one, in a small grid of counters and compare with the truth. */
export function CountMinDemo() {
  const [widthStep, setWidthStep] = useState(2);
  const [depth, setDepth] = useState(3);
  const [text, setText] = useState('alice');
  const width = 32 * 2 ** widthStep;
  const freq = useMemo(() => aliceFrequencies(), []);
  const sketch = useMemo(() => {
    const s = new CountMinSketch(width, depth);
    for (const w of aliceWords()) s.add(w);
    return s;
  }, [width, depth]);
  const word = text.trim().toLowerCase().replace(/'/g, '’');
  const truth = freq.find((f) => f.word === word)?.count ?? 0;
  const columns = word ? Array.from({ length: depth }, (_, r) => sketch.column(word, r)) : [];
  const cells = columns.map((c, r) => sketch.table[r * width + c]);
  const estimate = word ? sketch.estimate(word) : 0;
  const bound = countMinBound(width, depth, sketch.total);
  const stats = useMemo(() => {
    const over = freq.map((f) => sketch.estimate(f.word) - f.count);
    return { exact: over.filter((o) => o === 0).length, within: over.filter((o) => o <= bound.overBy).length };
  }, [freq, sketch, bound.overBy]);
  const most = sketch.table.reduce((m, v) => Math.max(m, v), 1);
  const top = freq.slice(0, SHOW).map((f) => ({ ...f, estimate: sketch.estimate(f.word) }));
  const scale = Math.max(...top.map((t) => t.estimate));
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <PixelSvg height={26 + depth * 22} label={`The sketch: ${depth} rows of ${width} counters`}>
          {(w) => {
            const c = (w - 8) / width;
            return (
              <g>
                <text x={4} y={14} fontSize={FONT.label} fill={INK.text}>
                  {depth} rows of {width} counters
                </text>
                {Array.from(sketch.table, (v, i) => (
                  <rect key={i} x={4 + (i % width) * c} y={22 + Math.floor(i / width) * 22} width={Math.max(0.6, c - (c > 3 ? 0.6 : 0))} height={18} fill={v ? INK.item : INK.empty} opacity={v ? 0.2 + 0.8 * Math.sqrt(v / most) : 1} />
                ))}
                {columns.map((col, r) => (
                  <rect key={r} x={4 + col * c - 1.5} y={20 + r * 22} width={c + 3} height={22} fill={cells[r] === estimate ? INK.done : INK.current} stroke={INK.background} />
                ))}
              </g>
            );
          }}
        </PixelSvg>
        <PixelSvg height={24 + SHOW * 20} label={`True and estimated counts of the ${SHOW} most frequent words`}>
          {(w) => (
            <g>
              <text x={4} y={14} fontSize={FONT.label} fill={INK.text}>
                the {SHOW} most frequent words
              </text>
              {top.map((t, i) => {
                const y = 24 + i * 20;
                const X = (v: number) => (v / scale) * (w - 130);
                return (
                  <g key={t.word}>
                    <text x={52} y={y + 11} textAnchor="end" fontSize={11} fill={INK.text}>
                      {t.word}
                    </text>
                    <rect x={58} y={y} width={X(t.count)} height={14} fill={INK.data} />
                    <rect x={58 + X(t.count)} y={y} width={X(t.estimate - t.count)} height={14} fill={INK.wrong} />
                    <text x={w - 4} y={y + 11} textAnchor="end" fontSize={11} fill={INK.dim}>
                      {t.count}
                      {t.estimate > t.count ? ` + ${t.estimate - t.count}` : ''}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
        </PixelSvg>
      </div>
      <DemoControls>
        <TextField label="Word to count" value={text} onChange={setText} maxLength={30} />
        <LabeledSlider label="Counters per row" value={widthStep} min={0} max={4} displayValue={width} onValueChange={setWidthStep} />
        <LabeledSlider label="Rows, each with its own hash function" value={depth} min={1} max={6} onValueChange={setDepth} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={word ? estimate : '–'} label="estimated count" tone="emerald" />
          <DemoStat value={word ? truth : '–'} label="true count" tone="amber" />
          <DemoStat value={`${stats.exact} of ${freq.length}`} label="words counted exactly" />
        </div>
        <DemoCallout>
          {!word
            ? 'Type a word to count.'
            : `The counters for “${word}” read ${cells.join(', ')}, one in each row. Every one includes the true count and perhaps some other words, so the smallest, ${estimate}, is the best guess${estimate === truth ? ', and here it is exact' : `: too high by ${estimate - truth}`}. ${depth > 1 ? 'Another row gives another chance of a clean counter.' : 'With one row there is no second opinion. Add rows.'}`}
        </DemoCallout>
        <DemoNote>
          Amber: true counts among the {sketch.total.toLocaleString('en-US')} words of chapter one. Rose: overcount. The guarantee says an estimate is over by at most {bound.overBy.toFixed(0)} with probability at least {(bound.confidence * 100).toFixed(0)}%; here it holds for {stats.within} of {freq.length} words.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
