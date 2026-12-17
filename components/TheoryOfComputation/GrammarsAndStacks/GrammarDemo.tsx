'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { GrammarError, cyk, generate, leftmostDerivation, parseGrammar, parseTrees, toCNF, type CnfGrammar, type Grammar } from '@/lib/computation/grammar';
import { CodeField, WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';

/**
 * Type a context-free grammar; the page lists the shortest words it generates, decides membership
 * of a word with the CYK algorithm on the grammar's Chomsky normal form (the triangular table is
 * shown: the cell for a stretch of the word lists the nonterminals that can produce it), and gives
 * a leftmost derivation from the grammar as written.
 */

const PRESETS: Record<string, { label: string; text: string; word: string }> = {
  anbn: { label: 'aⁿbⁿ', text: 'S -> aSb | ε', word: 'aaabbb' },
  brackets: { label: 'Brackets', text: 'S -> (S)S | ε', word: '(()())' },
  palindromes: { label: 'Palindromes', text: 'S -> aSa | bSb | a | b | ε', word: 'abbba' },
  arithmetic: { label: 'Arithmetic', text: 'E -> E+T | T\nT -> T*F | F\nF -> (E) | 1 | 2 | 3', word: '1+2*3' },
};

const MAX_WORD = 12;

function read(text: string): { g: Grammar | null; cnf: CnfGrammar | null; error: string | null } {
  let g: Grammar | null = null;
  try {
    g = parseGrammar(text);
    return { g, cnf: toCNF(g), error: null };
  } catch (e) {
    // A grammar too large to normalise still lists its words; only the CYK table is lost.
    if (e instanceof GrammarError) return { g, cnf: null, error: g ? e.message : `line ${e.line}: ${e.message}` };
    return { g, cnf: null, error: e instanceof Error ? e.message : 'could not read the grammar' };
  }
}

export function GrammarDemo() {
  const [preset, setPreset] = useState('anbn');
  const [text, setText] = useState(PRESETS.anbn.text);
  const [word, setWord] = useState(PRESETS.anbn.word);
  const { g, cnf, error } = useMemo(() => read(text), [text]);
  const words = useMemo(() => (g ? generate(g, 8, 24) : null), [g]);
  const badChar = g ? [...word].find((c) => !g.terminals.includes(c)) : undefined;
  const wordError = word.length > MAX_WORD ? `keep the word to ${MAX_WORD} symbols for the table` : null;
  const table = useMemo(() => (cnf && !wordError ? cyk(cnf, word) : null), [cnf, word, wordError]);
  const trees = useMemo(() => (g && table?.accepted ? parseTrees(g, word, 12) : null), [g, table, word]);
  const derivation = g && trees && trees.trees[0] ? leftmostDerivation(trees.trees[0], g) : null;
  const n = word.length;

  const choose = (id: string) => {
    setPreset(id);
    setText(PRESETS[id].text);
    setWord(PRESETS[id].word);
  };

  let callout: React.ReactNode;
  // The parse-tree search can stop at its work cap before finding any tree CYK says exists.
  const treeCount = trees ? (trees.trees.length === 0 ? null : `${trees.truncated ? 'at least ' : ''}${trees.trees.length}`) : null;
  if (!g || !table) callout = error ? 'Fix the grammar to parse with it.' : 'Shorten the word to fill the table.';
  else if (n === 0) callout = table.accepted ? 'The empty word is in the language: the start symbol can vanish.' : 'The empty word is not in the language.';
  else if (table.accepted)
    callout = (
      <>
        The top cell, for the whole word, contains the start symbol {g.start}: <strong style={{ color: INK.accept }}>{word} is in the language</strong>.{' '}
        {treeCount === null
          ? 'Listing its parse trees took too long, so the derivation is not shown.'
          : trees!.trees.length > 1
            ? `It has ${treeCount} different parse trees: the grammar is ambiguous.`
            : trees!.truncated
              ? 'The parse-tree search stopped at its cap after finding one tree.'
              : 'It has exactly one parse tree.'}
      </>
    );
  else
    callout = (
      <>
        The top cell does not contain {g.start}, so no derivation produces the whole word: <strong style={{ color: INK.reject }}>{word} is not in the language</strong>.
        {badChar !== undefined ? ` (“${badChar}” is not one of the grammar’s terminals.)` : ''}
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="text-xs" style={{ color: INK.dim }}>
          CYK table: row k is for stretches of k symbols; the cell in column i lists what can produce the k symbols starting at position i
        </div>
        {table && n > 0 ? (
          <div className="overflow-x-auto">
            <table className="border-separate font-mono text-xs" style={{ borderSpacing: 2 }} aria-label="CYK table">
              <tbody>
                {Array.from({ length: n }, (_, r) => {
                  const len = n - r;
                  return (
                    <tr key={len}>
                      <td className="pr-1 text-right" style={{ color: INK.dim }}>
                        {len}
                      </td>
                      {Array.from({ length: n }, (_, i) => {
                        if (i + len > n) return <td key={i} />;
                        const cell = table.table[len - 1][i];
                        const top = len === n;
                        const hasStart = cell.includes(g!.start);
                        return (
                          <td
                            key={i}
                            className="min-w-[2.6rem] px-1 py-0.5 text-center align-top"
                            style={{
                              background: cell.length ? 'rgba(45, 212, 191, 0.12)' : INK.panel,
                              color: top ? (hasStart ? INK.accept : INK.reject) : INK.text,
                              border: `1px solid ${top ? (hasStart ? INK.accept : INK.reject) : INK.grid}`,
                            }}
                          >
                            {cell.length ? cell.join(' ') : '·'}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
                <tr>
                  <td />
                  {[...word].map((c, i) => (
                    <td key={i} className="text-center text-sm" style={{ color: INK.symbol }}>
                      {c}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-10" />
        )}
        {derivation && (
          <div className="font-mono text-xs leading-relaxed" style={{ color: INK.text }} aria-label="Leftmost derivation">
            <span style={{ color: INK.dim }}>Leftmost derivation: </span>
            {derivation.map((f, i) => (
              <span key={i}>
                {i > 0 && <span style={{ color: INK.dim }}> ⇒ </span>}
                <span className="break-all">{f.join('') || 'ε'}</span>
              </span>
            ))}
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup<string> aria-label="Example grammar" value={preset} onValueChange={choose} options={Object.entries(PRESETS).map(([id, p]) => ({ value: id, label: p.label }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          <CodeField
            label="Grammar (capital letters are nonterminals; | separates alternatives)"
            value={text}
            onChange={(v) => {
              setText(v);
              setPreset('');
            }}
            error={error}
            rows={4}
          />
          <WordField label="Word to parse" value={word} onChange={(v) => setWord(v.replace(/\s/g, ''))} error={wordError} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={g ? g.productions.length : '–'} label="rules (alternatives)" />
          <DemoStat value={cnf ? cnf.binary.length + cnf.unit.length : '–'} label="rules in normal form" />
          <DemoStat value={table ? (table.accepted ? 'yes' : 'no') : '–'} label="in the language?" tone={table ? (table.accepted ? 'emerald' : 'rose') : undefined} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        {words && (
          <div className="text-xs text-muted-foreground">
            Shortest words generated{words.truncated ? ' (search capped)' : ''}:{' '}
            {words.words.length === 0
              ? 'none up to length 8'
              : words.words.map((w, i) => (
                  <span key={i} className="mr-1.5 inline-block font-mono" style={{ color: INK.accept }}>
                    {w === '' ? 'ε' : w}
                  </span>
                ))}
          </div>
        )}
        <DemoNote>
          CYK (Cocke, Younger, Kasami) works on the Chomsky normal form, where every rule is A → BC or A → a; the converter adds helper symbols such as Ta (for the terminal a) and X1.
          Words up to {MAX_WORD} symbols.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
