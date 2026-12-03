'use client';

import React, { useMemo, useRef, useState } from 'react';
import { reduceToNormalForm } from '@/lib/poincare/gluing';
import { analyseSurface, formatSurfaceWord, type EdgeLabel } from '@/lib/poincare/surfaces';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { checkWord } from './AnyWordAnySurface';
import { PolygonDiagram } from './PolygonDiagram';
import { useSharedWord } from './wordStore';

/**
 * Reduce to normal form: run the cut-and-paste proof of the classification on a gluing word, one
 * move at a time. Each move shows the polygon before (the cut dashed in yellow) and after (the new
 * edge glowing), and χ and orientability stay put while the word changes.
 */

const SOURCES: { value: string; label: string }[] = [
  { value: 'above', label: 'Word from above' },
  { value: 'abcda⁻¹b⁻¹c⁻¹d⁻¹', label: 'Octagon' },
  { value: 'abcabc', label: 'abcabc' },
  { value: 'aba⁻¹b⁻¹cc', label: 'Torus # projective plane' },
  { value: 'abcadbcd', label: 'abcadbcd' },
  { value: 'abcc⁻¹b⁻¹a⁻¹', label: 'Sphere in disguise' },
];

const SECONDS_PER_MOVE = 1.8;

const signed = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

export function ReduceToNormalForm() {
  const shared = useSharedWord();
  const [source, setSource] = useState('above');
  const text = source === 'above' ? shared : source;
  const checked = useMemo(() => checkWord(text), [text]);
  const reduction = useMemo(() => (checked.ok ? reduceToNormalForm(checked.edges) : null), [checked]);
  const key = checked.ok ? formatSurfaceWord(checked.edges) : '';

  // the position is forgotten whenever the word changes
  const [pos, setPos] = useState<{ key: string; k: number }>({ key, k: 0 });
  const k = pos.key === key ? pos.k : 0;
  const setK = (next: number) => setPos({ key, k: next });
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);

  const steps = reduction?.steps ?? [];
  const N = steps.length;

  useAnimationLoop(
    (dt) => {
      clock.current += dt;
      if (clock.current < SECONDS_PER_MOVE) return;
      clock.current = 0;
      if (k >= N) {
        setPlaying(false);
        return;
      }
      setK(k + 1);
      if (k + 1 >= N) setPlaying(false);
    },
    playing && N > 0,
  );

  const step = k < N ? steps[k] : null;
  const start = checked.ok ? checked.edges : [];
  const final = reduction?.final ?? [];
  const left: EdgeLabel[] = step ? step.before : start;
  const right: EdgeLabel[] = step ? step.after : final;
  const leftInfo = checked.ok ? analyseSurface(left) : null;
  const rightInfo = checked.ok && right.length ? analyseSurface(right) : null;

  return (
    <DemoFrame>
      <OptionGroup aria-label="Word to reduce" options={SOURCES} value={source} onValueChange={setSource} className="justify-start p-3" />
      {!checked.ok || !reduction ? (
        <div className="border-t p-6 text-sm text-muted-foreground">
          {source === 'above' ? 'The word in the demo above is not a gluing word yet' : 'This is not a gluing word'}
          {checked.ok ? '.' : `: ${checked.error}.`} Fix it there, or pick one of the words here.
        </div>
      ) : (
        <>
          <div className="grid border-t sm:grid-cols-2">
            <PolygonDiagram
              edges={left}
              vertexClass={leftInfo?.vertexClass}
              cut={step?.cut}
              fresh={step?.fresh}
              focus={step?.focus}
              label={step ? `Move ${k + 1}: before` : N ? 'The word you started with' : 'Already in normal form'}
              className="h-[250px] w-full sm:h-[290px]"
            />
            <PolygonDiagram
              edges={right}
              vertexClass={rightInfo?.vertexClass}
              fresh={step?.fresh}
              label={step ? `Move ${k + 1}: after` : 'Normal form'}
              className="h-[250px] w-full border-t sm:h-[290px] sm:border-l sm:border-t-0"
            />
          </div>
          <DemoControls>
            <div className="flex flex-wrap items-center gap-3">
              <SimButtons
                running={playing}
                onToggle={() => {
                  if (!playing && k >= N) setK(0);
                  clock.current = 0;
                  setPlaying(!playing);
                }}
                onStep={() => setK(Math.min(N, k + 1))}
                onReset={() => {
                  setPlaying(false);
                  setK(0);
                }}
              />
              <span className="text-xs text-muted-foreground">
                {N === 0 ? 'no moves needed' : k < N ? `move ${k + 1} of ${N}` : `done in ${N} move${N === 1 ? '' : 's'}`}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={leftInfo && rightInfo ? `${signed(leftInfo.euler)} → ${signed(rightInfo.euler)}` : '—'} label="χ before → after" />
              <DemoStat
                value={leftInfo && rightInfo ? `${leftInfo.orientable ? 'yes' : 'no'} → ${rightInfo.orientable ? 'yes' : 'no'}` : '—'}
                label="orientable before → after"
              />
              <DemoStat value={leftInfo && rightInfo ? `${leftInfo.vertices} → ${rightInfo.vertices}` : '—'} label="V before → after" />
              <DemoStat value={`${left.length} → ${right.length}`} label="edges of the polygon" />
            </div>
            {step ? (
              <DemoCallout>
                <strong>
                  {step.title}
                  {step.part ? ` (cut ${step.part[0]} of ${step.part[1]})` : ''}.
                </strong>{' '}
                {step.note}
              </DemoCallout>
            ) : (
              <DemoCallout tone="emerald">
                <strong>
                  {reduction.info.name}: {formatSurfaceWord(final)}
                </strong>
                {N === 0
                  ? '. This word is already in normal form.'
                  : `. ${N} move${N === 1 ? '' : 's'} took ${formatSurfaceWord(start)} to the normal form, and χ = ${signed(reduction.info.euler)} never changed.`}
              </DemoCallout>
            )}
            {N > 0 && (
              <ol className="max-h-44 space-y-0.5 overflow-y-auto rounded-md border p-2 text-xs" aria-label="Moves">
                {steps.map((s, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setK(i);
                      }}
                      className={`w-full rounded px-1.5 py-0.5 text-left hover:bg-muted ${i === k ? 'bg-primary/15 text-foreground' : 'text-muted-foreground'}`}
                    >
                      {i + 1}. {s.title}
                      {s.part ? ` (${s.part[0]}/${s.part[1]})` : ''}: <span className="font-mono">{formatSurfaceWord(s.after)}</span>
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setK(N);
                    }}
                    className={`w-full rounded px-1.5 py-0.5 text-left hover:bg-muted ${k === N ? 'bg-primary/15 text-foreground' : 'text-muted-foreground'}`}
                  >
                    Normal form: {reduction.info.name}
                  </button>
                </li>
              </ol>
            )}
            <Legend>
              <Key colour={INK.cut} dashed>
                the cut (a new edge)
              </Key>
              <Key colour={INK.cut}>the new edge after gluing</Key>
            </Legend>
            <DemoNote>
              Each cut slices the polygon along the dashed line, and the two pieces are glued back together along another letter, so the surface itself never
              changes: χ and orientability stay the same while the word and the number of corners V change. Corners of one colour are one point of the surface.
            </DemoNote>
          </DemoControls>
        </>
      )}
    </DemoFrame>
  );
}
