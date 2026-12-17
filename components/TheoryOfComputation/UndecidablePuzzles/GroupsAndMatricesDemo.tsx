'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  CosetEnumeration,
  GROUP_PRESETS,
  TrivialitySearch,
  expandWord,
  freeReduce,
  parsePresentation,
  type CosetProgress,
  type Presentation,
  type TrivialityProgress,
} from '@/lib/computation/coset';
import { MORTALITY_PRESETS, MortalitySearch, multiply, parseMatrices, type Matrix, type MortalityProgress } from '@/lib/computation/mortality';
import { CodeField, WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';
import { useChunkLoop } from '../shared/useChunkLoop';

/**
 * Two more undecidable questions, each with the bounded searches a program can run. The word
 * problem: Todd–Coxeter coset enumeration (which decides everything if the group turns out to be
 * finite) alongside a search for a proof that the word is trivial. Matrix mortality: a
 * breadth-first search for a product equal to zero, plus the determinant test.
 */

export function GroupsAndMatricesDemo({ cosetCap = 20_000, wordStates = 20_000, products = 40_000 }: { cosetCap?: number; wordStates?: number; products?: number }) {
  const [tab, setTab] = useState<'groups' | 'matrices'>('groups');
  return (
    <DemoFrame>
      <div className="p-3 pb-0" style={{ background: INK.background }}>
        <OptionGroup
          aria-label="Problem"
          options={[
            { value: 'groups', label: 'The word problem' },
            { value: 'matrices', label: 'Mortal matrices' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'groups' ? <WordProblem cosetCap={cosetCap} wordStates={wordStates} /> : <Mortality products={products} />}
    </DemoFrame>
  );
}

const fmt = (v: number) => v.toLocaleString('en-US');

/** Show a word with inverses as superscript −1 and the empty word as 1. */
function WordText({ w }: { w: string }) {
  if (!w) return <span>1</span>;
  const parts: React.ReactNode[] = [];
  for (let i = 0; i < w.length; ) {
    const c = w[i];
    let j = i;
    while (j < w.length && w[j] === c) j++;
    const n = j - i;
    const inv = c !== c.toLowerCase();
    const e = inv ? -n : n;
    parts.push(
      <span key={i}>
        {c.toLowerCase()}
        {e !== 1 && <sup>{e}</sup>}
      </span>,
    );
    i = j;
  }
  return <>{parts}</>;
}

function WordProblem({ cosetCap, wordStates }: { cosetCap: number; wordStates: number }) {
  const [preset, setPreset] = useState(GROUP_PRESETS[0].id);
  const [rels, setRels] = useState(GROUP_PRESETS[0].relators);
  const [word, setWord] = useState(GROUP_PRESETS[0].word);
  const parsed = useMemo((): { pres: Presentation | null; error: string | null } => {
    try {
      return { pres: parsePresentation(rels), error: null };
    } catch (e) {
      return { pres: null, error: (e as Error).message };
    }
  }, [rels]);
  const parsedWord = useMemo((): { w: string | null; error: string | null } => {
    try {
      const w = freeReduce(expandWord(word));
      if (parsed.pres) {
        const bad = w.split('').find((c) => !parsed.pres!.gens.includes(c.toLowerCase()));
        if (bad) return { w: null, error: `“${bad.toLowerCase()}” is not a generator` };
      }
      return { w, error: null };
    } catch (e) {
      return { w: null, error: (e as Error).message };
    }
  }, [word, parsed.pres]);
  const box = useRef<HTMLDivElement>(null);
  const work = useRef<{ cosets: CosetEnumeration; proof: TrivialitySearch } | null>(null);
  const [cp, setCp] = useState<CosetProgress | null>(null);
  const [tp, setTp] = useState<TrivialityProgress | null>(null);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [running, setRunning] = useState(false);

  const reset = () => {
    work.current = null;
    setCp(null);
    setTp(null);
    setVerdict(null);
    setRunning(false);
  };

  useChunkLoop(box, running, () => {
    const s = work.current;
    if (!s) return false;
    const c = s.cosets.advance(300);
    const t = s.proof.advance(4000);
    setCp(c);
    setTp(t);
    if (c.status === 'closed') setVerdict(s.cosets.isIdentity(parsedWord.w ?? ''));
    const done = (c.status !== 'running' && t.status !== 'searching') || c.status === 'closed' || t.status === 'trivial';
    if (done) {
      setRunning(false);
      return false;
    }
    return true;
  });

  const start = () => {
    if (!parsed.pres || parsedWord.w === null) return;
    if (!work.current) work.current = { cosets: new CosetEnumeration(parsed.pres, cosetCap), proof: new TrivialitySearch(parsed.pres, parsedWord.w, 24, wordStates) };
    setRunning(true);
  };

  const note = GROUP_PRESETS.find((g) => g.id === preset)?.note;
  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  let callout: React.ReactNode;
  if (parsed.error || parsedWord.error) callout = 'Fix the presentation or the word above.';
  else if (!cp) callout = `${note ?? 'Your group.'} Does the word equal the identity? Press Decide to run two searches side by side.`;
  else if (cp.status === 'closed') {
    tone = verdict ? 'emerald' : 'rose';
    callout = (
      <>
        Coset enumeration closed with {fmt(cp.live)} cosets, so the group is finite, of order {fmt(cp.live)}, and its multiplication is known completely. Tracing the word through the table:{' '}
        <strong>{verdict ? 'it is the identity' : 'it is not the identity'}</strong>.
      </>
    );
  } else if (tp?.status === 'trivial') {
    tone = 'emerald';
    callout = `Proved: the word is the identity, by the ${tp.chain!.length - 1} relator insertions listed (each followed by cancelling). Coset enumeration had not closed after ${fmt(cp.defined)} cosets: the group may well be infinite.`;
  } else if (running) callout = `Enumerating cosets: ${fmt(cp.live)} so far. Searching for a proof that the word is trivial: ${fmt(tp?.explored ?? 0)} words reached.`;
  else {
    tone = 'orange';
    callout = `Both searches gave up: coset enumeration passed ${fmt(cosetCap)} cosets without closing, and no proof of triviality turned up among ${fmt(tp?.explored ?? 0)} words of at most 24 letters. That does not mean the word is not the identity. Novikov (1955) and Boone (1958) built groups where no program can always tell.`;
  }

  return (
    <>
      <div ref={box} className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="font-mono text-sm" style={{ color: INK.machine }}>
          ⟨ {parsed.pres ? parsed.pres.gens.join(', ') : '…'} | {parsed.pres ? parsed.pres.relators.map((r, i) => <React.Fragment key={i}>{i > 0 && ', '}<WordText w={r} /></React.Fragment>) : '…'} ⟩
        </p>
        <p className="font-mono text-sm" style={{ color: INK.symbol }}>
          word: {parsedWord.w !== null ? <WordText w={parsedWord.w} /> : '…'}
        </p>
        {tp?.chain && (
          <ol className="space-y-0.5 font-mono text-xs" aria-label="Proof of triviality">
            {tp.chain.map((w, i) => (
              <li key={i} style={{ color: i === tp.chain!.length - 1 ? INK.accept : INK.dim }}>
                {i === 0 ? '' : '= '}
                <WordText w={w} />
              </li>
            ))}
          </ol>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Group"
          options={GROUP_PRESETS.map((g) => ({ value: g.id, label: g.label }))}
          value={preset}
          onValueChange={(id) => {
            const g = GROUP_PRESETS.find((p) => p.id === id)!;
            setPreset(id);
            setRels(g.relators);
            setWord(g.word);
            reset();
          }}
        />
        <WordField
          label="Relators (each equals the identity; A means a⁻¹)"
          value={rels}
          onChange={(t) => {
            setRels(t);
            setPreset('');
            reset();
          }}
          error={parsed.error}
        />
        <WordField
          label="Word"
          value={word}
          onChange={(t) => {
            setWord(t);
            reset();
          }}
          error={parsedWord.error}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (running ? setRunning(false) : start())} disabled={!parsed.pres || parsedWord.w === null}>
            {running ? 'Pause' : cp ? 'Continue' : 'Decide'}
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={cp ? fmt(cp.live) : '0'} label={cp?.status === 'closed' ? 'Order of the group' : 'Cosets so far'} tone={cp?.status === 'closed' ? 'emerald' : undefined} />
          <DemoStat value={fmt(tp?.explored ?? 0)} label="Words reached" />
          <DemoStat
            value={cp?.status === 'closed' ? (verdict ? 'identity' : 'not identity') : tp?.status === 'trivial' ? 'identity' : cp && !running ? 'gave up' : '—'}
            label="Verdict"
            tone={cp?.status === 'closed' ? (verdict ? 'emerald' : 'rose') : tp?.status === 'trivial' ? 'emerald' : cp && !running ? 'orange' : undefined}
          />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Coset enumeration (Todd and Coxeter, 1936) gives up at {fmt(cosetCap)} cosets; the proof search inserts relators anywhere, cancels, and gives up at {fmt(wordStates)} words.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function MatrixView({ m, label, colour }: { m: Matrix; label: string; colour: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="rounded border px-1.5 py-1 font-mono text-xs leading-snug" style={{ borderColor: colour, color: INK.text }}>
        {m.map((row, i) => (
          <div key={i} className="flex gap-1.5">
            {row.map((x, j) => (
              <span key={j} className="inline-block min-w-[1.6em] text-right">
                {x}
              </span>
            ))}
          </div>
        ))}
      </div>
      <span className="mt-0.5 text-xs" style={{ color: colour }}>
        {label}
      </span>
    </div>
  );
}

const LETTERS = 'ABCDEF';

function Mortality({ products }: { products: number }) {
  const [preset, setPreset] = useState(MORTALITY_PRESETS[0].id);
  const [text, setText] = useState(MORTALITY_PRESETS[0].text);
  const parsed = useMemo((): { ms: Matrix[] | null; error: string | null } => {
    try {
      return { ms: parseMatrices(text), error: null };
    } catch (e) {
      return { ms: null, error: (e as Error).message };
    }
  }, [text]);
  const box = useRef<HTMLDivElement>(null);
  const search = useRef<MortalitySearch | null>(null);
  const [p, setP] = useState<MortalityProgress | null>(null);
  const [running, setRunning] = useState(false);

  const reset = () => {
    search.current = null;
    setP(null);
    setRunning(false);
  };

  useChunkLoop(box, running, () => {
    const s = search.current;
    if (!s) return false;
    const q = s.advance(3000);
    setP(q);
    if (q.status !== 'searching') {
      setRunning(false);
      return false;
    }
    return true;
  });

  const start = () => {
    if (!parsed.ms) return;
    if (!search.current) search.current = new MortalitySearch(parsed.ms, products);
    setRunning(true);
  };

  const ms = parsed.ms ?? [];
  const product = p?.product ?? null;
  const zero = product ? product.map((i) => ms[i]).reduce((a, b) => multiply(a, b)) : null;
  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  let callout: string;
  if (parsed.error) callout = 'Fix the matrices above: one per line, rows separated by semicolons.';
  else if (!p) callout = `Is some product of these matrices, in any order and with repeats, the zero matrix? Press Search to try products shortest first.`;
  else if (p.status === 'mortal' && product) {
    tone = 'emerald';
    callout = `Mortal: ${product.map((i) => LETTERS[i]).join('')} = 0, a shortest zero product, ${product.length} factors long, found among ${fmt(p.explored)} distinct products.`;
  } else if (p.status === 'immortal') {
    tone = 'rose';
    callout = p.determinants.every((d) => d !== 0)
      ? `Never zero, and this is a proof: the determinants are ${p.determinants.join(', ')}, none zero, and the determinant of a product is the product of the determinants.`
      : `Never zero, and this is a proof: the products form a finite set of ${fmt(p.explored)} matrices, all listed, none zero.`;
  } else if (p.status === 'searching') callout = `Trying products of length ${p.depth}: ${fmt(p.explored)} distinct so far.`;
  else {
    tone = 'orange';
    callout = `Gave up after ${fmt(p.explored)} distinct products, up to length ${p.depth}. No zero yet, and no proof there is none. ${preset === 'stuck' ? 'Here a person can see why: every product has top-left entry 1, because every entry stays non-negative.' : ''} Paterson proved in 1970 that no program settles every set of 3×3 integer matrices.`;
  }

  return (
    <>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="flex flex-wrap items-end gap-3">
          {ms.map((m, i) => (
            <MatrixView key={i} m={m} label={p ? `${LETTERS[i]}, det ${p.determinants[i]}` : LETTERS[i]} colour={INK.machine} />
          ))}
          {zero && <MatrixView m={zero} label="product" colour={INK.accept} />}
        </div>
        {product && (
          <p className="break-all font-mono text-sm" style={{ color: INK.accept }}>
            {product.map((i) => LETTERS[i]).join(' ')} = 0
          </p>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Matrices"
          options={MORTALITY_PRESETS.map((m) => ({ value: m.id, label: m.label }))}
          value={preset}
          onValueChange={(id) => {
            setPreset(id);
            setText(MORTALITY_PRESETS.find((m) => m.id === id)!.text);
            reset();
          }}
        />
        <CodeField
          label="Matrices, one per line (rows separated by ;)"
          value={text}
          rows={3}
          onChange={(t) => {
            setText(t);
            setPreset('');
            reset();
          }}
          error={parsed.error}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (running ? setRunning(false) : start())} disabled={!parsed.ms}>
            {running ? 'Pause' : p?.status === 'searching' ? 'Continue' : 'Search'}
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(p?.explored ?? 0)} label="Distinct products" />
          <DemoStat value={p?.depth ?? 0} label="Product length" />
          <DemoStat
            value={p?.status === 'mortal' ? 'mortal' : p?.status === 'immortal' ? 'never 0' : p?.status === 'gave-up' ? 'gave up' : p ? 'searching' : 'ready'}
            label="Status"
            tone={p?.status === 'mortal' ? 'emerald' : p?.status === 'immortal' ? 'rose' : p?.status === 'gave-up' ? 'orange' : undefined}
          />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>Products are kept once each and tried shortest first, up to {fmt(products)} of them, with entries up to a billion in size.</DemoNote>
      </DemoControls>
    </>
  );
}
