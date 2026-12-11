'use client';

import React, { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { analyse, formatWord, letterCounts, parseFaces, vertexClasses } from '@/lib/topology/surfaceWords';
import { PolygonWordView, letterColours } from '../GluingAndQuotients/PolygonWordView';

/**
 * Type one or more faces, separated by commas. The page glues them, then reads off V − E + F,
 * orientability and boundary circles, and names the surface in the classification.
 */

const PRESETS = [
  { value: 'abc, aed⁻¹, bfe⁻¹, c⁻¹fd⁻¹', label: 'Tetrahedron' },
  { value: 'aba⁻¹b⁻¹cdc⁻¹d⁻¹', label: 'Two handles' },
  { value: 'abcda⁻¹b⁻¹c⁻¹d⁻¹', label: 'Octagon' },
  { value: 'abcabc', label: 'Hexagon' },
  { value: 'aabbcc', label: 'Three crosscaps' },
  { value: 'abcb', label: 'Möbius band' },
  { value: 'aba⁻¹b⁻¹c', label: 'Torus with a hole' },
  { value: 'ab, b⁻¹c, c⁻¹a⁻¹', label: 'Three bigons' },
];

export function ClassifyWords() {
  const [text, setText] = useState(PRESETS[0].value);
  const parsed = useMemo(() => parseFaces(text), [text]);
  const faces = useMemo(() => (parsed.ok ? parsed.faces : []), [parsed]);
  const info = useMemo(() => (faces.length ? analyse(faces) : null), [faces]);
  const classes = useMemo(() => (faces.length ? vertexClasses(faces) : []), [faces]);
  const totals = useMemo(() => letterCounts(faces), [faces]);
  const colours = useMemo(() => letterColours(faces.flat().map((x) => x.label)), [faces]);
  const cols = faces.length === 1 ? 'grid-cols-1' : faces.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3';

  let callout: string;
  if (!parsed.ok) callout = parsed.error;
  else if (!info) callout = '';
  else if (info.pieces > 1) callout = `These faces share no letters across ${info.pieces} groups, so they make ${info.pieces} separate surfaces. Use a letter in two faces to glue them.`;
  else {
    const base = `V − E + F = ${info.V} − ${info.E} + ${info.F} = ${info.chi}. `;
    const holes = info.boundary ? ` Capping its ${info.boundary === 1 ? 'boundary circle' : `${info.boundary} boundary circles`} with discs raises χ to ${info.chi + info.boundary}.` : '';
    const which = info.orientable && info.genus === 0
      ? 'It is orientable with no handles: a sphere, possibly with holes.'
      : info.orientable
      ? `It is orientable, so it is a sphere with ${info.genus} handle${info.genus === 1 ? '' : 's'}: genus g = (2 − χ)/2 = ${info.genus}.`
      : `It is non-orientable, so it is a sphere with ${info.genus} crosscap${info.genus === 1 ? '' : 's'}: k = 2 − χ = ${info.genus}.`;
    callout = `${base}${holes} ${which} The surface is the ${info.name}, and its normal form is ${info.normalForm}.`;
  }

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_16rem]">
        <div className={`grid ${cols} gap-2 p-3`}>
          {faces.map((f, i) => (
            <PolygonWordView
              key={i}
              word={f}
              colours={colours}
              cornerClasses={classes[i]}
              letterTotals={totals}
              size={faces.length === 1 ? 340 : 200}
              ariaLabel={`Face ${i + 1}: ${formatWord(f)}. Corners that become the same point share a colour.`}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 content-start gap-3 p-4 md:grid-cols-1">
          <DemoStat value={info ? info.chi : '—'} label={info ? `χ = ${info.V} points − ${info.E} edges + ${info.F} face${info.F === 1 ? '' : 's'}` : 'χ'} />
          <DemoStat value={info ? (info.orientable ? 'yes' : 'no') : '—'} label="Orientable" tone={info && !info.orientable ? 'rose' : 'emerald'} />
          <DemoStat value={info ? info.boundary : '—'} label="Boundary circles" />
          <DemoStat value={info ? info.name : '—'} label="In the classification" tone="purple" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Example" options={PRESETS} value={PRESETS.find((p) => p.value === text)?.value ?? ''} onValueChange={setText} />
        <label className="flex items-center gap-2 text-sm">
          <span className="shrink-0 text-muted-foreground">Faces</span>
          <Input aria-label="Faces, separated by commas" value={text} onChange={(e) => setText(e.target.value)} className="font-mono" spellCheck={false} />
        </label>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>One word per face, separated by commas; a⁻¹ can be typed as a′ or as a capital A. Every letter may be used once (boundary) or twice (glued).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
