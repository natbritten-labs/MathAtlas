'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

type Expr =
  | { kind: 'var'; name: string }
  | { kind: 'not'; operand: Expr }
  | { kind: 'bin'; op: 'and' | 'or' | 'implies' | 'iff'; left: Expr; right: Expr };

function tokenize(s: string) {
  const tokens: { type: string; value: string }[] = [];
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

function parse(tokens: { type: string; value: string }[]): Expr {
  let pos = 0;
  const peek = () => tokens[pos] || null;
  const consume = () => tokens[pos++];
  function parseAtom(): Expr {
    const t = peek();
    if (!t) throw new Error('Unexpected end');
    if (t.type === 'not') { consume(); return { kind: 'not', operand: parseAtom() }; }
    if (t.type === 'lparen') { consume(); const e = parseIff(); consume(); return e; }
    if (t.type === 'var') { consume(); return { kind: 'var', name: t.value }; }
    throw new Error('Unexpected');
  }
  function parseAnd(): Expr { let l = parseAtom(); while (peek()?.type === 'and') { consume(); l = { kind: 'bin', op: 'and', left: l, right: parseAtom() }; } return l; }
  function parseOr(): Expr { let l = parseAnd(); while (peek()?.type === 'or') { consume(); l = { kind: 'bin', op: 'or', left: l, right: parseAnd() }; } return l; }
  function parseImplies(): Expr { let l = parseOr(); while (peek()?.type === 'implies') { consume(); l = { kind: 'bin', op: 'implies', left: l, right: parseOr() }; } return l; }
  function parseIff(): Expr { let l = parseImplies(); while (peek()?.type === 'iff') { consume(); l = { kind: 'bin', op: 'iff', left: l, right: parseImplies() }; } return l; }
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
  const walk = (e: Expr) => { if (e.kind === 'var') vars.add(e.name); else if (e.kind === 'not') walk(e.operand); else { walk(e.left); walk(e.right); } };
  walk(expr);
  return [...vars].sort();
}

const PRESET_A = [
  { label: 'p \u2192 q', formula: 'p \u2192 q' },
  { label: 'p \u2227 q', formula: 'p \u2227 q' },
  { label: '\u00AC(p \u2227 q)', formula: '\u00AC(p \u2227 q)' },
  { label: 'p \u2194 q', formula: 'p \u2194 q' },
];

const PRESET_B = [
  { label: '\u00ACp \u2228 q', formula: '\u00ACp \u2228 q' },
  { label: 'p \u2228 q', formula: 'p \u2228 q' },
  { label: '\u00ACp \u2228 \u00ACq', formula: '\u00ACp \u2228 \u00ACq' },
  { label: '(p \u2192 q) \u2227 (q \u2192 p)', formula: '(p \u2192 q) \u2227 (q \u2192 p)' },
];

export function EquivalenceCheckerDemo() {
  const [selA, setSelA] = useState(0);
  const [selB, setSelB] = useState(0);

  const selectA = useCallback((i: number) => setSelA(i), []);
  const selectB = useCallback((i: number) => setSelB(i), []);

  const result = useMemo(() => {
    try {
      const exprA = parse(tokenize(PRESET_A[selA].formula));
      const exprB = parse(tokenize(PRESET_B[selB].formula));
      const varsA = extractVars(exprA);
      const varsB = extractVars(exprB);
      const allVars = [...new Set([...varsA, ...varsB])].sort();
      const n = allVars.length;
      const rows: { env: Record<string, boolean>; resA: boolean; resB: boolean; match: boolean }[] = [];
      let firstMismatch = -1;
      for (let i = 0; i < (1 << n); i++) {
        const env: Record<string, boolean> = {};
        allVars.forEach((v, idx) => { env[v] = Boolean((i >> (n - 1 - idx)) & 1); });
        const resA = evaluate(exprA, env);
        const resB = evaluate(exprB, env);
        const match = resA === resB;
        if (!match && firstMismatch === -1) firstMismatch = i + 1;
        rows.push({ env, resA, resB, match });
      }
      const equivalent = rows.every(r => r.match);
      return { vars: allVars, rows, equivalent, firstMismatch };
    } catch {
      return { vars: [], rows: [], equivalent: false, firstMismatch: -1 };
    }
  }, [selA, selB]);

  const colW = 50;
  const fColW = 90;
  const eqColW = 40;
  const rowH = 28;
  const headerH = 34;
  const tableW = result.vars.length * colW + fColW * 2 + eqColW;
  const tableH = headerH + result.rows.length * rowH;
  const totalW = Math.max(tableW + 60, 520);
  const totalH = tableH + 70;
  const ox = (totalW - tableW) / 2;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${totalW} ${totalH}`} className="w-full h-auto" style={{ maxWidth: '100%' }}>
        <rect width={totalW} height={totalH} fill="#0a0a1a" />
        {/* Header */}
        <rect x={ox} y={8} width={tableW} height={headerH} rx={4} fill="#1e293b" />
        {result.vars.map((v, i) => (
          <text key={v} x={ox + i * colW + colW / 2} y={8 + headerH / 2 + 5} textAnchor="middle" fill="#93c5fd" fontSize="13" fontWeight="bold" fontFamily="monospace">{v}</text>
        ))}
        <text x={ox + result.vars.length * colW + fColW / 2} y={8 + headerH / 2 + 5} textAnchor="middle" fill="#60a5fa" fontSize="11" fontWeight="bold" fontFamily="monospace">A</text>
        <text x={ox + result.vars.length * colW + fColW + fColW / 2} y={8 + headerH / 2 + 5} textAnchor="middle" fill="#a78bfa" fontSize="11" fontWeight="bold" fontFamily="monospace">B</text>
        <text x={ox + result.vars.length * colW + fColW * 2 + eqColW / 2} y={8 + headerH / 2 + 5} textAnchor="middle" fill="#94a3b8" fontSize="12" fontWeight="bold">=?</text>
        {/* Rows */}
        {result.rows.map((row, ri) => {
          const y = 8 + headerH + ri * rowH;
          return (
            <g key={ri}>
              <rect x={ox} y={y} width={tableW} height={rowH} fill={ri % 2 === 0 ? '#0f172a' : '#111827'} />
              {result.vars.map((v, ci) => (
                <text key={v} x={ox + ci * colW + colW / 2} y={y + rowH / 2 + 4} textAnchor="middle" fill={row.env[v] ? '#60a5fa' : '#6b7280'} fontSize="12" fontFamily="monospace">{row.env[v] ? 'T' : 'F'}</text>
              ))}
              <text x={ox + result.vars.length * colW + fColW / 2} y={y + rowH / 2 + 4} textAnchor="middle" fill={row.resA ? '#60a5fa' : '#6b7280'} fontSize="12" fontFamily="monospace" fontWeight="bold">{row.resA ? 'T' : 'F'}</text>
              <text x={ox + result.vars.length * colW + fColW + fColW / 2} y={y + rowH / 2 + 4} textAnchor="middle" fill={row.resB ? '#a78bfa' : '#6b7280'} fontSize="12" fontFamily="monospace" fontWeight="bold">{row.resB ? 'T' : 'F'}</text>
              <text x={ox + result.vars.length * colW + fColW * 2 + eqColW / 2} y={y + rowH / 2 + 5} textAnchor="middle" fill={row.match ? '#22c55e' : '#ef4444'} fontSize="14" fontWeight="bold">{row.match ? '\u2713' : '\u2717'}</text>
            </g>
          );
        })}
        <rect x={ox} y={8} width={tableW} height={headerH + result.rows.length * rowH} rx={4} fill="none" stroke="#334155" strokeWidth={1} />
        {/* Verdict */}
        <text x={totalW / 2} y={tableH + 40} textAnchor="middle" fill={result.equivalent ? '#22c55e' : '#ef4444'} fontSize="15" fontWeight="bold">
          {result.equivalent ? 'Logically Equivalent \u2713' : `Not Equivalent \u2014 see row ${result.firstMismatch}`}
        </text>
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">Formula A</label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_A.map((p, i) => (
                <ToggleButton
                  pressed={selA === i}
                  onPressedChange={() => selectA(i)}
                  key={i}
                  className="font-mono"
                >{p.label}</ToggleButton>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">Formula B</label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_B.map((p, i) => (
                <ToggleButton
                  pressed={selB === i}
                  onPressedChange={() => selectB(i)}
                  tone="purple"
                  key={i}
                  className="font-mono"
                >{p.label}</ToggleButton>
              ))}
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Compare two formulas row by row. Try p → q vs ¬p ∨ q (equivalent), or ¬(p ∧ q) vs ¬p ∨ ¬q (De Morgan).</p>
      </div>
    </div>
  );
}
