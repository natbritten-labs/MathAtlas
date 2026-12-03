'use client';

import React, { useMemo } from 'react';
import { formatWord } from '@/lib/poincare/groups';
import { analyseSurface, formatSurfaceWord, normalForm, parseSurfaceWord, type EdgeLabel } from '@/lib/poincare/surfaces';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { CORNER, PolygonDiagram, letterColour } from './PolygonDiagram';
import { setSharedWord, useSharedWord } from './wordStore';

/**
 * Any word, any surface: type a gluing word, or build it from letter buttons, and see the polygon
 * with its edges coloured by letter, corners coloured by the point they become, and the surface
 * named from V − E + F and orientability (`analyseSurface`).
 */

const MAX_EDGES = 24;

const PRESETS: { word: string; label: string }[] = [
  { word: 'abcc⁻¹b⁻¹a⁻¹', label: 'Sphere in disguise' },
  { word: 'aba⁻¹b⁻¹', label: 'Torus' },
  { word: 'abcda⁻¹b⁻¹c⁻¹d⁻¹', label: 'Genus 2 (octagon)' },
  { word: 'aba⁻¹b⁻¹cdc⁻¹d⁻¹efe⁻¹f⁻¹', label: 'Genus 3' },
  { word: 'aa', label: 'Projective plane' },
  { word: 'abcabc', label: 'Projective plane in disguise' },
  { word: 'abab⁻¹', label: 'Klein bottle' },
  { word: 'aabb', label: 'Klein bottle again' },
];

/** Read letters and inverses without checking that each letter appears twice (for drawing a word in progress). */
function tokens(text: string): EdgeLabel[] {
  const s = text.replace(/⁻¹/g, "'").replace(/\^-1/g, "'").replace(/\s+/g, '');
  const out: EdgeLabel[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (!/[a-zA-Z]/.test(c)) continue;
    let dir: 1 | -1 = c === c.toLowerCase() ? 1 : -1;
    if (s[i + 1] === "'") {
      dir = dir === 1 ? -1 : 1;
      i++;
    }
    out.push({ letter: c.toLowerCase(), dir });
  }
  return out;
}

type WordCheck = { ok: true; edges: EdgeLabel[] } | { ok: false; error: string; edges: EdgeLabel[] };

/** Parse a word for the demos, with a length limit so the polygon stays readable. */
export function checkWord(text: string): WordCheck {
  const drawn = tokens(text);
  if (drawn.length > MAX_EDGES) return { ok: false, error: `that is ${drawn.length} edges; keep to ${MAX_EDGES} or fewer so the polygon stays readable`, edges: drawn };
  const p = parseSurfaceWord(text);
  if ('error' in p) return { ok: false, error: p.error, edges: drawn };
  return { ok: true, edges: p.edges };
}

export function AnyWordAnySurface() {
  const text = useSharedWord();
  const setText = setSharedWord;
  const checked = useMemo(() => checkWord(text), [text]);
  const info = useMemo(() => (checked.ok ? analyseSurface(checked.edges) : null), [checked]);

  const append = (e: EdgeLabel) => {
    const now = tokens(text);
    if (now.length >= MAX_EDGES) return;
    setText(formatSurfaceWord([...now, e]));
  };
  const backspace = () => setText(formatSurfaceWord(tokens(text).slice(0, -1)));
  const pi1 = info ? `⟨${info.pi1.generators.join(', ') || ' '} | ${info.pi1.relators.map((r) => formatWord(r, info.pi1.generators)).join(', ') || ' '}⟩` : '—';

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <PolygonDiagram edges={checked.edges} vertexClass={info?.vertexClass} className="h-[300px] w-full sm:h-[340px]" />
        <div className="space-y-3 border-t p-4 md:border-l md:border-t-0">
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={info ? info.vertices : '—'} label="V (corners, once glued)" />
            <DemoStat value={info ? info.edges : '—'} label="E (edges, once glued)" />
            <DemoStat value={info ? info.faces : '—'} label="F (faces)" />
            <DemoStat value={info ? (info.euler < 0 ? `−${-info.euler}` : info.euler) : '—'} label="χ = V − E + F" />
            <DemoStat value={info ? (info.orientable ? 'yes' : 'no') : '—'} label="orientable" />
            <DemoStat value={info ? info.homology : '—'} label="H₁" />
          </div>
          <DemoStat value={info ? info.name : '—'} label="surface" />
          <DemoStat value={info ? normalForm(info.orientable, info.genus) : '—'} label="normal form" />
          <div className="text-xs text-muted-foreground">
            π₁ = <span className="font-mono text-foreground">{pi1}</span>
          </div>
          {info && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>corners:</span>
              {Array.from({ length: info.vertices }, (_, v) => (
                <span key={v} className="inline-block h-3 w-3 rounded-full" style={{ background: CORNER[v % CORNER.length] }} aria-hidden />
              ))}
              <span>{info.vertices === 1 ? 'all one point' : `${info.vertices} points`}</span>
            </div>
          )}
        </div>
      </div>
      <DemoControls>
        <label className="block">
          <span className="mb-1 block text-xs text-muted-foreground">Gluing word (type a⁻¹ as A or a’)</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            className="w-full rounded-md border bg-background px-3 py-2 font-mono text-sm"
            aria-label="Gluing word"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {'abcdef'.split('').flatMap((l) =>
            ([1, -1] as const).map((dir) => (
              <button
                key={`${l}${dir}`}
                type="button"
                onClick={() => append({ letter: l, dir })}
                className="min-w-[2.6rem] rounded-md border px-2 py-1 font-serif text-sm italic hover:bg-muted"
                style={{ color: letterColour(l) }}
                aria-label={dir === 1 ? `add ${l}` : `add ${l} inverse`}
              >
                {l}
                {dir === -1 && <sup>−1</sup>}
              </button>
            )),
          )}
          <ActionButton onClick={backspace} disabled={!tokens(text).length}>
            Delete last
          </ActionButton>
          <ActionButton onClick={() => setText('')} disabled={!text}>
            Clear
          </ActionButton>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <ActionButton key={p.word} onClick={() => setText(p.word)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        {checked.ok && info ? (
          <DemoCallout>
            {`χ = ${info.vertices} − ${info.edges} + 1 = ${info.euler < 0 ? `−${-info.euler}` : info.euler}, and the surface is ${info.orientable ? 'orientable' : 'not orientable'}`}
            {`, so by the classification it is the ${/cross-caps$/.test(info.name) ? `surface with ${info.name}` : info.name}: ${normalForm(info.orientable, info.genus)}.`}
            {info.name === 'sphere' ? ' Only the sphere has χ = 2, and it is the only closed surface on which every loop shrinks to a point.' : ''}
          </DemoCallout>
        ) : (
          <DemoCallout tone="rose">{checked.ok ? '' : `Not a gluing word yet: ${checked.error}.`}</DemoCallout>
        )}
        <DemoNote>
          Each letter must label exactly two edges; they are glued so their arrows match. Edges are coloured by letter, and corners of one colour end up as one
          point of the surface, which is how V is counted. The reduction below starts from this word.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
