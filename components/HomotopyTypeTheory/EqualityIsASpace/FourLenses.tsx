'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type ExprId = 'prod' | 'sum' | 'sigma' | 'pi' | 'id';
type LensId = 'logic' | 'sets' | 'spaces' | 'types';

const EXPRESSIONS: { id: ExprId; label: string }[] = [
  { id: 'prod', label: 'A × B' },
  { id: 'sum', label: 'A + B' },
  { id: 'sigma', label: 'Σ (x:A) B(x)' },
  { id: 'pi', label: 'Π (x:A) B(x)' },
  { id: 'id', label: 'a =_A b' },
];

const LENSES: { id: LensId; label: string }[] = [
  { id: 'logic', label: 'Logic' },
  { id: 'sets', label: 'Sets' },
  { id: 'spaces', label: 'Spaces' },
  { id: 'types', label: 'Types' },
];

const CARDS: Record<ExprId, Record<LensId, { notation: string; reading: string }>> = {
  prod: {
    logic: { notation: 'A ∧ B', reading: 'A and B — to prove it, prove both.' },
    sets: { notation: 'A × B', reading: 'The set of ordered pairs (a, b) with a from A and b from B.' },
    spaces: { notation: 'A × B', reading: 'The product space — a point here is a point of A together with a point of B.' },
    types: { notation: 'A × B', reading: 'The pair type — built by pairing, taken apart by the two projections.' },
  },
  sum: {
    logic: { notation: 'A ∨ B', reading: 'A or B — a proof commits to one side and brings evidence for it.' },
    sets: { notation: 'A ⊔ B', reading: 'The disjoint union — every element remembers which side it came from.' },
    spaces: { notation: 'A ⊔ B', reading: 'The two spaces laid side by side, sharing nothing.' },
    types: { notation: 'A + B', reading: 'The sum type — every element is inl(a) or inr(b), and you can tell which.' },
  },
  sigma: {
    logic: { notation: '∃ (x : A). B(x)', reading: 'There exists — a witness x together with evidence that B holds of it.' },
    sets: { notation: '{ (x, y) | x ∈ A, y ∈ B(x) }', reading: 'The set of dependent pairs — the second coordinate ranges over a set that varies with the first.' },
    spaces: { notation: 'total space of B over A', reading: 'All the fibers B(x) glued together over the base A.' },
    types: { notation: 'Σ (x:A) B(x)', reading: 'The dependent pair type — (x, y) where the type of y depends on x.' },
  },
  pi: {
    logic: { notation: '∀ (x : A). B(x)', reading: 'For all — evidence of B(x) for every single x, uniformly.' },
    sets: { notation: '∏ (x ∈ A) B(x)', reading: 'A choice function — pick one element of B(x) for each x.' },
    spaces: { notation: 'space of sections of B', reading: 'A continuous choice of one point in each fiber — a curve threading every fiber exactly once.' },
    types: { notation: 'Π (x:A) B(x)', reading: 'The dependent function type — λx.f(x), whose output type varies with the input.' },
  },
  id: {
    logic: { notation: 'a = b', reading: 'The proposition that a equals b — classically, a bare yes or no.' },
    sets: { notation: 'a = b', reading: 'A fact about elements — when true, true in exactly one uninteresting way.' },
    spaces: { notation: 'Path_A(a, b)', reading: 'The space of paths in A from a to b — possibly empty, possibly rich.' },
    types: { notation: 'Id_A(a, b)', reading: 'The identity type — refl inhabits Id_A(a, a), and there may be more.' },
  },
};

/** Small pictogram vocabulary, drawn with currentColor plus a violet accent. */
function Pictogram({ expr, lens }: { expr: ExprId; lens: LensId }) {
  const accent = 'var(--color-violet-500)';
  const dim = 'currentColor';

  const fiberBase = (
    <line x1={20} y1={82} x2={140} y2={82} stroke={dim} strokeWidth={1.5} />
  );
  const fiberXs = [40, 70, 100, 130];

  let body: React.ReactNode = null;

  if (expr === 'prod') {
    if (lens === 'logic') {
      body = (
        <>
          <rect x={22} y={30} width={44} height={36} rx={6} fill="none" stroke={dim} />
          <rect x={94} y={30} width={44} height={36} rx={6} fill="none" stroke={dim} />
          <text x={44} y={24} textAnchor="middle" fontSize={11} fill={dim}>A</text>
          <text x={116} y={24} textAnchor="middle" fontSize={11} fill={dim}>B</text>
          <path d="M 36 48 l 6 7 l 11 -14" fill="none" stroke={accent} strokeWidth={2.5} />
          <path d="M 108 48 l 6 7 l 11 -14" fill="none" stroke={accent} strokeWidth={2.5} />
        </>
      );
    } else if (lens === 'sets') {
      body = (
        <>
          {[0, 1, 2].map((i) =>
            [0, 1, 2].map((j) => (
              <circle key={`${i}-${j}`} cx={55 + i * 25} cy={25 + j * 22} r={3.5} fill={i === 1 && j === 1 ? accent : dim} />
            ))
          )}
          <text x={80} y={94} textAnchor="middle" fontSize={10} fill={dim}>A →</text>
          <text x={30} y={50} textAnchor="middle" fontSize={10} fill={dim}>B ↑</text>
        </>
      );
    } else if (lens === 'spaces') {
      body = (
        <>
          <rect x={45} y={20} width={80} height={52} rx={3} fill={accent} opacity={0.25} stroke={accent} />
          <line x1={45} y1={84} x2={125} y2={84} stroke={dim} strokeWidth={2} />
          <line x1={33} y1={20} x2={33} y2={72} stroke={dim} strokeWidth={2} />
          <text x={85} y={97} textAnchor="middle" fontSize={10} fill={dim}>A</text>
          <text x={24} y={50} textAnchor="middle" fontSize={10} fill={dim}>B</text>
        </>
      );
    } else {
      body = (
        <>
          <rect x={35} y={32} width={90} height={32} rx={8} fill="none" stroke={accent} strokeWidth={1.5} />
          <text x={80} y={53} textAnchor="middle" fontSize={14} fontFamily="monospace" fill={dim}>( a , b )</text>
        </>
      );
    }
  } else if (expr === 'sum') {
    const blobs = (
      <>
        <ellipse cx={50} cy={48} rx={26} ry={20} fill="none" stroke={dim} />
        <ellipse cx={112} cy={48} rx={22} ry={24} fill="none" stroke={dim} />
        <text x={50} y={18} textAnchor="middle" fontSize={11} fill={dim}>A</text>
        <text x={112} y={12} textAnchor="middle" fontSize={11} fill={dim}>B</text>
      </>
    );
    if (lens === 'logic') {
      body = (
        <>
          {blobs}
          <path d="M 42 46 l 6 7 l 11 -14" fill="none" stroke={accent} strokeWidth={2.5} />
          <text x={80} y={90} textAnchor="middle" fontSize={10} fill={dim}>this one, with evidence</text>
        </>
      );
    } else if (lens === 'sets' || lens === 'spaces') {
      body = (
        <>
          {blobs}
          {lens === 'sets' && (
            <>
              <circle cx={44} cy={48} r={3} fill={accent} />
              <circle cx={58} cy={42} r={3} fill={dim} />
              <circle cx={108} cy={44} r={3} fill={dim} />
              <circle cx={118} cy={56} r={3} fill={dim} />
            </>
          )}
          <text x={80} y={90} textAnchor="middle" fontSize={10} fill={dim}>side by side, no overlap</text>
        </>
      );
    } else {
      body = (
        <>
          <rect x={28} y={26} width={104} height={20} rx={6} fill={accent} opacity={0.2} stroke={accent} />
          <text x={80} y={40} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={dim}>inl(a)</text>
          <rect x={28} y={54} width={104} height={20} rx={6} fill="none" stroke={dim} />
          <text x={80} y={68} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={dim}>inr(b)</text>
        </>
      );
    }
  } else if (expr === 'sigma') {
    if (lens === 'types') {
      body = (
        <>
          <rect x={30} y={32} width={100} height={32} rx={8} fill="none" stroke={accent} strokeWidth={1.5} />
          <text x={80} y={53} textAnchor="middle" fontSize={13} fontFamily="monospace" fill={dim}>( x , y )</text>
          <text x={80} y={86} textAnchor="middle" fontSize={10} fontFamily="monospace" fill={dim}>y : B(x)</text>
        </>
      );
    } else {
      body = (
        <>
          {lens === 'spaces' && (
            <path
              d="M 32 78 C 40 30 64 22 70 20 C 96 14 118 30 138 26 L 138 78 Z"
              fill={accent}
              opacity={0.18}
            />
          )}
          {fiberBase}
          {fiberXs.map((x, i) => (
            <line key={x} x1={x} y1={78} x2={x} y2={26 - i * 2 + (i % 2) * 8} stroke={dim} strokeWidth={1.5} />
          ))}
          {lens === 'logic' ? (
            <>
              <circle cx={70} cy={45} r={4.5} fill={accent} />
              <text x={70} y={16} textAnchor="middle" fontSize={10} fill={dim}>one witness is enough</text>
            </>
          ) : lens === 'sets' ? (
            <>
              {fiberXs.map((x, i) =>
                [0, 1, 2].slice(0, 1 + (i % 3)).map((j) => (
                  <circle key={`${x}-${j}`} cx={x} cy={64 - j * 16} r={3} fill={accent} />
                ))
              )}
            </>
          ) : (
            <text x={80} y={14} textAnchor="middle" fontSize={10} fill={dim}>the total space</text>
          )}
          <text x={148} y={86} fontSize={10} fill={dim}>A</text>
        </>
      );
    }
  } else if (expr === 'pi') {
    if (lens === 'types') {
      body = (
        <>
          <text x={80} y={42} textAnchor="middle" fontSize={14} fontFamily="monospace" fill={dim}>λ x ↦ f(x)</text>
          <line x1={45} y1={60} x2={108} y2={60} stroke={accent} strokeWidth={1.5} markerEnd="url(#fourLensArrow)" />
          <text x={40} y={64} textAnchor="end" fontSize={11} fontFamily="monospace" fill={dim}>x</text>
          <text x={122} y={64} fontSize={11} fontFamily="monospace" fill={dim}>f(x)</text>
        </>
      );
    } else {
      body = (
        <>
          {fiberBase}
          {fiberXs.map((x) => (
            <line key={x} x1={x} y1={78} x2={x} y2={22} stroke={dim} strokeWidth={1.5} />
          ))}
          {lens === 'logic' ? (
            fiberXs.map((x) => (
              <path key={x} d={`M ${x - 6} 44 l 4 5 l 8 -10`} fill="none" stroke={accent} strokeWidth={2.5} />
            ))
          ) : lens === 'sets' ? (
            fiberXs.map((x, i) => <circle key={x} cx={x} cy={[52, 34, 60, 42][i]} r={4} fill={accent} />)
          ) : (
            <>
              <path d="M 28 56 C 50 30 90 66 138 38" fill="none" stroke={accent} strokeWidth={2.5} />
              {fiberXs.map((x, i) => (
                <circle key={x} cx={x} cy={[43.5, 47.5, 51.5, 39][i]} r={3.5} fill={accent} />
              ))}
              <text x={80} y={16} textAnchor="middle" fontSize={10} fill={dim}>a section: one point per fiber</text>
            </>
          )}
          <text x={148} y={86} fontSize={10} fill={dim}>A</text>
        </>
      );
    }
  } else {
    // identity type
    if (lens === 'logic') {
      body = (
        <>
          <text x={70} y={52} textAnchor="middle" fontSize={16} fontFamily="monospace" fill={dim}>a = b</text>
          <path d="M 100 44 l 6 7 l 11 -14" fill="none" stroke={accent} strokeWidth={2.5} />
          <text x={80} y={82} textAnchor="middle" fontSize={10} fill={dim}>true or false — nothing more</text>
        </>
      );
    } else if (lens === 'sets') {
      body = (
        <>
          <circle cx={80} cy={48} r={5} fill={accent} />
          <text x={52} y={32} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={dim}>a</text>
          <text x={110} y={32} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={dim}>b</text>
          <line x1={58} y1={36} x2={74} y2={44} stroke={dim} strokeWidth={1} />
          <line x1={104} y1={36} x2={86} y2={44} stroke={dim} strokeWidth={1} />
          <text x={80} y={82} textAnchor="middle" fontSize={10} fill={dim}>two names, one element</text>
        </>
      );
    } else if (lens === 'spaces') {
      body = (
        <>
          <circle cx={35} cy={52} r={4.5} fill={dim} />
          <circle cx={125} cy={52} r={4.5} fill={dim} />
          <text x={35} y={72} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={dim}>a</text>
          <text x={125} y={72} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={dim}>b</text>
          <path d="M 35 52 C 55 18 105 18 125 52" fill="none" stroke={accent} strokeWidth={2.5} />
          <path d="M 35 52 C 60 78 100 78 125 52" fill="none" stroke={accent} strokeWidth={1.5} strokeDasharray="4 3" opacity={0.7} />
          <text x={80} y={22} textAnchor="middle" fontSize={10} fill={dim}>a path — maybe several</text>
        </>
      );
    } else {
      body = (
        <>
          <circle cx={62} cy={54} r={4.5} fill={dim} />
          <text x={62} y={76} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={dim}>a</text>
          <path d="M 66 50 C 84 28 104 38 96 54 C 90 66 74 64 67 57" fill="none" stroke={accent} strokeWidth={2.5} />
          <text x={116} y={32} fontSize={11} fontFamily="monospace" fill={dim}>refl</text>
        </>
      );
    }
  }

  return (
    <svg viewBox="0 0 160 100" className="w-40 h-25 shrink-0" aria-hidden="true">
      <defs>
        <marker id="fourLensArrow" markerWidth={8} markerHeight={8} refX={6} refY={3} orient="auto">
          <path d="M 0 0 L 6 3 L 0 6 z" fill={accent} />
        </marker>
      </defs>
      {body}
    </svg>
  );
}

/**
 * The HoTT book's Table 1 made interactive: one expression, four readings.
 * Pick a formal expression and a lens; the same symbols become a logical
 * connective, a set construction, a space, and a type.
 */
export function FourLenses({ className = '' }: { className?: string }) {
  const [expr, setExpr] = useState<ExprId>('id');
  const [lens, setLens] = useState<LensId>('spaces');
  const card = CARDS[expr][lens];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs uppercase tracking-wide text-muted-foreground mr-1">
          Expression
        </span>
        {EXPRESSIONS.map((e) => (
          <ToggleButton
            pressed={e.id === expr}
            onPressedChange={() => setExpr(e.id)}
            size="default"
            key={e.id}
            className="font-mono"
          >
            <MathText>{e.label}</MathText>
          </ToggleButton>
        ))}
      </div>

      <div className="flex rounded-lg overflow-hidden border border-border w-fit">
        {LENSES.map((l) => (
          <ToggleButton
            pressed={l.id === lens}
            onPressedChange={() => setLens(l.id)}
            size="default"
            key={l.id}
          >
            <MathText>{l.label}</MathText>
          </ToggleButton>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6 rounded-lg border border-border bg-card p-6">
        <div className="flex-1 min-w-0 text-center sm:text-left">
          <div className="font-mono text-xl text-module mb-2">
            <MathText>{card.notation}</MathText>
          </div>
          <p className="text-sm text-foreground/80"><MathText>{card.reading}</MathText></p>
        </div>
        <div className="text-muted-foreground">
          <Pictogram expr={expr} lens={lens} />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        {LENSES.map((l) => (
          <button
            key={l.id}
            onClick={() => setLens(l.id)}
            className={`rounded-md px-2 py-2 border text-xs transition-colors ${
              l.id === lens
                ? 'border-violet-400 dark:border-violet-500 bg-primary/10'
                : 'border-border hover:border-violet-300 dark:hover:border-violet-700'
            }`}
          >
            <div className="text-muted-foreground uppercase tracking-wide text-[10px] mb-1">
              <MathText>{l.label}</MathText>
            </div>
            <div className="font-mono text-foreground/80 truncate">
              <MathText>{CARDS[expr][l.id].notation}</MathText>
            </div>
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        One formal expression, four readings. The bottom row shows the same expression in all
        four languages at once — the point of the Rosetta stone is that a single proof in type
        theory is simultaneously a construction in each column.
      </p>
    </div>
  );
}
