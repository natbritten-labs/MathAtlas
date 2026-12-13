'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  type Formula,
  assignments,
  classify,
  differingRows,
  evaluate,
  formatFormula,
  formulaForTable,
  negationSteps,
  parseFormula,
  subformulas,
  variables,
} from '@/lib/proofs/logic';
import { INK } from '../shared/palette';

/**
 * Truth tables, both ways round. Type a formula and its table is built column by column, with a
 * second formula to compare row by row and the negation pushed inward law by law. Or click the
 * output column of a blank table and the page finds the shortest formula with that table.
 */

type Mode = 'formula' | 'table';

const INSERTS = ['¬', '∧', '∨', '→', '↔', '(', ')', 'P', 'Q', 'R'];

/** Names for the two-letter connectives, keyed by the output column on rows TT, TF, FT, FF. */
const NAMED: Record<string, string> = {
  TFFF: 'P and Q (conjunction)',
  TTTF: 'P or Q (inclusive or)',
  TFTT: 'if P then Q (implication)',
  TTFT: 'if Q then P (the converse)',
  TFFT: 'P if and only if Q',
  FTTF: 'exclusive or: exactly one of P, Q',
  FTTT: 'not both (NAND)',
  FFFT: 'neither P nor Q (NOR)',
  FTFF: 'P but not Q: the only way P → Q fails',
};

const tf = (b: boolean) => (b ? 'T' : 'F');

function TruthCell({ value, strong = false }: { value: boolean; strong?: boolean }) {
  return (
    <td className="px-2 py-1 text-center font-mono" style={{ color: value ? INK.holds : INK.fails, fontWeight: strong ? 700 : 400 }}>
      {tf(value)}
    </td>
  );
}

function FormulaInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="block space-y-1 text-xs text-muted-foreground">
      <span>{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        autoCapitalize="characters"
        className="w-full rounded-md border bg-background px-3 py-2 font-mono text-sm text-foreground"
      />
    </label>
  );
}

export function TruthTableLab() {
  const [mode, setMode] = useState<Mode>('formula');
  const [text, setText] = useState('(P → Q) ∧ P → Q');
  const [other, setOther] = useState('');
  const [letters, setLetters] = useState<2 | 3>(2);
  const [outputs, setOutputs] = useState<boolean[]>([true, false, true, true]);
  const [touched, setTouched] = useState(false);

  const parsed = useMemo(() => parseFormula(text), [text]);
  const parsedOther = useMemo(() => (other.trim() ? parseFormula(other) : null), [other]);
  const formula: Formula | null = parsed.ok ? parsed.formula : null;
  const second: Formula | null = parsedOther && parsedOther.ok ? parsedOther.formula : null;

  const vars = useMemo(() => {
    const vs = new Set<string>(formula ? variables(formula) : []);
    if (second) variables(second).forEach((v) => vs.add(v));
    return [...vs].sort();
  }, [formula, second]);
  const rows = useMemo(() => assignments(vars), [vars]);
  const columns = useMemo(() => (formula ? subformulas(formula) : []), [formula]);
  const kind = formula ? classify(formula, vars) : null;
  const diff = formula && second ? differingRows(formula, second) : null;
  const steps = useMemo(() => (formula ? negationSteps(formula) : []), [formula]);

  const tableVars = useMemo(() => (letters === 2 ? ['P', 'Q'] : ['P', 'Q', 'R']), [letters]);
  const tableRows = assignments(tableVars);
  const found = useMemo(() => formulaForTable(tableVars, outputs), [tableVars, outputs]);
  const named = letters === 2 ? NAMED[outputs.map(tf).join('')] : undefined;

  const setLetterCount = (n: 2 | 3) => {
    setLetters(n);
    setOutputs(Array.from({ length: 2 ** n }, () => false));
    setTouched(false);
  };

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {mode === 'formula' ? (
          formula ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr style={{ color: INK.dim }}>
                    {vars.map((v) => (
                      <th key={v} className="px-2 py-1 font-mono" style={{ color: INK.object }}>
                        {v}
                      </th>
                    ))}
                    {columns.map((c, i) => (
                      <th key={i} className="whitespace-nowrap px-2 py-1 font-mono font-normal" style={{ color: i === columns.length - 1 ? INK.text : INK.dim }}>
                        {formatFormula(c)}
                      </th>
                    ))}
                    {second && (
                      <th className="whitespace-nowrap px-2 py-1 font-mono font-normal" style={{ color: INK.second }}>
                        {formatFormula(second)}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((env, r) => {
                    const differs = diff?.rows.includes(r);
                    return (
                      <tr key={r} style={{ background: differs ? 'rgba(251, 113, 133, 0.14)' : r % 2 ? 'rgba(148,163,184,0.05)' : undefined }}>
                        {vars.map((v) => (
                          <td key={v} className="px-2 py-1 text-center font-mono" style={{ color: INK.text }}>
                            {tf(env[v])}
                          </td>
                        ))}
                        {columns.map((c, i) => (
                          <TruthCell key={i} value={evaluate(c, env)} strong={i === columns.length - 1} />
                        ))}
                        {second && <TruthCell value={evaluate(second, env)} strong />}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-6 text-center text-sm" style={{ color: INK.fails }}>
              {parsed.ok ? '' : parsed.error}
            </p>
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="text-sm">
              <thead>
                <tr>
                  {tableVars.map((v) => (
                    <th key={v} className="px-3 py-1 font-mono" style={{ color: INK.object }}>
                      {v}
                    </th>
                  ))}
                  <th className="px-3 py-1 font-mono font-normal" style={{ color: INK.highlight }}>
                    your column
                  </th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((env, r) => (
                  <tr key={r}>
                    {tableVars.map((v) => (
                      <td key={v} className="px-3 py-1 text-center font-mono">
                        {tf(env[v])}
                      </td>
                    ))}
                    <td className="px-3 py-1 text-center">
                      <button
                        type="button"
                        aria-label={`Row ${r + 1}: ${tf(outputs[r])}`}
                        onClick={() => {
                          setOutputs((o) => o.map((v, i) => (i === r ? !v : v)));
                          setTouched(true);
                        }}
                        className="w-10 rounded border font-mono font-bold"
                        style={{ color: outputs[r] ? INK.holds : INK.fails, borderColor: INK.highlight }}
                      >
                        {tf(outputs[r])}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Mode"
          options={[
            { value: 'formula', label: 'Type a formula' },
            { value: 'table', label: 'Click a table' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'formula' ? (
          <>
            <FormulaInput label="Formula (letters P, Q, R…; type ~ & | -> <-> if you have no symbol keys)" value={text} onChange={setText} />
            <div className="flex flex-wrap gap-1">
              {INSERTS.map((s) => (
                <ActionButton key={s} onClick={() => setText((t) => (t + ' ' + s).slice(0, 200))} aria-label={`Insert ${s}`} className="min-w-9 font-mono">
                  {s}
                </ActionButton>
              ))}
              <ActionButton onClick={() => setText('')}>Clear</ActionButton>
              <ActionButton onClick={() => setOther((o) => (o ? '' : '¬Q → ¬P'))}>{other ? 'Stop comparing' : 'Compare with another formula'}</ActionButton>
            </div>
            {other !== '' && <FormulaInput label="Compare with (amber column)" value={other} onChange={setOther} />}
            {parsedOther && !parsedOther.ok && <p className="text-xs" style={{ color: INK.fails }}>{parsedOther.error}</p>}
            {formula && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <DemoStat value={rows.length} label={`Rows: one per way of assigning T and F to ${vars.length} letter${vars.length === 1 ? '' : 's'}`} />
                <DemoStat value={kind ?? '–'} label="Kind of formula" tone={kind === 'tautology' ? 'emerald' : undefined} alarming={kind === 'contradiction'} />
                {diff && <DemoStat value={diff.rows.length === 0 ? 'equivalent' : `differ on ${diff.rows.length}`} label="Compared row by row" tone={diff.rows.length === 0 ? 'emerald' : undefined} alarming={diff.rows.length > 0} />}
              </div>
            )}
            {formula && steps.length > 1 && (
              <div className="space-y-1 rounded-md border p-2 text-xs">
                <p className="text-muted-foreground">Its negation, with ¬ pushed inward one law at a time:</p>
                <ol className="space-y-0.5">
                  {steps.map((s, i) => (
                    <li key={i} className="flex flex-wrap gap-x-3">
                      <span className="font-mono text-foreground">{i ? '≡ ' : ''}{formatFormula(s.formula)}</span>
                      {i > 0 && <span className="text-muted-foreground">{s.law}</span>}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <OptionGroup
                aria-label="Letters"
                options={[
                  { value: 2, label: 'Two letters' },
                  { value: 3, label: 'Three letters' },
                ]}
                value={letters}
                onValueChange={setLetterCount}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DemoStat value={formatFormula(found)} label="Shortest formula with your column" tone="emerald" />
              <DemoStat value={named ?? (letters === 2 ? 'no everyday name' : '–')} label="Name" />
            </div>
          </>
        )}
        <DemoCallout tone={mode === 'formula' && diff && diff.rows.length > 0 ? 'rose' : undefined}>
          {mode === 'formula' && !formula && <>The formula cannot be read yet: {parsed.ok ? '' : parsed.error}. Use the buttons to insert symbols.</>}
          {mode === 'formula' && formula && diff && diff.rows.length === 0 && (
            <>
              {formatFormula(formula)} and {formatFormula(second!)} agree on every row, so they are <strong>equivalent</strong>: in any proof one can replace the other.
              That is why proving the contrapositive ¬Q → ¬P proves P → Q.
            </>
          )}
          {mode === 'formula' && formula && diff && diff.rows.length > 0 && (
            <>
              The two formulas disagree on {diff.rows.length} row{diff.rows.length === 1 ? '' : 's'} (shaded rose), so they say different things, and proving one does
              not prove the other. A statement and its converse, P → Q and Q → P, differ in exactly this way.
            </>
          )}
          {mode === 'formula' && formula && !diff && kind === 'tautology' && (
            <>
              True on every row whatever P, Q and R mean: a <strong>tautology</strong>. {formatFormula(formula)} is a law of logic, and each step of a proof is an
              instance of one. Try comparing P → Q with ¬Q → ¬P, or with Q → P.
            </>
          )}
          {mode === 'formula' && formula && !diff && kind === 'contradiction' && (
            <>False on every row: a contradiction. Reaching one from an assumption is how a proof by contradiction shows the assumption was false.</>
          )}
          {mode === 'formula' && formula && !diff && kind === 'contingent' && (
            <>
              True on some rows and false on others, so its truth depends on what the letters say. P → Q is false only on the row where P is true and Q is false: an
              implication with a false hypothesis counts as true.
            </>
          )}
          {mode === 'table' && !touched && <>Click the T and F cells of your column to make any truth table you like. The page finds a formula for it.</>}
          {mode === 'table' && touched && (
            <>
              Your column is the table of {formatFormula(found)}
              {named ? `, ${named}` : ''}. Every column has a formula: one way is to take, for each row marked T, the ∧ of the letters (negated where F) and join
              those with ∨. The page searches for a shorter one instead.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          ¬ binds tightest, then ∧, then ∨, then →, then ↔; P → Q → R means P → (Q → R). The shortest formula is found by building every formula with ¬, ∧, ∨, → and ↔
          in order of length until each table has one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
