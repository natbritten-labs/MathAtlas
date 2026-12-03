'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { getCurve } from '@/lib/langlands/elliptic';
import {
  CHARACTER_IDS,
  DEGREE_TWO_IDS,
  SYMMETRIC_SQUARE_IDS,
  type Complex,
  type SatakeDatum,
  agreementCount,
  archimedeanFactor,
  differenceTable,
  firstDifference,
  hasEtaQuotient,
  localPolynomial,
  objectName,
  satakeObject,
} from '@/lib/langlands/local-global';
import { INK } from '../shared/canvas';
import { formatFixed, formatSigned } from './format';

/**
 * A wall of tiles, one for each prime up to 199 and one for the place ∞. Each
 * tile shows the eigenvalues of the object's matrix at that prime as dots on
 * the unit circle. Selecting a tile writes out its Euler factor; choosing a
 * second object finds the first prime at which the two differ, even after any
 * finite set of tiles has been blanked out.
 */

const MAX_PRIME = 199;
const MAIN_IDS = ['zeta', 'chi4', 'chi5', '11a', '37a', 'delta', 'sym2-11a'];
const NONE = 'none';

type Selection = number | 'inf';

function sameDegreeIds(degree: number): readonly string[] {
  if (degree === 1) return CHARACTER_IDS;
  if (degree === 2) return DEGREE_TWO_IDS;
  return SYMMETRIC_SQUARE_IDS;
}

function describe(id: string): string {
  if (id === 'zeta') return 'the Riemann zeta function';
  if (id === 'chi4') return 'the Dirichlet character modulo 4';
  if (id === 'chi5') return 'a Dirichlet character modulo 5 of order 4';
  if (id === 'delta') return 'Ramanujan’s Δ, the cusp form of weight 12';
  if (id.startsWith('sym2-')) return `the symmetric square of the elliptic curve ${id.slice(5)}`;
  return `the elliptic curve ${id}`;
}

function formatComplex(z: Complex, digits = 3): string {
  if (Math.abs(z.im) < 1e-12) return formatFixed(z.re, digits);
  if (Math.abs(z.re) < 1e-12) return Math.abs(Math.abs(z.im) - 1) < 1e-12 ? (z.im < 0 ? '−i' : 'i') : `${formatFixed(z.im, digits)}i`;
  return `${formatFixed(z.re, digits)} ${z.im < 0 ? '−' : '+'} ${Math.abs(z.im).toFixed(digits)}i`;
}

/** The sign and magnitude of one coefficient of det(1 − A T), for writing "… − 0.756·7^(−s)". */
function coefficientParts(c: Complex): { sign: string; body: string } {
  const real = Math.abs(c.im) < 1e-12;
  const imaginary = Math.abs(c.re) < 1e-12;
  if (real) {
    const magnitude = Math.abs(c.re);
    return { sign: c.re < 0 ? '−' : '+', body: Math.abs(magnitude - 1) < 1e-12 ? '' : `${magnitude.toFixed(4)}·` };
  }
  if (imaginary) {
    const magnitude = Math.abs(c.im);
    return { sign: c.im < 0 ? '−' : '+', body: Math.abs(magnitude - 1) < 1e-12 ? 'i·' : `${magnitude.toFixed(4)}i·` };
  }
  return { sign: '+', body: `(${formatComplex(c, 4)})·` };
}

function EulerFactor({ datum }: { datum: SatakeDatum }) {
  const poly = localPolynomial(datum);
  if (poly.length === 1) return <>1</>;
  return (
    <>
      1 / (1
      {poly.slice(1).map((c, i) => {
        const k = i + 1;
        const { sign, body } = coefficientParts(c);
        return (
          <React.Fragment key={k}>
            {' '}
            {sign} {body}
            {datum.p}
            <sup>−{k === 1 ? '' : k}s</sup>
          </React.Fragment>
        );
      })}
      )
    </>
  );
}

/** A diagonal matrix in brackets. */
function DiagonalMatrix({ entries, colour }: { entries: string[]; colour: string }) {
  const n = entries.length;
  if (n === 0) return <span className="font-mono text-sm" style={{ color: INK.bad }}>no matrix: every eigenvalue is lost</span>;
  return (
    <div
      className="inline-grid gap-x-3 gap-y-1 rounded-sm border-x-2 px-2 py-1 font-mono text-xs"
      style={{ gridTemplateColumns: `repeat(${n}, auto)`, borderColor: colour }}
    >
      {entries.flatMap((entry, i) =>
        entries.map((_, j) => (
          <span key={`${i}-${j}`} className="whitespace-nowrap text-center" style={{ color: i === j ? colour : INK.muted }}>
            {i === j ? entry : '0'}
          </span>
        )),
      )}
    </div>
  );
}

interface TileProps {
  datum: SatakeDatum;
  colour: string;
  other: SatakeDatum | null;
  form: SatakeDatum | null;
  selected: boolean;
  blanked: boolean;
  first: boolean;
  onClick: () => void;
}

const CX = 32;
const CY = 30;
const R = 21;

function Tile({ datum, colour, other, form, selected, blanked, first, onClick }: TileProps) {
  const agrees = form !== null && form.key === datum.key;
  const border = selected ? INK.accent : first ? INK.truth : datum.bad ? INK.bad : agrees ? INK.match : 'rgba(148, 163, 184, 0.22)';
  const at = (z: Complex): [number, number] => [CX + R * z.re, CY - R * z.im];
  const words = blanked
    ? 'blanked out'
    : datum.bad
      ? `ramified, ${datum.eigenvalues.length} eigenvalues`
      : `eigenvalues ${datum.eigenvalues.map((z) => formatComplex(z, 2)).join(' and ')}`;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={`Prime ${datum.p}: ${words}${first ? '. First prime where the two objects differ' : ''}`}
      className="rounded-md"
      style={{
        border: `${selected || first ? 2 : 1}px solid ${border}`,
        background: blanked ? 'rgba(148, 163, 184, 0.08)' : first ? INK.accentSoft : datum.bad ? INK.badSoft : INK.panel,
      }}
    >
      <svg viewBox="0 0 64 74" className="block w-full" aria-hidden="true">
        {blanked ? (
          <>
            <line x1="12" y1="10" x2="52" y2="50" stroke={INK.muted} strokeWidth="1.5" />
            <line x1="52" y1="10" x2="12" y2="50" stroke={INK.muted} strokeWidth="1.5" />
          </>
        ) : (
          <>
            <circle cx={CX} cy={CY} r={R} fill="none" stroke={datum.bad ? INK.bad : INK.axis} strokeWidth="1" strokeDasharray={datum.bad ? '3 3' : undefined} />
            <line x1={CX - R} y1={CY} x2={CX + R} y2={CY} stroke={INK.grid} strokeWidth="1" />
            {datum.eigenvalues.map((z, i) => {
              const [x, y] = at(z);
              return (
                <g key={i}>
                  <line x1={CX} y1={CY} x2={x} y2={y} stroke={datum.bad ? INK.bad : colour} strokeWidth="1" opacity="0.45" />
                  <circle cx={x} cy={y} r="4" fill={datum.bad ? INK.bad : colour} />
                </g>
              );
            })}
            {form?.eigenvalues.map((z, i) => {
              const [x, y] = at(z);
              return <circle key={`f${i}`} cx={x} cy={y} r="6.5" fill="none" stroke={INK.automorphic} strokeWidth="1.6" />;
            })}
            {other?.eigenvalues.map((z, i) => {
              const [x, y] = at(z);
              return <circle key={`o${i}`} cx={x} cy={y} r="5.5" fill="none" stroke={INK.truth} strokeWidth="1.4" strokeDasharray="2.5 2" />;
            })}
          </>
        )}
        <text
          x={CX}
          y="68"
          textAnchor="middle"
          fontSize="12"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fill={blanked ? INK.muted : INK.text}
        >
          {datum.p}
        </text>
      </svg>
    </button>
  );
}

export function OneMatrixPerPrime() {
  const [objectId, setObjectId] = useState('11a');
  const [compareId, setCompareId] = useState<string>('14a');
  const [selected, setSelected] = useState<Selection>(7);
  const [blanked, setBlanked] = useState<ReadonlySet<number>>(() => new Set<number>());
  const [mode, setMode] = useState<'inspect' | 'blank'>('inspect');
  const [showForm, setShowForm] = useState(false);

  const main = useMemo(() => satakeObject(objectId, MAX_PRIME), [objectId]);
  const candidates = sameDegreeIds(main.degree).filter((id) => id !== objectId);
  const activeCompare = compareId !== NONE && candidates.includes(compareId) ? compareId : NONE;
  const other = useMemo(() => (activeCompare === NONE ? null : satakeObject(activeCompare, MAX_PRIME)), [activeCompare]);
  const canShowForm = hasEtaQuotient(objectId);
  const form = useMemo(
    () => (showForm && canShowForm ? satakeObject(objectId, MAX_PRIME, 'automorphic') : null),
    [showForm, canShowForm, objectId],
  );

  const degreeTwo = useMemo(() => DEGREE_TWO_IDS.map((id) => satakeObject(id, MAX_PRIME)), []);
  const table = useMemo(() => differenceTable(degreeTwo, blanked), [degreeTwo, blanked]);

  const colour = main.source === 'arithmetic' ? INK.galois : INK.automorphic;
  const first = other ? firstDifference(main, other, blanked) : null;
  const firstUnblanked = other ? firstDifference(main, other) : null;
  const remaining = main.primes.length - main.primes.filter((p) => blanked.has(p)).length;
  const agreeing = other ? agreementCount(main, other, blanked) : 0;
  const formAgreement = form ? agreementCount(main, form) : 0;
  const goodCount = main.data.filter((d) => !d.bad).length;
  const infinity = archimedeanFactor(main);

  const pick = (id: string) => {
    setObjectId(id);
    const degree = (CHARACTER_IDS as readonly string[]).includes(id) ? 1 : id.startsWith('sym2-') ? 3 : 2;
    const options = sameDegreeIds(degree).filter((v) => v !== id);
    if (!options.includes(compareId)) setCompareId(options[0] ?? NONE);
  };

  const toggleBlank = (p: number) => {
    const next = new Set(blanked);
    if (next.has(p)) next.delete(p);
    else next.add(p);
    setBlanked(next);
  };

  const onTile = (p: number) => {
    if (mode === 'blank') toggleBlank(p);
    else setSelected(p);
  };

  const datum = selected === 'inf' ? null : main.data[main.primes.indexOf(selected)];
  const otherDatum = other && selected !== 'inf' ? other.data[other.primes.indexOf(selected)] : null;
  const coefficientName = objectId === 'delta' ? `τ(${selected})` : `a_${selected}`;
  const weightRoot = main.weight === 2 ? '√p' : 'p^(11/2)';

  const mainOptions = [...MAIN_IDS, ...(MAIN_IDS.includes(objectId) ? [] : [objectId])];
  const sideWord = main.source === 'arithmetic' ? 'arithmetic' : 'automorphic';

  return (
    <DemoFrame>
      <div className="p-3 sm:p-4" style={{ background: INK.background, color: INK.text }}>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-sm">
            <span className="font-semibold" style={{ color: colour }}>
              {objectName(objectId)}
            </span>{' '}
            <span style={{ color: INK.dim }}>
              {describe(objectId)}: one {main.degree} × {main.degree} matrix for every prime
            </span>
          </div>
          {other && (
            <div className="text-xs" style={{ color: INK.dim }}>
              dashed white rings: {objectName(other.id)}
            </div>
          )}
        </div>

        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-12">
          <button
            type="button"
            onClick={() => setSelected('inf')}
            aria-pressed={selected === 'inf'}
            aria-label="The place at infinity: the Gamma factor"
            className="rounded-md"
            style={{
              border: `${selected === 'inf' ? 2 : 1}px solid ${selected === 'inf' ? INK.accent : 'rgba(148, 163, 184, 0.22)'}`,
              background: INK.panel,
            }}
          >
            <svg viewBox="0 0 64 74" className="block w-full" aria-hidden="true">
              <text x={CX} y="40" textAnchor="middle" fontSize="28" fontFamily="ui-serif, Georgia, serif" fill={INK.accent}>
                Γ
              </text>
              <text x={CX} y="68" textAnchor="middle" fontSize="13" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill={INK.text}>
                ∞
              </text>
            </svg>
          </button>
          {main.data.map((d, i) => (
            <Tile
              key={d.p}
              datum={d}
              colour={colour}
              other={other ? other.data[i] : null}
              form={form ? form.data[i] : null}
              selected={selected === d.p}
              blanked={blanked.has(d.p)}
              first={first === d.p}
              onClick={() => onTile(d.p)}
            />
          ))}
        </div>

        {/* the selected tile, written out */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2" aria-live="polite">
          <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: INK.accentSoft }}>
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.accent }}>
              {selected === 'inf' ? 'The matrix at infinity' : `The matrix at p = ${selected}`}
            </div>
            {selected === 'inf' || !datum ? (
              <div className="mt-2 space-y-2 text-xs" style={{ color: INK.dim }}>
                <div className="font-mono text-base" style={{ color: INK.text }}>
                  <MathText>{infinity.label}</MathText>
                </div>
                <div>
                  At ∞ there is no prime to raise to the power −s. The factor is built from the Gamma function
                  instead, and which shifts appear ({[...infinity.real, ...infinity.complex].map((mu) => (Number.isInteger(mu) ? String(mu) : `${2 * mu}/2`)).join(', ')}) is the
                  data the object carries at this place.
                </div>
                <div className="font-mono">
                  <MathText>Γ_ℝ(s) = π^(−s/2) Γ(s/2)</MathText>
                  {infinity.complex.length > 0 ? (
                    <>
                      , <MathText>Γ_ℂ(s) = 2(2π)^(−s) Γ(s)</MathText>
                    </>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="mt-2 space-y-2 text-xs" style={{ color: INK.dim }}>
                <div className="overflow-x-auto">
                  <DiagonalMatrix entries={datum.eigenvalues.map((z) => formatComplex(z))} colour={datum.bad ? INK.bad : colour} />
                </div>
                {datum.bad ? (
                  <div style={{ color: INK.bad }}>
                    {selected} is a ramified prime for this object: the matrix shrinks from {main.degree} × {main.degree}{' '}
                    to {datum.eigenvalues.length} × {datum.eigenvalues.length}, and what is left need not lie on the unit
                    circle.
                  </div>
                ) : main.degree === 1 ? (
                  <div>A 1 × 1 matrix: the value of the character at {selected}, a root of unity.</div>
                ) : (
                  <div>
                    Eigenvalues e<sup>±iθ</sup> with θ = {formatFixed((datum.theta! * 180) / Math.PI, 2)}°
                    {main.degree === 3 ? <>, doubled to e<sup>±2iθ</sup> and joined by 1</> : null}. Only the eigenvalues
                    matter: the matrix is defined up to a change of basis.
                  </div>
                )}
                {datum.coefficient !== null && main.degree === 2 && (
                  <div className="font-mono" style={{ color: colour }}>
                    <MathText>{`${coefficientName} = ${formatSigned(Number(datum.coefficient))}`}</MathText>
                    {!datum.bad && (
                      <span style={{ color: INK.dim }}>
                        {' '}
                        = 2 <MathText>{weightRoot}</MathText> cos θ
                      </span>
                    )}
                  </div>
                )}
                {otherDatum && other && (
                  <div style={{ color: otherDatum.key === datum.key ? INK.dim : INK.truth }}>
                    {objectName(other.id)} at {selected}:{' '}
                    {otherDatum.eigenvalues.length === 0 ? 'no eigenvalues' : otherDatum.eigenvalues.map((z) => formatComplex(z)).join(', ')}{' '}
                    ({otherDatum.key === datum.key ? 'the same class' : 'a different class'})
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: 'rgba(148, 163, 184, 0.25)' }}>
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.muted }}>
              {selected === 'inf' ? 'What it does' : 'Its factor of the L-function'}
            </div>
            {selected === 'inf' || !datum ? (
              <div className="mt-2 text-xs" style={{ color: INK.dim }}>
                Multiply the factors of all the primes together and then by this one. The completed product has a
                symmetry, exchanging s with 1 − s, that the product over the primes alone does not have. Tate’s thesis
                treats this factor exactly like the others: it is the local factor at the place ∞.
              </div>
            ) : (
              <div className="mt-2 space-y-2 text-xs" style={{ color: INK.dim }}>
                <div>
                  det(1 − A<sub>p</sub> p<sup>−s</sup>)<sup>−1</sup> at p = {selected}:
                </div>
                <div className="overflow-x-auto whitespace-nowrap pb-1 font-mono text-sm" style={{ color: INK.text }}>
                  <EulerFactor datum={datum} />
                </div>
                <div>
                  {datum.eigenvalues.length === 0
                    ? 'With no eigenvalues left, this prime contributes the factor 1.'
                    : `A polynomial of degree ${datum.eigenvalues.length} in ${selected} to the power −s, one factor (1 − eigenvalue × that power) for each eigenvalue.`}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Object</span>
          <OptionGroup
            aria-label="Object"
            options={mainOptions.map((id) => ({ value: id, label: objectName(id) }))}
            value={objectId}
            onValueChange={pick}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Compare with</span>
          <OptionGroup
            aria-label="Object to compare with"
            options={[{ value: NONE, label: 'nothing' }, ...candidates.map((id) => ({ value: id, label: objectName(id) }))]}
            value={activeCompare}
            onValueChange={setCompareId}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Clicking a tile</span>
            <OptionGroup
              aria-label="What clicking a tile does"
              options={[
                { value: 'inspect', label: 'inspects it' },
                { value: 'blank', label: 'blanks it out' },
              ]}
              value={mode}
              onValueChange={setMode}
            />
          </div>
          <ActionButton primary onClick={() => first !== null && toggleBlank(first)} disabled={first === null}>
            Blank out the first difference
          </ActionButton>
          <ActionButton onClick={() => setBlanked(new Set(main.primes.filter((p) => p < 50)))}>Blank every prime below 50</ActionButton>
          <ActionButton onClick={() => setBlanked(new Set<number>())} disabled={blanked.size === 0}>
            Restore all tiles
          </ActionButton>
          {canShowForm && (
            <ToggleButton pressed={showForm} onPressedChange={setShowForm} tone="cyan">
              Compute it again from the modular form
            </ToggleButton>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${main.degree} × ${main.degree}`} label={`matrices, computed on the ${sideWord} side`} tone={main.source === 'arithmetic' ? 'amber' : 'cyan'} />
          <DemoStat value={`${goodCount} of ${main.primes.length}`} label="primes up to 199 with every eigenvalue on the unit circle" tone="violet" />
          <DemoStat
            value={other ? (first === null ? 'none left' : first) : '—'}
            label={other ? `first prime where ${objectName(objectId)} and ${objectName(other.id)} differ, among tiles not blanked` : 'choose an object to compare with'}
            tone={other && first === null ? 'rose' : 'violet'}
          />
          <DemoStat
            value={other ? `${agreeing} of ${remaining}` : '—'}
            label="tiles not blanked where the two happen to agree"
          />
        </div>

        {form && (
          <DemoCallout tone={formAgreement === main.primes.length ? 'emerald' : 'rose'}>
            The amber dots come from counting points on {objectId} modulo p. The sky rings come from the coefficients
            of the product {getCurve(objectId).etaLabel}, multiplied out with no reference to the curve. They land on
            the same class at {formAgreement} of {main.primes.length} primes. That agreement, at every prime, is what
            the modularity theorem says.
          </DemoCallout>
        )}

        {other && (
          <DemoCallout tone={first === null ? 'rose' : 'violet'}>
            {first === null ? (
              <>
                With {blanked.size} tiles blanked out, the tiles left on this wall no longer separate{' '}
                {objectName(objectId)} from {objectName(other.id)}. The wall stops at 199; the primes beyond it still
                do.
              </>
            ) : blanked.size === 0 ? (
              <>
                {objectName(objectId)} and {objectName(other.id)} first differ at p = {first}. Blank that tile out and
                see how far away the next difference is.
              </>
            ) : (
              <>
                {blanked.size} tiles are blanked out{firstUnblanked !== null && blanked.has(firstUnblanked) ? `, including the first difference at ${firstUnblanked}` : ''}, and{' '}
                {objectName(objectId)} and {objectName(other.id)} still differ, now first at p = {first}. Removing
                finitely many tiles never makes two different objects the same.
              </>
            )}
          </DemoCallout>
        )}

        {main.degree === 2 && (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[560px] border-collapse text-center font-mono text-xs">
              <caption className="caption-top px-3 py-2 text-left font-sans text-xs text-muted-foreground">
                First prime at which each pair differs, among the tiles not blanked out. Click a cell to compare that
                pair.
              </caption>
              <thead>
                <tr>
                  <th className="px-2 py-1" />
                  {DEGREE_TWO_IDS.map((id) => (
                    <th key={id} className="px-2 py-1 font-normal text-muted-foreground">
                      {objectName(id)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DEGREE_TWO_IDS.map((rowId, i) => (
                  <tr key={rowId} className="border-t">
                    <th className="px-2 py-1 text-left font-normal text-muted-foreground">{objectName(rowId)}</th>
                    {DEGREE_TWO_IDS.map((colId, j) => {
                      const current = (rowId === objectId && colId === activeCompare) || (colId === objectId && rowId === activeCompare);
                      return (
                        <td key={colId} className="p-0">
                          {i === j ? (
                            <span className="text-muted-foreground">·</span>
                          ) : (
                            <button
                              type="button"
                              className="w-full px-2 py-1"
                              style={current ? { background: INK.accentSoft, fontWeight: 700 } : undefined}
                              aria-label={`${objectName(rowId)} and ${objectName(colId)} first differ at ${table[i][j] ?? 'no remaining tile'}`}
                              onClick={() => {
                                setObjectId(rowId);
                                setCompareId(colId);
                              }}
                            >
                              {table[i][j] ?? '—'}
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <DemoNote>
          Each tile is one prime; the dots are the eigenvalues of that prime’s matrix, drawn on the unit circle. Amber
          dots were computed on the arithmetic side (counting points on a curve), sky on the automorphic side (values
          of a character, coefficients of a modular form). Rose tiles are ramified primes, where eigenvalues are
          lost. The matrices are scaled so that good primes land on the unit circle: for a curve the eigenvalues are
          those of Frobenius divided by √p, and for Δ by p<sup>11/2</sup>. In this scaling the completed L-function is
          symmetric under s ↔ 1 − s, so the L-function of a curve used elsewhere in this module is this one shifted by
          one half. The symmetric square shown is computed from the point counts of the curve.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
