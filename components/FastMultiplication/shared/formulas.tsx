import React from 'react';

/** a₁₂ written with a subscript: the entry `index` of a matrix with `columns` columns. */
export function Entry({ letter, index, columns }: { letter: string; index: number; columns: number }) {
  return (
    <span>
      {letter}
      <sub>
        {Math.floor(index / columns) + 1}
        {(index % columns) + 1}
      </sub>
    </span>
  );
}

const coefficient = (c: number, first: boolean) => {
  const sign = c < 0 ? (first ? '−' : ' − ') : first ? '' : ' + ';
  const size = Math.abs(c);
  return `${sign}${size === 1 ? '' : size}`;
};

/** A sum such as a₁₁ + a₂₂ − a₁₂, with a bracket when it has more than one term. */
export function LinearForm({ coeffs, letter, columns, colour, bracket = true }: { coeffs: readonly number[]; letter: string; columns: number; colour: string; bracket?: boolean }) {
  const terms = coeffs.map((c, i) => [c, i] as const).filter(([c]) => c);
  const wrap = bracket && terms.length > 1;
  if (!terms.length) return <span style={{ color: colour }}>0</span>;
  return (
    <span style={{ color: colour }}>
      {wrap && '('}
      {terms.map(([c, i], t) => (
        <React.Fragment key={i}>
          {coefficient(c, t === 0)}
          <Entry letter={letter} index={i} columns={columns} />
        </React.Fragment>
      ))}
      {wrap && ')'}
    </span>
  );
}

/** M₁ + M₄ − M₅: a sum of numbered products. */
export function ProductSum({ coeffs, colour }: { coeffs: readonly number[]; colour: string }) {
  const terms = coeffs.map((c, k) => [c, k] as const).filter(([c]) => c);
  if (!terms.length) return <span style={{ color: colour }}>0</span>;
  return (
    <span style={{ color: colour }}>
      {terms.map(([c, k], t) => (
        <React.Fragment key={k}>
          {coefficient(c, t === 0)}M<sub>{k + 1}</sub>
        </React.Fragment>
      ))}
    </span>
  );
}
