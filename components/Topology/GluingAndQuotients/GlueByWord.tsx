'use client';

import React, { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { analyse, displayLabel, formatWord, letterCounts, parseFaces, vertexClasses, type Word } from '@/lib/topology/surfaceWords';
import { PolygonWordView, letterColours, vertexColour } from './PolygonWordView';

/**
 * Glue the edges of a polygon by a word. The corners that end up as the same point share a colour,
 * and the surface's Euler characteristic, orientability and name are read off the word.
 */

const PRESETS: { value: string; label: string }[] = ['aba⁻¹b⁻¹', 'abab⁻¹', 'abab', 'abb⁻¹a⁻¹', 'aa', 'aa⁻¹', 'abcb', 'abcb⁻¹', 'abca⁻¹b⁻¹c⁻¹'].map((w) => ({
  value: w,
  label: w,
}));

function story(word: string, name: string, orientable: boolean, twisted: string | null, V: number, n: number): string {
  if (word === 'aba⁻¹b⁻¹') return 'Glue the a edges and the square rolls into a tube; glue the b edges and the tube’s ends meet with no twist. All four corners become one point: the torus.';
  if (word === 'abab⁻¹') return 'The b edges glue into a tube, but the a edges point opposite ways round it, so the tube must meet itself from the inside: the Klein bottle. In three dimensions that needs the tube to pass through its own wall.';
  if (word === 'abab') return 'Both pairs are twisted. The corners fall into two points, and the surface is the projective plane: the same surface as a disc with opposite rim points glued (aa).';
  if (word === 'abcb') return 'Only b is glued, with a twist: a strip whose ends meet after a half turn. a and c stay free and join into one boundary circle: the Möbius band.';
  if (word === 'abcb⁻¹') return 'Only b is glued, without a twist: the square rolls into a tube with two separate boundary circles, a and c. This is the annulus.';
  if (word === 'aa⁻¹' || word === 'abb⁻¹a⁻¹') return 'Each pair folds shut like a zip, because the letters are next to each other and point opposite ways. The polygon closes up into a sphere.';
  if (word === 'aa') return 'A two-sided polygon with both edges pointing the same way round: every rim point is glued to the opposite one. This is the projective plane.';
  const rest = orientable ? 'No gluing reverses orientation, so the surface is orientable.' : `${twisted ? `The two ${displayLabel(twisted)} edges point the same way round the polygon, a twist, ` : ''}so the surface is non-orientable.`;
  return `${n} edges, ${V === 1 ? 'all corners one point' : `corners in ${V} points`}. ${rest} It is the ${name}.`;
}

export function GlueByWord() {
  const [text, setText] = useState('aba⁻¹b⁻¹');
  const [highlight, setHighlight] = useState<string | null>(null);
  const parsed = useMemo(() => parseFaces(text), [text]);
  const word: Word | null = parsed.ok && parsed.faces.length === 1 ? parsed.faces[0] : null;
  const error = !parsed.ok ? parsed.error : parsed.faces.length > 1 ? 'This demo glues one polygon. Several faces can be classified in The Classification of Surfaces.' : null;
  const info = useMemo(() => (word ? analyse([word]) : null), [word]);
  const classes = useMemo(() => (word ? vertexClasses([word])[0] : []), [word]);
  const colours = useMemo(() => letterColours(word ? word.map((x) => x.label) : []), [word]);
  const counts = word ? letterCounts([word]) : new Map<string, number>();
  const pairs = word ? [...counts.entries()].filter(([, c]) => c === 2).map(([l]) => l) : [];
  const preset = PRESETS.find((p) => p.value === text)?.value;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_16rem]">
        <div className="p-3">
          {word ? (
            <PolygonWordView
              word={word}
              colours={colours}
              highlight={highlight}
              onEdgeClick={(k) => setHighlight((h) => (h === word[k].label ? null : word[k].label))}
              size={360}
              ariaLabel={`A ${word.length}-sided polygon labelled ${formatWord(word)}. Corners glued to the same point share a colour.`}
            />
          ) : (
            <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">{error}</div>
          )}
        </div>
        <div className="grid grid-cols-2 content-start gap-3 p-4 md:grid-cols-1">
          <DemoStat value={info ? `${info.V} − ${info.E} + ${info.F} = ${info.chi}` : '—'} label="Euler characteristic χ = V − E + F" />
          <DemoStat value={info ? (info.orientable ? 'yes' : 'no') : '—'} label="Orientable" tone={info && !info.orientable ? 'rose' : 'emerald'} />
          <DemoStat value={info ? info.boundary : '—'} label="Boundary circles" />
          <DemoStat value={info ? info.name : '—'} label="The surface" tone="purple" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Word" options={PRESETS} value={preset ?? ''} onValueChange={(v) => { setText(v); setHighlight(null); }} />
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
            <span className="shrink-0 text-muted-foreground">Word</span>
            <Input aria-label="Polygon word" value={text} onChange={(e) => { setText(e.target.value); setHighlight(null); }} className="font-mono" spellCheck={false} />
          </label>
          <ActionButton onClick={() => { setText('aba⁻¹b⁻¹cdc⁻¹d⁻¹'); setHighlight(null); }}>Genus 2</ActionButton>
          <ActionButton onClick={() => { setText('aabbcc'); setHighlight(null); }}>Three crosscaps</ActionButton>
        </div>
        {word && classes.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {Array.from(new Set(classes)).map((c) => (
              <span key={c} className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: vertexColour(c) }} />
                point {c + 1}: {classes.filter((x) => x === c).length} corner{classes.filter((x) => x === c).length === 1 ? '' : 's'}
              </span>
            ))}
            {pairs.length > 0 && <span>Click an edge to pick out its partner.</span>}
          </div>
        )}
        <DemoCallout>
          {!word || !info
            ? error
            : highlight && counts.get(highlight) === 2
              ? (() => {
                  const occ = word.map((x, k) => ({ x, k })).filter(({ x }) => x.label === highlight);
                  const twisted = occ[0].x.e === occ[1].x.e;
                  return `The two ${displayLabel(highlight)} edges are glued with their arrows matched. Reading round the polygon they point ${twisted ? 'the same way, so the gluing turns the surface over: a twist, and the surface is non-orientable' : 'opposite ways, the way an ordinary tube or torus is glued, with no twist'}.`;
                })()
              : highlight
                ? `${displayLabel(highlight)} is used only once, so it is not glued to anything: it becomes part of the boundary.`
                : story(text.replace(/\s+/g, ''), info.name, info.orientable, info.twistedLetter, info.V, word.length)}
        </DemoCallout>
        <DemoNote>
          Type any word, one letter per edge read anticlockwise from the bottom; a⁻¹ (or a′, or a capital A) means the arrow points backwards. A letter used twice is glued;
          once, it is boundary. Corners are matched by following the arrows: the tails of glued edges meet, and so do their heads.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
