'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, FONT } from '@/components/CollatzConjecture/shared/chart';
import {
  DIOPHANTINE_PRESETS,
  DiophantineSearch,
  ModularSearch,
  parseEquation,
  polyToString,
  type DiophantineProgress,
  type ModularProgress,
  type Poly,
} from '@/lib/computation/diophantine';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';
import { useChunkLoop } from '../shared/useChunkLoop';

/**
 * Hilbert's tenth problem, attacked the only ways a program can: search ever larger boxes for an
 * integer solution, and look for a modulus with no solution at all (a proof that there is none).
 * Both run in chunks. Some equations defeat both, and MRDP says that is unavoidable.
 */

const MAX_RADIUS = 400;

export function DiophantineDemo({ chunk = 30_000, maxRadius = MAX_RADIUS }: { chunk?: number; maxRadius?: number }) {
  const [text, setText] = useState(DIOPHANTINE_PRESETS[0].equation);
  const [preset, setPreset] = useState(DIOPHANTINE_PRESETS[0].id);
  const parsed = useMemo((): { poly: Poly | null; error: string | null } => {
    try {
      return { poly: parseEquation(text), error: null };
    } catch (e) {
      return { poly: null, error: (e as Error).message };
    }
  }, [text]);
  const box = useRef<HTMLDivElement>(null);
  const searches = useRef<{ box: DiophantineSearch; mod: ModularSearch } | null>(null);
  const [boxP, setBoxP] = useState<DiophantineProgress | null>(null);
  const [modP, setModP] = useState<ModularProgress | null>(null);
  const [running, setRunning] = useState(false);

  const reset = () => {
    searches.current = null;
    setBoxP(null);
    setModP(null);
    setRunning(false);
  };

  useChunkLoop(box, running, () => {
    const s = searches.current;
    if (!s) return false;
    const m = s.mod.advance(chunk / 2);
    const b = s.box.advance(chunk);
    setModP(m);
    setBoxP(b);
    const boxDone = b.status !== 'searching' || b.solutions.length >= 12;
    const modDone = m.status !== 'searching';
    if (m.status === 'obstruction' || (boxDone && modDone)) {
      setRunning(false);
      return false;
    }
    return true;
  });

  const start = () => {
    if (!parsed.poly) return;
    if (!searches.current) searches.current = { box: new DiophantineSearch(parsed.poly, maxRadius, 12), mod: new ModularSearch(parsed.poly, 40) };
    setRunning(true);
  };

  const poly = parsed.poly;
  const vars = poly?.vars ?? [];
  const sols = boxP?.solutions ?? [];
  const radius = boxP ? Math.max(0, boxP.radius) : 0;
  const fmt = (v: number) => v.toLocaleString('en-US');
  const obstruction = modP?.status === 'obstruction' ? modP.modulus : null;
  const presetNote = DIOPHANTINE_PRESETS.find((p) => p.id === preset)?.note;

  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  let callout: string;
  if (parsed.error) callout = 'Fix the equation above. Use single-letter variables, whole numbers, +, −, × (or juxtaposition), ^ and brackets.';
  else if (!boxP) callout = `${presetNote ? `${presetNote} ` : ''}Press Search: one search tries every integer point in growing boxes, the other looks for a modulus in which the equation has no solution.`;
  else if (sols.length > 0) {
    tone = 'emerald';
    callout = `Solution found: (${vars.join(', ')}) = (${sols[0].join(', ')}). A search like this will find a solution whenever one exists, given time; that is why “has a solution” is semi-decidable.`;
  } else if (obstruction) {
    tone = 'rose';
    callout = `No solutions at all: the equation has none modulo ${obstruction}, checked for all ${fmt(obstruction ** vars.length)} residues, so it has none in the integers. The box search alone could never have shown this.`;
  } else if (running || boxP.status === 'searching' || modP?.status === 'searching') {
    const boxText = boxP.radius < 0 ? 'No box finished yet.' : `Every point with all coordinates between −${radius} and ${radius} fails.`;
    const modText = modP?.status === 'searching' ? `Mod ${modP.modulus}: still looking for a modulus with no solution.` : 'Every modulus tried has a solution.';
    callout = `${running ? '' : 'Paused. '}${boxText} ${modText}`;
  } else {
    tone = 'orange';
    const lastModulus = modP?.witnesses[modP.witnesses.length - 1]?.modulus ?? 1;
    callout = `Both searches gave up: no solution with coordinates up to ${radius} in size, and a solution modulo every m from 2 to ${lastModulus}. Neither is a proof. By the MRDP theorem, no program settles every equation; some will always slip through like this.`;
  }

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="font-mono text-sm" style={{ color: INK.machine }}>
          {poly ? polyToString(poly) : '…'}
        </p>
        <PixelSvg height={(w) => Math.min(w, 300)} label={`Searched box up to ${radius} with ${sols.length} solutions shown (first two coordinates).`}>
          {(w, h) => {
            const R = Math.max(4, radius, ...sols.flat().map((v) => Math.abs(v)));
            const size = Math.min(w, h) - 24;
            const x0 = (w - size) / 2;
            const y0 = 12;
            const sc = size / (2 * R + 1);
            const px = (v: number) => x0 + (v + R + 0.5) * sc;
            const py = (v: number) => y0 + (R - v + 0.5) * sc;
            const r = Math.max(0, radius);
            return (
              <>
                <rect x={x0} y={y0} width={size} height={size} fill={INK.panel} />
                <rect x={px(-r) - sc / 2} y={py(r) - sc / 2} width={(2 * r + 1) * sc} height={(2 * r + 1) * sc} fill="rgba(45, 212, 191, 0.18)" stroke={INK.machine} strokeWidth={1} />
                <line x1={px(0)} x2={px(0)} y1={y0} y2={y0 + size} stroke={INK.axis} strokeWidth={0.6} />
                <line x1={x0} x2={x0 + size} y1={py(0)} y2={py(0)} stroke={INK.axis} strokeWidth={0.6} />
                {sols.map((s, i) => (
                  <circle key={i} cx={px(s[0])} cy={py(s[1] ?? 0)} r={Math.max(3, Math.min(6, sc / 2))} fill={INK.accept} />
                ))}
                <text x={x0 + size - 2} y={py(0) - 4} textAnchor="end" fontSize={FONT.tick} fill={INK.dim}>
                  {vars[0] ?? 'x'}
                </text>
                {vars[1] && (
                  <text x={px(0) + 4} y={y0 + FONT.tick} fontSize={FONT.tick} fill={INK.dim}>
                    {vars[1]}
                  </text>
                )}
                <text x={x0 + 4} y={y0 + size - 4} fontSize={FONT.tick} fill={INK.dim}>
                  ±{fmt(R)}
                </text>
              </>
            );
          }}
        </PixelSvg>
        {modP && (
          <div className="flex flex-wrap gap-1" aria-label="Moduli checked">
            {modP.witnesses.slice(-14).map((wt) => (
              <span key={wt.modulus} className="rounded px-1.5 py-0.5 font-mono text-xs" style={{ background: INK.panelLight, color: INK.dim }}>
                mod {wt.modulus}: ({wt.point.join(',')})
              </span>
            ))}
            {obstruction && (
              <span className="rounded px-1.5 py-0.5 font-mono text-xs" style={{ background: 'rgba(251, 113, 133, 0.2)', color: INK.reject }}>
                mod {obstruction}: no solution
              </span>
            )}
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Equation"
          options={DIOPHANTINE_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          value={preset}
          onValueChange={(id) => {
            setPreset(id);
            setText(DIOPHANTINE_PRESETS.find((p) => p.id === id)!.equation);
            reset();
          }}
        />
        <WordField
          label="Equation in whole numbers (up to 4 variables)"
          value={text}
          onChange={(t) => {
            setText(t);
            setPreset('');
            reset();
          }}
          error={parsed.error}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (running ? setRunning(false) : start())} disabled={!poly}>
            {running ? 'Pause' : boxP ? 'Continue' : 'Search'}
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`±${fmt(radius)}`} label="Box searched" />
          <DemoStat value={fmt(boxP?.tried ?? 0)} label="Points tried" />
          <DemoStat value={obstruction ? `mod ${obstruction}` : modP ? `${modP.modulus}` : '—'} label={obstruction ? 'No solution' : 'Modulus checking'} tone={obstruction ? 'rose' : undefined} />
        </div>
        {sols.length > 1 && (
          <p className="font-mono text-xs text-muted-foreground">
            Solutions found: {sols.map((s) => `(${s.join(', ')})`).join('  ')}
          </p>
        )}
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Points are tried shell by shell, so every solution is reached eventually; the page stops at ±{fmt(maxRadius)}. Arithmetic is exact, switching to whole-number BigInt
          arithmetic when values pass 2⁵³. Moduli are tried from 2 to 40.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
