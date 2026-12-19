'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { analogy } from '@/lib/machine-learning/embeddings';
import { pca, project } from '@/lib/machine-learning/pca';
import { PlaneView } from '../shared/PlaneView';
import { placeLabels } from '../shared/labels';
import { INK } from '../shared/palette';
import { GROUPS, corpus } from './corpus';

/**
 * "a is to b as c is to ?", answered by the word whose vector is nearest b − a + c (3CosAdd) in the
 * PPMI embeddings. The standard evaluation forbids the answer from being a, b or c; turn that off to
 * see what the arithmetic actually lands nearest.
 */

const PEOPLE = GROUPS[0].words;
const PRESETS: [string, string, string][] = [
  ['man', 'king', 'woman'],
  ['boy', 'prince', 'girl'],
  ['king', 'prince', 'queen'],
  ['prince', 'princess', 'boy'],
];

export function AnalogyDemo() {
  const { vocab, ppmi } = corpus();
  const [preset, setPreset] = useState(0);
  const [exclude, setExclude] = useState(true);
  const [a, b, c] = PRESETS[preset];
  const id = (w: string) => vocab.index.get(w)!;
  const results = analogy(ppmi, id(a), id(b), id(c), exclude, 5);
  const honest = analogy(ppmi, id(a), id(b), id(c), false, 1)[0];
  const answer = vocab.words[results[0].id];
  const basis = useMemo(() => pca(PEOPLE.map((w) => ppmi[vocab.index.get(w)!])), [ppmi, vocab]);
  const xy = (w: string) => project(basis, ppmi[id(w)], 2);
  const pts = PEOPLE.map((w) => ({ w, p: xy(w) }));
  const span = Math.max(1e-6, ...pts.flatMap((q) => q.p.map(Math.abs))) * 1.3;
  const [pa, pb, pc] = [xy(a), xy(b), xy(c)];
  const target = [pb[0] - pa[0] + pc[0], pb[1] - pa[1] + pc[1]];
  const roles: Record<string, string> = { [a]: 'a', [b]: 'b', [c]: 'c' };

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={{ x0: -span, x1: span, y0: -span, y1: span }}
          axes={false}
          maxSize={380}
          label="The eight people words in two dimensions, with the parallelogram b − a + c"
          points={pts.map((q) => ({ x: q.p[0], y: q.p[1], fill: q.w === answer ? INK.model : roles[q.w] ? INK.pick : GROUPS[0].colour, r: 5 }))}
        >
          {({ sx, sy }) => (
            <g fontSize={FONT.tick}>
              <polygon
                points={[pa, pb, target, pc].map((q) => `${sx(q[0])},${sy(q[1])}`).join(' ')}
                fill="rgba(253,224,71,0.06)"
                stroke={INK.pick}
                strokeDasharray="4 3"
              />
              <circle cx={sx(target[0])} cy={sy(target[1])} r={6} fill="none" stroke={INK.pick} strokeWidth={2} />
              <text x={sx(target[0]) + 8} y={sy(target[1]) - 8} fill={INK.pick}>
                b − a + c
              </text>
              {(() => {
                const text = (w: string) => (roles[w] ? `${w} (${roles[w]})` : w);
                const labels = placeLabels(
                  pts.map((q) => ({ x: sx(q.p[0]), y: sy(q.p[1]), text: text(q.w) })),
                  sx(span),
                  sy(-span),
                  FONT.tick,
                );
                return pts.map((q, i) => (
                  <g key={q.w}>
                    {labels[i].moved && <line x1={sx(q.p[0])} y1={sy(q.p[1])} x2={labels[i].x} y2={labels[i].y - FONT.tick / 2} stroke={INK.grid} />}
                    <text x={labels[i].x} y={labels[i].y} textAnchor={labels[i].anchor} fill={q.w === answer ? INK.model : INK.text}>
                      {text(q.w)}
                    </text>
                  </g>
                ));
              })()}
            </g>
          )}
        </PlaneView>
      </div>
      <DemoControls>
        <OptionGroup<number>
          aria-label="Analogy"
          value={preset}
          onValueChange={setPreset}
          options={PRESETS.map(([x, y, z], i) => ({ value: i, label: `${x} : ${y} :: ${z} : ?` }))}
        />
        <ToggleButton pressed={exclude} onPressedChange={setExclude}>
          Forbid the answer from being a, b or c
        </ToggleButton>
        <ol className="space-y-1 font-mono text-sm" style={{ color: INK.text }}>
          {results.map((r, i) => (
            <li key={r.id} style={{ color: i === 0 ? INK.model : undefined }}>
              {i + 1}. {vocab.words[r.id]} <span style={{ color: INK.dim }}>cosine {r.sim.toFixed(3)}</span>
            </li>
          ))}
        </ol>
        <DemoCallout>
          {exclude ? (
            <>
              With the inputs ruled out, the answer is &ldquo;{answer}&rdquo;. That is how analogy benchmarks are scored.{' '}
              {roles[vocab.words[honest.id]]
                ? `It hides something: without the rule, the nearest word to b − a + c is “${vocab.words[honest.id]}”, one of the inputs.`
                : 'Here the rule makes no difference: the nearest word is the same without it.'}
            </>
          ) : (
            <>
              With nothing ruled out, the nearest word to b − a + c is &ldquo;{answer}&rdquo;
              {roles[answer] ? `, which is input ${roles[answer]} itself. The offset b − a is small next to the vectors, so the sum stays close to c or b, and the famous results need the inputs excluded.` : '. Here the arithmetic works even without help.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          PPMI embeddings with 12 dimensions from the constructed corpus; the plot is a PCA of the eight people words only, so distances in it are approximate. Answers are chosen
          among all {vocab.words.length} words by cosine similarity to the unit vectors&apos; b − a + c.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
