'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { parseTagRules, runCyclicTag, runTag } from '@/lib/computation/tag';
import { CodeField, WordField } from '../shared/CodeField';
import { INK, seriesColour } from '../shared/palette';

/**
 * Tag systems and cyclic tag systems, run to a step cap. Each row of the picture is the word at
 * one step, left-aligned, time running down: symbols leave from the left and productions join on
 * the right. Post's 3-tag system a → aa, b → bbab is the first preset.
 */

const MAX_STEPS = 3000;
const MAX_ROWS = 600;
const MAX_COLS = 400;

const POST_STARTS = [
  { value: 'babbaabbbaab', label: 'babbaabbbaab' },
  { value: 'baabaa', label: 'baabaa' },
  { value: 'abb', label: 'abb' },
];

/** Columns of the word picture: as wide as the longest word shown (it was once the shortest), at most MAX_COLS. */
export const pictureColumns = (words: readonly string[]) => Math.max(1, Math.min(MAX_COLS, Math.max(0, ...words.map((w) => w.length))));

function WordPicture({ words, alphabet, label }: { words: string[]; alphabet: string[]; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = words.slice(0, MAX_ROWS);
  const cols = pictureColumns(shown);
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx) return;
    c.width = cols;
    c.height = shown.length;
    ctx.fillStyle = INK.panel;
    ctx.fillRect(0, 0, cols, shown.length);
    shown.forEach((w, t) => {
      for (let i = 0; i < Math.min(cols, w.length); i++) {
        const k = alphabet.indexOf(w[i]);
        ctx.fillStyle = k < 0 ? INK.dim : alphabet.length === 2 && alphabet[0] === '0' ? (k ? INK.machine : '#1f3b4d') : seriesColour(k + 1);
        ctx.fillRect(i, t, 1, 1);
      }
    });
  }, [shown, cols, alphabet]);
  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={label}
      style={{ width: '100%', height: Math.min(420, Math.max(120, shown.length)), imageRendering: 'pixelated', display: 'block', background: INK.panel }}
    />
  );
}

export function TagSystemsDemo() {
  const [mode, setMode] = useState<'tag' | 'cyclic'>('tag');
  const [rules, setRules] = useState('a -> aa\nb -> bbab');
  const [m, setM] = useState(3);
  const [word, setWord] = useState('babbaabbbaab');
  const [prods, setProds] = useState('011, 10, 101');
  const [cword, setCword] = useState('1');

  const tag = useMemo(() => {
    if (mode !== 'tag') return null;
    try {
      const r = parseTagRules(rules);
      if (Object.keys(r).length === 0) throw new Error('write at least one rule, like a -> aa');
      if (!word || word.length > 200) throw new Error('the start word needs 1 to 200 symbols');
      const run = runTag({ m, rules: r }, word, MAX_STEPS, 20_000, MAX_ROWS + 1);
      return { run, error: null as string | null, alphabet: [...new Set([...Object.keys(r), ...word.split('')])].sort() };
    } catch (e) {
      return { run: null, error: (e as Error).message, alphabet: [] };
    }
  }, [mode, rules, m, word]);

  const cyclic = useMemo(() => {
    if (mode !== 'cyclic') return null;
    const ps = prods
      .split(/[,\s]+/)
      .filter(Boolean)
      .map((p) => (p === 'ε' ? '' : p));
    if (ps.length === 0 || ps.length > 8 || ps.some((p) => !/^[01]*$/.test(p) || p.length > 12)) return { run: null, error: 'productions are up to 8 strings of 0s and 1s, at most 12 long, separated by commas' };
    if (!/^[01]{1,100}$/.test(cword)) return { run: null, error: 'the start word is 1 to 100 symbols, 0s and 1s' };
    return { run: runCyclicTag(ps, cword, MAX_STEPS, 4000), error: null as string | null, count: ps.length };
  }, [mode, prods, cword]);

  let callout: string;
  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  let stats: { steps: number; length: number; status: string } | null = null;
  if (mode === 'tag') {
    if (!tag?.run) callout = 'Fix the rules or the start word above.';
    else {
      const r = tag.run;
      const status = r.halted ? 'halted' : r.period ? `cycle of ${r.period}` : r.tooLong ? 'too long' : 'still running';
      stats = { steps: r.steps, length: r.finalWord.length, status };
      if (r.halted) {
        tone = 'emerald';
        callout = `Halted after ${r.steps} steps, when the word ${r.finalWord.length < m ? `became shorter than ${m}` : `began with a symbol that has no rule`}: “${r.finalWord}”.`;
      } else if (r.period) {
        tone = 'rose';
        callout = `After ${r.steps} steps the word repeats one it had ${r.period} steps earlier, so it cycles for ever.`;
      } else {
        tone = 'orange';
        callout = `Still going after ${r.steps} steps, with a word ${r.finalWord.length} symbols long. ${rules.replace(/\s/g, '') === 'a->aab->bbab' && m === 3 ? 'For Post’s system nobody knows whether every start word eventually halts or cycles.' : ''}`;
      }
      if (r.halted || r.period) callout += rules.replace(/\s/g, '') === 'a->aab->bbab' && m === 3 ? ' Whether every start word ends like this, halting or cycling, is still unknown, a century after Post found the system.' : '';
    }
  } else if (!cyclic?.run) callout = 'Fix the productions or the start word above.';
  else {
    const r = cyclic.run;
    const last = r.words[r.words.length - 1];
    stats = { steps: r.words.length - 1, length: last.length, status: r.halted ? 'halted' : last.length > 4000 ? 'too long' : 'still running' };
    tone = r.halted ? 'emerald' : 'teal';
    callout = r.halted
      ? `The word ran out after ${r.words.length - 1} steps: the system halted.`
      : `The ${cyclic.count} productions take turns: a leading 1 (teal) appends the current one, a leading 0 just disappears. After ${r.words.length - 1} steps the word has ${last.length} symbols. Cook showed that Rule 110’s gliders can carry out exactly this.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {mode === 'tag' && tag?.run && <WordPicture words={tag.run.words} alphabet={tag.alphabet} label={`The word at each of the first ${Math.min(tag.run.words.length, MAX_ROWS)} steps, time running down.`} />}
        {mode === 'cyclic' && cyclic?.run && <WordPicture words={cyclic.run.words} alphabet={['0', '1']} label={`The word at each of the first ${Math.min(cyclic.run.words.length, MAX_ROWS)} steps, time running down.`} />}
        <p className="text-xs" style={{ color: INK.dim }}>
          One row per step, time running down; symbols leave on the left and productions arrive on the right.
        </p>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="System"
          options={[
            { value: 'tag', label: 'Tag system' },
            { value: 'cyclic', label: 'Cyclic tag system' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'tag' ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <CodeField label="Rules (one per line)" value={rules} onChange={setRules} rows={3} error={tag?.error} />
              <div className="space-y-2">
                <OptionGroup
                  aria-label="Deletion number"
                  options={[1, 2, 3, 4].map((k) => ({ value: k, label: `delete ${k}` }))}
                  value={m}
                  onValueChange={setM}
                />
                <WordField label="Start word" value={word} onChange={setWord} />
              </div>
            </div>
            <OptionGroup aria-label="Post's start words" options={POST_STARTS} value={word} onValueChange={(w) => {
              setWord(w);
              setRules('a -> aa\nb -> bbab');
              setM(3);
            }} />
          </>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <WordField label="Productions, used in turn" value={prods} onChange={setProds} error={cyclic?.error} />
            <WordField label="Start word" value={cword} onChange={setCword} />
          </div>
        )}
        {stats && (
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={stats.steps.toLocaleString('en-US')} label="Steps" />
            <DemoStat value={stats.length.toLocaleString('en-US')} label="Final length" />
            <DemoStat value={stats.status} label="Outcome" className={WRAP_STAT} />
          </div>
        )}
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          A tag system reads the first symbol, appends its rule and deletes the first m symbols; it halts when the word is shorter than m or starts with a symbol without a rule. Runs stop at
          {` ${MAX_STEPS.toLocaleString('en-US')}`} steps; repeats are detected exactly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
