'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { type Library, longestChain, reach, total } from '@/lib/proof-assistants/mathlib';
import { Board, Box, Caption, Key, Stat, Stats, TextField, percent } from '../shared/Kit';
import { MathlibSource, WithLibrary, spoken } from '../shared/MathlibData';
import { INK } from '../shared/palette';

function Chart({ lib }: { lib: Library }) {
  const [order, setOrder] = useState<'files' | 'list'>('files');
  const [number, setNumber] = useState(1);
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  const rows = useMemo(() => lib.hundred.map(([n, title, lean, file]) => {
    const below = reach(lib.imports, file);
    return { n, title, lean, file, below, files: total(below), depth: lib.depth[file] };
  }), [lib]);
  const most = Math.max(...rows.map((r) => r.files));
  const now = rows.find((r) => r.n === number)!;
  const q = query.trim().toLowerCase();
  const found = [...rows].sort((a, b) => (order === 'files' ? a.files - b.files || a.n - b.n : a.n - b.n)).filter((r) => !q || r.title.toLowerCase().includes(q));
  const shown = all || q ? found : found.filter((r, i) => i % 5 === 0 || r.n === number);
  const lines = now.below.reduce((s, x, i) => s + (x ? lib.lines[i] : 0), 0);
  const parts = lib.areas.map((a, i) => ({ name: a.name, count: now.below.reduce((s, x, j) => s + (x && lib.area[j] === i ? 1 : 0), 0) })).sort((a, b) => b.count - a.count).slice(0, 6);
  const chain = longestChain(lib, now.file);
  const surprise = now.files > 2000 && /Triangle|Pythagorean|Isosceles|Chords|Ptolemy|Heron/.test(now.title);
  return (
    <DemoFrame>
      <Board>
        <Caption>Files that must be checked before the theorem’s own file. {shown.length < found.length ? `${shown.length} of ${found.length} theorems shown.` : ''}</Caption>
        <ul className="max-h-96 space-y-0.5 overflow-y-auto pr-1">
          {shown.map((r) => (
            <li key={r.n}>
              <button type="button" aria-pressed={r.n === number} onClick={() => setNumber(r.n)} className="block min-h-9 w-full rounded px-2 py-1 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-yellow-300" style={{ background: r.n === number ? INK.panel : undefined }}>
                <span className="flex justify-between gap-3 text-xs"><span style={{ color: r.n === number ? INK.picked : INK.text }}>{r.title}</span><span className="font-mono tabular-nums">{r.files.toLocaleString('en-US')}</span></span>
                <span className="mt-0.5 block h-1.5 rounded-sm" style={{ width: `${(100 * r.files) / most}%`, background: r.n === number ? INK.picked : INK.known }} />
              </button>
            </li>
          ))}
        </ul>
        {!shown.length && <Caption>No theorem on the list has that in its title.</Caption>}
        <Box tone={INK.picked} title={`Number ${now.n}: ${now.title}`}>
          <code className="block break-all font-mono text-xs">{now.lean}</code>
          <p className="mb-3 text-xs" style={{ color: INK.dim }}>in {spoken(lib.names[now.file])}</p>
          <Stats>
            <Stat value={now.files.toLocaleString('en-US')} label="files below it" tone={INK.known} />
            <Stat value={percent(now.files / lib.names.length)} label="of the library" />
            <Stat value={lines.toLocaleString('en-US')} label="lines in those files" />
            <Stat value={chain.length - 1} label="steps in the longest chain" />
          </Stats>
          <p className="mb-1 mt-3 text-xs" style={{ color: INK.dim }}>Where those files are</p>
          <div className="flex h-4 overflow-hidden rounded-sm" style={{ background: INK.faint }}>
            {parts.map((p, i) => <span key={p.name} title={p.name} style={{ width: `${(100 * p.count) / Math.max(1, now.files)}%`, background: [INK.known, INK.type, INK.goal, INK.good, INK.bad, INK.axiom][i] }} />)}
          </div>
          <div className="mt-1.5"><Key items={[...parts.filter((p) => p.count).map((p, i) => [[INK.known, INK.type, INK.goal, INK.good, INK.bad, INK.axiom][i], `${p.name} ${p.count}`] as const), [INK.faint, 'others'] as const]} /></div>
        </Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Order" options={[{ value: 'files', label: 'Fewest files first' }, { value: 'list', label: 'In the order of the list' }]} value={order} onValueChange={setOrder} />
        <TextField label="Find a theorem" value={query} onChange={setQuery} maxLength={40} mono={false} />
        <ActionButton onClick={() => setAll(!all)}>{all ? 'Show every fifth' : `Show all ${rows.length}`}</ActionButton>
        <DemoCallout>
          {surprise ? `An old theorem from school geometry, on top of ${now.files.toLocaleString('en-US')} files. Mathlib proves it for angles in spaces of any dimension, with distances given by an inner product, so calculus and linear algebra come first.`
            : now.files < 500 ? 'Close to the ground. It needs little beyond logic, sets and whole numbers.'
              : 'Much of what lies below is there for the sake of generality. The library proves a theorem once, in the widest form that is useful, and the famous case is a line at the end.'}
        </DemoCallout>
        <MathlibSource lib={lib}>The titles are those of Freek Wiedijk’s list of 100 theorems, and these are the {rows.length} that Mathlib’s own index places inside Mathlib. The counts are of imports. A proof written on its own could be far shorter.</MathlibSource>
      </DemoControls>
    </DemoFrame>
  );
}
export const FamousTheorems = () => <WithLibrary>{(lib) => <Chart lib={lib} />}</WithLibrary>;
