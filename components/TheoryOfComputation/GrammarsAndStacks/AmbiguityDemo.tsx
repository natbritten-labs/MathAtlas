'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { parseGrammar, parseTrees, type ParseTree } from '@/lib/computation/grammar';
import { evaluateTree, layoutTree } from '@/lib/computation/parse-tree';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { WordField } from '../shared/CodeField';
import { INK, seriesColour } from '../shared/palette';

/**
 * One expression, two grammars. The flat grammar E → E+E | E*E | digit gives 1+2*3 two parse
 * trees, and reading each tree as a calculation gives 7 and 9. The layered grammar (expressions
 * are sums of terms, terms are products of factors) gives every expression one tree, with *
 * binding tighter than +, the way compilers parse arithmetic.
 */

type GrammarId = 'flat' | 'layered';

const GRAMMARS: Record<GrammarId, { label: string; text: string }> = {
  flat: { label: 'E → E+E | E*E | digit', text: 'E -> E+E | E*E | (E) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9' },
  layered: { label: 'Sums of products', text: 'E -> E+T | T\nT -> T*F | F\nF -> (E) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9' },
};

const MAX_TREES = 6;
const MAX_LENGTH = 11;

function TreeView({ tree, colour, label }: { tree: ParseTree; colour: string; label: string }) {
  const layout = layoutTree(tree);
  const rowH = 38;
  return (
    <PixelSvg height={(layout.depth + 1) * rowH + 14} label={label}>
      {(w) => {
        const slot = (w - 16) / Math.max(1, layout.leaves);
        const X = (x: number) => 8 + slot * (x + 0.5);
        const Y = (d: number) => 16 + d * rowH;
        return (
          <>
            {layout.nodes.map((n, i) =>
              n.parent >= 0 ? <line key={`e${i}`} x1={X(layout.nodes[n.parent].x)} y1={Y(layout.nodes[n.parent].depth) + 8} x2={X(n.x)} y2={Y(n.depth) - 10} stroke={colour} strokeOpacity={0.55} strokeWidth={1.5} /> : null,
            )}
            {layout.nodes.map((n, i) => {
              const terminal = n.leaf && !/^[A-Z]$/.test(n.symbol);
              return (
                <text key={i} x={X(n.x)} y={Y(n.depth) + 5} textAnchor="middle" fontSize={terminal ? 15 : 13} fontWeight={terminal ? 700 : 400} fill={terminal ? INK.symbol : colour} fontFamily="ui-monospace, monospace">
                  {n.leaf && !terminal ? `${n.symbol}→ε` : n.symbol}
                </text>
              );
            })}
          </>
        );
      }}
    </PixelSvg>
  );
}

export function AmbiguityDemo() {
  const [gid, setGid] = useState<GrammarId>('flat');
  const [word, setWord] = useState('1+2*3');
  const g = useMemo(() => parseGrammar(GRAMMARS[gid].text), [gid]);
  const error = word.length > MAX_LENGTH ? `keep it to ${MAX_LENGTH} symbols` : /[^0-9+*()]/.test(word) ? 'use digits 1 to 9, +, * and brackets' : /0/.test(word) ? 'use digits 1 to 9' : null;
  const result = useMemo(() => (error ? null : parseTrees(g, word, MAX_TREES)), [g, word, error]);
  const trees = result?.trees ?? [];
  const values = trees.map(evaluateTree);
  const distinct = [...new Set(values)];

  let callout: React.ReactNode;
  if (!result) callout = 'Fix the expression to parse it.';
  else if (trees.length === 0) callout = `${word || 'The empty word'} is not an expression this grammar generates.`;
  else if (trees.length === 1) callout = `One parse tree, so one meaning: ${word} = ${values[0]}.${gid === 'layered' ? ' The layers force * to be done before +.' : ''}`;
  else
    callout = (
      <>
        {result.truncated ? `At least ${trees.length}` : trees.length} parse trees for the same string. Evaluated as calculations they give{' '}
        <strong>{distinct.join(', ')}</strong>
        {distinct.length < trees.length ? ' (some trees agree in value but still differ in structure)' : ''}. The grammar alone does not say which is meant: it is ambiguous.
      </>
    );

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2" style={{ background: INK.background }}>
        {trees.slice(0, 4).map((t, k) => (
          <div key={k} className="rounded border p-1" style={{ borderColor: `${seriesColour(k)}66` }}>
            <div className="px-1 text-xs" style={{ color: seriesColour(k) }}>
              Tree {k + 1}: value {values[k] ?? '?'}
            </div>
            <TreeView tree={t} colour={seriesColour(k)} label={`Parse tree ${k + 1} of ${word}, value ${values[k]}`} />
          </div>
        ))}
        {trees.length === 0 && <div className="h-24" />}
      </div>
      <DemoControls>
        <OptionGroup<GrammarId>
          aria-label="Grammar"
          value={gid}
          onValueChange={setGid}
          options={(Object.keys(GRAMMARS) as GrammarId[]).map((id) => ({ value: id, label: GRAMMARS[id].label }))}
        />
        <pre className="whitespace-pre-wrap rounded bg-muted/40 px-2 py-1 font-mono text-xs">{GRAMMARS[gid].text.replace(/ \| 4 \| 5 \| 6 \| 7 \| 8 \| 9/g, ' | … | 9')}</pre>
        <WordField label="Expression" value={word} onChange={(v) => setWord(v.replace(/\s/g, ''))} error={error} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={result ? `${trees.length}${result.truncated ? '+' : ''}` : '–'} label="parse trees" alarming={trees.length > 1} />
          <DemoStat value={distinct.length ? distinct.length : '–'} label="different values" />
          <DemoStat value={trees.length > 4 ? 4 : trees.length} label="trees drawn" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Try 1+2+3+4 with the flat grammar: five trees (the third Catalan number), all worth 10, since + is associative. Up to {MAX_TREES} trees are found and four drawn.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
