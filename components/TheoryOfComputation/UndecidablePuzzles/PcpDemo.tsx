'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PcpSearch, parseDominoes, spell, type Domino, type PcpProgress } from '@/lib/computation/pcp';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';
import { useChunkLoop } from '../shared/useChunkLoop';

/**
 * Post's correspondence problem, searched live: breadth-first over the overhang, in chunks, until
 * it finds a shortest solution, proves there is none (every branch died) or reaches its caps.
 * A found solution can be replayed domino by domino, with the matched part and the overhang shown.
 */

const PRESETS = [
  { id: 'nks', label: 'Eight dominoes', text: 'ABB/B B/BA A/B' },
  { id: 'long', label: '120 dominoes', text: 'AABAAB/B B/A A/AB' },
  { id: 'harder', label: 'Gives up', text: 'A/AABB AAB/B B/AA' },
  { id: 'none', label: 'No solution', text: 'a/ab b/ca' },
  { id: 'grows', label: 'Runs away', text: 'aa/a ab/b' },
];

/** Every overhang is kept (about 190 bytes each for the gives-up preset), so this caps memory near 50 MB. */
const MAX_STATES = 250_000;
const MAX_OVERHANG = 200;

function DominoCard({ d, index, highlight }: { d: Domino; index: number; highlight?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <div
        className="min-w-[2.5rem] rounded-md border px-2 py-1 text-center font-mono text-sm leading-tight"
        style={{ borderColor: highlight ? INK.current : INK.machineDim, background: INK.panel }}
      >
        <div style={{ color: INK.symbol }}>{d.top || 'ε'}</div>
        <div className="my-0.5 h-px w-full" style={{ background: INK.machineDim }} />
        <div style={{ color: INK.stack }}>{d.bottom || 'ε'}</div>
      </div>
      <span className="mt-0.5 text-[11px]" style={{ color: INK.dim }}>
        {index + 1}
      </span>
    </div>
  );
}

export function PcpDemo({ chunk = 20_000, maxStates = MAX_STATES, autoStart = true }: { chunk?: number; maxStates?: number; autoStart?: boolean }) {
  const [text, setText] = useState(PRESETS[0].text);
  const [preset, setPreset] = useState('nks');
  const parsed = useMemo(() => {
    try {
      return { dominoes: parseDominoes(text), error: null as string | null };
    } catch (e) {
      return { dominoes: null, error: (e as Error).message };
    }
  }, [text]);
  const search = useRef<PcpSearch | null>(null);
  const [progress, setProgress] = useState<PcpProgress | null>(null);
  // The first, small preset is searched straight away (a few milliseconds).
  const [running, setRunning] = useState(autoStart);
  const [shown, setShown] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const reset = () => {
    search.current = null;
    setProgress(null);
    setRunning(false);
    setShown(0);
  };

  useChunkLoop(box, running, () => {
    if (!search.current && parsed.dominoes) search.current = new PcpSearch(parsed.dominoes, maxStates, MAX_OVERHANG);
    const s = search.current;
    if (!s) {
      setRunning(false);
      return false;
    }
    const p = s.advance(chunk);
    setProgress(p);
    if (p.status !== 'searching') {
      setRunning(false);
      if (p.solution) setShown(p.solution.length);
      return false;
    }
    return true;
  });

  const start = () => {
    if (!parsed.dominoes) return;
    if (!search.current || (progress && progress.status !== 'searching')) {
      search.current = new PcpSearch(parsed.dominoes, maxStates, MAX_OVERHANG);
      setProgress(null);
      setShown(0);
    }
    setRunning(true);
  };

  const dominoes = parsed.dominoes ?? [];
  const solution = progress?.solution ?? null;
  const k = solution ? Math.min(shown, solution.length) : 0;
  const prefix = solution ? solution.slice(0, k) : [];
  const { top, bottom } = solution ? spell(dominoes, prefix) : { top: '', bottom: '' };
  const common = Math.min(top.length, bottom.length);
  const status = progress?.status;

  let callout: React.ReactNode;
  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  if (parsed.error) {
    callout = 'Fix the dominoes above: each is top/bottom, separated by spaces.';
  } else if (!progress) {
    callout = `${dominoes.length} dominoes. Is there a row of them, repeats allowed, whose tops and bottoms spell the same word? Press Search to look, shortest rows first.`;
  } else if (status === 'searching') {
    callout = `Searching rows of length ${progress.depth}: ${progress.explored.toLocaleString('en-US')} different overhangs so far. Each overhang is what the longer side has written that the shorter has not yet matched.`;
  } else if (status === 'solved' && solution) {
    tone = 'emerald';
    callout =
      k === solution.length
        ? `Solved with ${solution.length} dominoes, the shortest possible: top and bottom both spell a word of ${top.length} letters. Drag the slider to replay it.`
        : `After ${k} of ${solution.length} dominoes the two sides agree on ${common} letters; the ${top.length > bottom.length ? 'top' : 'bottom'} is ${Math.abs(top.length - bottom.length)} ahead (orange).`;
  } else if (status === 'none') {
    tone = 'rose';
    callout = `No solution, and this is a proof: after ${progress.explored.toLocaleString('en-US')} overhangs every branch reached a mismatch. Searches can prove “no” only when the possibilities run out like this.`;
  } else {
    tone = 'orange';
    callout = `Gave up after ${progress.explored.toLocaleString('en-US')} overhangs, at rows of length ${progress.depth}. That proves nothing either way: a solution might be longer, or there might be none. Post proved in 1946 that no program can always tell.`;
  }

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="flex flex-wrap gap-2">
          {dominoes.map((d, i) => (
            <DominoCard key={i} d={d} index={i} highlight={solution !== null && k > 0 && solution[k - 1] === i} />
          ))}
        </div>
        {solution && (
          <div className="space-y-2 rounded-md p-2 font-mono text-sm" style={{ background: INK.panel }}>
            <div className="break-all">
              <span className="mr-2 font-sans text-xs" style={{ color: INK.dim }}>
                top
              </span>
              <span style={{ color: INK.accept }}>{top.slice(0, common)}</span>
              <span style={{ color: INK.open }}>{top.slice(common)}</span>
            </div>
            <div className="break-all">
              <span className="mr-2 font-sans text-xs" style={{ color: INK.dim }}>
                bottom
              </span>
              <span style={{ color: INK.accept }}>{bottom.slice(0, common)}</span>
              <span style={{ color: INK.open }}>{bottom.slice(common)}</span>
            </div>
            <div className="break-all text-xs" style={{ color: INK.dim }}>
              order: {prefix.map((i) => i + 1).join(' ') || '(none yet)'}
            </div>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Domino set"
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          value={preset}
          onValueChange={(id) => {
            setPreset(id);
            setText(PRESETS.find((p) => p.id === id)!.text);
            reset();
          }}
        />
        <WordField
          label="Dominoes (top/bottom, up to 8)"
          value={text}
          onChange={(t) => {
            setText(t);
            setPreset('');
            reset();
          }}
          error={parsed.error}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (running ? setRunning(false) : start())} disabled={!parsed.dominoes}>
            {running ? 'Pause' : progress && status === 'searching' ? 'Continue' : 'Search'}
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        {solution && (
          <LabeledSlider label="Dominoes placed" value={k} min={0} max={solution.length} onValueChange={(v) => setShown(Math.round(v))} displayValue={`${k} of ${solution.length}`} />
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={progress ? progress.explored.toLocaleString('en-US') : '0'} label="Overhangs explored" />
          <DemoStat value={progress ? progress.depth : 0} label="Row length now" />
          <DemoStat
            value={status === 'solved' ? 'solved' : status === 'none' ? 'none' : status === 'gave-up' ? 'gave up' : status === 'searching' ? 'searching' : 'ready'}
            label="Status"
            tone={status === 'solved' ? 'emerald' : status === 'none' ? 'rose' : status === 'gave-up' ? 'orange' : undefined}
          />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          The search keeps each overhang once, so it finds a shortest solution; it gives up at {maxStates.toLocaleString('en-US')} overhangs or an overhang longer than {MAX_OVERHANG}. The
          eight-, 120- and 132-domino instances are from Wolfram, A New Kind of Science (2002), p. 1139.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
