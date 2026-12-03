'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Token {
  type: 'var' | 'not' | 'and' | 'or' | 'implies' | 'iff' | 'lparen' | 'rparen';
  value: string;
}

type Expr =
  | { kind: 'var'; name: string }
  | { kind: 'not'; operand: Expr }
  | { kind: 'bin'; op: 'and' | 'or' | 'implies' | 'iff'; left: Expr; right: Expr };

const PRESETS = [
  { label: 'p \u2227 q', formula: 'p \u2227 q' },
  { label: 'p \u2192 q', formula: 'p \u2192 q' },
  { label: 'p \u2228 \u00ACq', formula: 'p \u2228 \u00ACq' },
  { label: '\u00AC(p \u2227 q) \u2194 (\u00ACp \u2228 \u00ACq)', formula: '\u00AC(p \u2227 q) \u2194 (\u00ACp \u2228 \u00ACq)' },
  { label: '(p \u2192 q) \u2227 (q \u2192 r) \u2192 (p \u2192 r)', formula: '(p \u2192 q) \u2227 (q \u2192 r) \u2192 (p \u2192 r)' },
];

function tokenize(s: string): Token[] {
  const tokens: Token[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === ' ') continue;
    if (c === '(') { tokens.push({ type: 'lparen', value: c }); continue; }
    if (c === ')') { tokens.push({ type: 'rparen', value: c }); continue; }
    if (c === '\u00AC') { tokens.push({ type: 'not', value: c }); continue; }
    if (c === '\u2227') { tokens.push({ type: 'and', value: c }); continue; }
    if (c === '\u2228') { tokens.push({ type: 'or', value: c }); continue; }
    if (c === '\u2192') { tokens.push({ type: 'implies', value: c }); continue; }
    if (c === '\u2194') { tokens.push({ type: 'iff', value: c }); continue; }
    if (/[a-z]/.test(c)) { tokens.push({ type: 'var', value: c }); continue; }
  }
  return tokens;
}

function parse(tokens: Token[]): Expr {
  let pos = 0;
  const peek = () => tokens[pos] || null;
  const consume = () => tokens[pos++];

  function parseAtom(): Expr {
    const t = peek();
    if (!t) throw new Error('Unexpected end');
    if (t.type === 'not') { consume(); return { kind: 'not', operand: parseAtom() }; }
    if (t.type === 'lparen') { consume(); const e = parseIff(); consume(); return e; }
    if (t.type === 'var') { consume(); return { kind: 'var', name: t.value }; }
    throw new Error('Unexpected token');
  }
  function parseAnd(): Expr {
    let left = parseAtom();
    while (peek()?.type === 'and') { consume(); left = { kind: 'bin', op: 'and', left, right: parseAtom() }; }
    return left;
  }
  function parseOr(): Expr {
    let left = parseAnd();
    while (peek()?.type === 'or') { consume(); left = { kind: 'bin', op: 'or', left, right: parseAnd() }; }
    return left;
  }
  function parseImplies(): Expr {
    let left = parseOr();
    while (peek()?.type === 'implies') { consume(); left = { kind: 'bin', op: 'implies', left, right: parseOr() }; }
    return left;
  }
  function parseIff(): Expr {
    let left = parseImplies();
    while (peek()?.type === 'iff') { consume(); left = { kind: 'bin', op: 'iff', left, right: parseImplies() }; }
    return left;
  }
  return parseIff();
}

function evaluate(expr: Expr, env: Record<string, boolean>): boolean {
  switch (expr.kind) {
    case 'var': return env[expr.name] ?? false;
    case 'not': return !evaluate(expr.operand, env);
    case 'bin': {
      const l = evaluate(expr.left, env);
      const r = evaluate(expr.right, env);
      if (expr.op === 'and') return l && r;
      if (expr.op === 'or') return l || r;
      if (expr.op === 'implies') return !l || r;
      return l === r;
    }
  }
}

function extractVars(expr: Expr): string[] {
  const vars = new Set<string>();
  const walk = (e: Expr) => {
    if (e.kind === 'var') vars.add(e.name);
    else if (e.kind === 'not') walk(e.operand);
    else { walk(e.left); walk(e.right); }
  };
  walk(expr);
  return [...vars].sort();
}

export function TruthTableDemo() {
  const [selected, setSelected] = useState(0);
  const formula = PRESETS[selected].formula;

  const { vars, rows, classification } = useMemo(() => {
    try {
      const tokens = tokenize(formula);
      const expr = parse(tokens);
      const v = extractVars(expr);
      const n = v.length;
      const r: { env: Record<string, boolean>; result: boolean }[] = [];
      for (let i = 0; i < (1 << n); i++) {
        const env: Record<string, boolean> = {};
        v.forEach((name, idx) => { env[name] = Boolean((i >> (n - 1 - idx)) & 1); });
        r.push({ env, result: evaluate(expr, env) });
      }
      const allTrue = r.every(row => row.result);
      const allFalse = r.every(row => !row.result);
      const cls = allTrue ? 'Tautology \u2713' : allFalse ? 'Contradiction \u2717' : 'Contingency';
      return { vars: v, rows: r, classification: cls };
    } catch {
      return { vars: [], rows: [], classification: 'Error' };
    }
  }, [formula]);

  const colW = 60;
  const rowH = 30;
  const resultColW = Math.max(120, formula.length * 9);
  const tableW = vars.length * colW + resultColW;
  const headerH = 36;
  const tableH = headerH + rows.length * rowH;
  const totalH = tableH + 60;
  const totalW = Math.max(tableW + 40, 500);
  const offsetX = (totalW - tableW) / 2;

  const selectFormula = useCallback((i: number) => setSelected(i), []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${totalW} ${totalH}`} className="w-full h-auto" style={{ maxWidth: '100%' }}>
        <rect width={totalW} height={totalH} fill="#0a0a1a" />
        {/* Header row */}
        <rect x={offsetX} y={8} width={tableW} height={headerH} rx={4} fill="#1e293b" />
        {vars.map((v, i) => (
          <text key={v} x={offsetX + i * colW + colW / 2} y={8 + headerH / 2 + 5} textAnchor="middle" fill="#93c5fd" fontSize="14" fontWeight="bold" fontFamily="monospace">{v}</text>
        ))}
        <text x={offsetX + vars.length * colW + resultColW / 2} y={8 + headerH / 2 + 5} textAnchor="middle" fill="#93c5fd" fontSize="13" fontWeight="bold" fontFamily="monospace">{formula}</text>
        {/* Rows */}
        {rows.map((row, ri) => {
          const y = 8 + headerH + ri * rowH;
          return (
            <g key={ri}>
              <rect x={offsetX} y={y} width={tableW} height={rowH} fill={ri % 2 === 0 ? '#0f172a' : '#111827'} />
              {vars.map((v, ci) => (
                <text key={v} x={offsetX + ci * colW + colW / 2} y={y + rowH / 2 + 5} textAnchor="middle" fill={row.env[v] ? '#60a5fa' : '#6b7280'} fontSize="13" fontFamily="monospace">{row.env[v] ? 'T' : 'F'}</text>
              ))}
              <text x={offsetX + vars.length * colW + resultColW / 2} y={y + rowH / 2 + 5} textAnchor="middle" fill={row.result ? '#3b82f6' : '#6b7280'} fontSize="13" fontWeight="bold" fontFamily="monospace">{row.result ? 'T' : 'F'}</text>
            </g>
          );
        })}
        {/* Border */}
        <rect x={offsetX} y={8} width={tableW} height={headerH + rows.length * rowH} rx={4} fill="none" stroke="#334155" strokeWidth={1} />
        {/* Classification */}
        <text x={totalW / 2} y={tableH + 36} textAnchor="middle" fill={classification.includes('\u2713') ? '#22c55e' : classification.includes('\u2717') ? '#ef4444' : '#f59e0b'} fontSize="16" fontWeight="bold">{classification}</text>
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <label className="block text-sm font-medium text-foreground/80 mb-1">Formula</label>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p, i) => (
            <ToggleButton
              pressed={selected === i}
              onPressedChange={() => selectFormula(i)}
              size="default"
              key={i}
              className="font-mono"
            >{p.label}</ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Select a formula to generate its truth table. Tautologies are always true; contradictions always false.</p>
      </div>
    </div>
  );
}
