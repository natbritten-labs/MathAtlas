'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { analyseLetters, describeSkeleton, type LetterAnalysis, type QStyle } from '@/lib/topology/letters';
import { INK, colourOf } from '../shared/palette';

/**
 * The capital letters sorted into homeomorphism classes. Each letter is a graph drawn in one stated
 * sans-serif style; the library smooths away every vertex of degree 2 and compares what is left by
 * graph isomorphism. The coarser sort by homotopy type only counts independent loops.
 */

type Mode = 'homeomorphism' | 'homotopy';

function strokePath(points: readonly (readonly [number, number])[]): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
}

function LetterGlyph({ a, colour, showSkeleton, size }: { a: LetterAnalysis; colour: string; showSkeleton: boolean; size: 'small' | 'large' }) {
  const width = size === 'large' ? 0.32 : 0.5;
  return (
    <g>
      {a.drawing.strokes.map((s, i) => (
        <path key={i} d={strokePath(s)} fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {showSkeleton &&
        a.skeleton.vertices.map((v, i) => {
          const [x, y] = a.graph.points[v];
          const deg = a.skeleton.degrees[i];
          const fill = deg === 1 ? INK.text : deg === 2 ? INK.path : INK.highlight;
          return (
            <g key={v}>
              <circle cx={x} cy={y} r={size === 'large' ? 0.26 : 0.38} fill={fill} stroke={INK.background} strokeWidth={0.08} />
              {size === 'large' && deg !== 1 && (
                <text x={x + 0.38} y={y - 0.32} fontSize={0.6} fill={fill}>
                  {deg === 2 ? 'circle' : deg}
                </text>
              )}
            </g>
          );
        })}
    </g>
  );
}

export function LetterSort() {
  const [mode, setMode] = useState<Mode>('homeomorphism');
  const [q, setQ] = useState<QStyle>('touching');
  const [selected, setSelected] = useState('A');
  const letters = useMemo(() => analyseLetters(q), [q]);

  const classes = useMemo(() => {
    const key = (a: LetterAnalysis) => (mode === 'homeomorphism' ? a.form : String(a.loops));
    const groups = new Map<string, LetterAnalysis[]>();
    for (const a of letters) {
      const k = key(a);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(a);
    }
    return [...groups.values()].sort((x, y) => y.length - x.length || x[0].letter.localeCompare(y[0].letter));
  }, [letters, mode]);

  const classOf = new Map<string, number>();
  classes.forEach((c, i) => c.forEach((a) => classOf.set(a.letter, i)));
  const current = letters.find((a) => a.letter === selected) ?? letters[0];
  const currentClass = classes[classOf.get(current.letter) ?? 0];
  const partners = currentClass.filter((a) => a.letter !== current.letter).map((a) => a.letter);
  const singletons = classes.filter((c) => c.length === 1).length;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_15rem]">
        <div className="space-y-3 p-3" style={{ background: INK.background }}>
          <div className="grid grid-cols-7 gap-1 sm:grid-cols-9 md:grid-cols-13">
            {letters.map((a) => {
              const k = classOf.get(a.letter) ?? 0;
              const on = a.letter === current.letter;
              return (
                <button
                  key={a.letter}
                  type="button"
                  onClick={() => setSelected(a.letter)}
                  aria-label={`Letter ${a.letter}`}
                  aria-pressed={on}
                  className="rounded-md p-1 transition-colors"
                  style={{ background: on ? INK.panel : 'transparent', outline: on ? `1px solid ${colourOf(k)}` : 'none' }}
                >
                  <svg viewBox="-0.8 -0.8 5.9 8" width="100%" role="img" aria-label={`${a.letter}, class ${k + 1}`}>
                    <LetterGlyph a={a} colour={colourOf(k)} showSkeleton={false} size="small" />
                  </svg>
                </button>
              );
            })}
          </div>
          <ul className="space-y-1 text-xs" style={{ color: INK.text }}>
            {classes.map((c, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-mono text-sm font-bold" style={{ color: colourOf(i) }}>
                  {c.map((a) => a.letter).join(' ')}
                </span>
                <span style={{ color: INK.dim }}>
                  {mode === 'homeomorphism' ? describeSkeleton(c[0]) : c[0].loops === 0 ? 'no holes: shrinks to a point' : c[0].loops === 1 ? 'one hole: shrinks to a circle' : `${c[0].loops} holes: shrinks to ${c[0].loops} circles joined at a point`}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-3 p-4">
          <svg viewBox="-1 -1 6.5 8.6" width="100%" style={{ background: INK.background, maxHeight: 220 }} className="rounded" role="img" aria-label={`The letter ${current.letter} with its skeleton: ${describeSkeleton(current)}`}>
            <LetterGlyph a={current} colour={colourOf(classOf.get(current.letter) ?? 0)} showSkeleton size="large" />
          </svg>
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={current.ends} label="Free ends" />
            <DemoStat value={current.junctions} label="Junctions" />
            <DemoStat value={current.loops} label="Independent loops" />
            <DemoStat value={classes.length} label={mode === 'homeomorphism' ? 'Classes up to homeomorphism' : 'Classes up to homotopy'} />
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup
            aria-label="Sort by"
            options={[
              { value: 'homeomorphism', label: 'Up to homeomorphism' },
              { value: 'homotopy', label: 'Up to homotopy (holes)' },
            ]}
            value={mode}
            onValueChange={setMode}
          />
          <OptionGroup
            aria-label="Style of Q"
            options={[
              { value: 'touching', label: 'Q’s tail touches the ring' },
              { value: 'crossing', label: 'Q’s tail crosses it' },
            ]}
            value={q}
            onValueChange={setQ}
          />
        </div>
        <DemoCallout>
          {mode === 'homeomorphism' ? (
            <>
              <strong>{current.letter}</strong> is {describeSkeleton(current)}.{' '}
              {partners.length ? (
                <>
                  It is homeomorphic to {partners.join(', ')}: after smoothing the corners and curves, their skeletons match point for point.
                </>
              ) : (
                <>No other capital has the same skeleton, so {current.letter} is alone in its class.</>
              )}{' '}
              {current.letter === 'Q'
                ? q === 'touching'
                  ? 'With the tail only touching the ring, Q is a circle with one whisker, like P. Switch the style of Q and it separates.'
                  : 'With the tail crossing the ring, four strands meet where it crosses, and no other letter has that. The font decides.'
                : current.letter === 'K'
                  ? 'Here K’s arms meet the stem at one point, so four strands meet, as in X. In fonts where the lower arm branches off the upper one, K joins E, F, T and Y instead.'
                  : `The alphabet falls into ${classes.length} classes, ${singletons} of them a single letter.`}
            </>
          ) : (
            <>
              Up to homotopy only the holes count, because a homotopy may shrink whiskers and arcs to a point. {current.letter} has{' '}
              {current.loops === 0 ? 'no holes' : current.loops === 1 ? 'one hole' : `${current.loops} holes`}, so it sits with {partners.length ? partners.join(', ') : 'no other letter'}. The
              alphabet falls into just {classes.length} classes.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The style: a plain sans-serif with strokes of zero width, no serifs, K’s arms meeting the stem at one point, R’s leg leaving the bowl just right of the stem,
          and the two bowls of B meeting the stem at one point. Click a letter to see its skeleton: white dots are free ends, yellow dots junctions with the number of
          strands meeting there.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
