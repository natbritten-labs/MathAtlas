'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import { INK, clear, drawAxes, drawFunction, drawScreenText, makeView, useCanvas } from '@/components/Calculus/shared/plot';
import { compile1, parse, toText, type Expr } from '@/lib/calculus/expr';
import { autoRange } from '@/lib/calculus/limits';
import { countSteps, diffSteps, type DiffStep } from '@/lib/calculus/diffSteps';
import { cn } from '@/lib/utils';
import { MathText } from '@/components/shared/MathText';

/**
 * A machine that differentiates anything you type and shows its working.
 * The derivation is a tree: each node names the rule applied (sum,
 * product, quotient, chain, power, a table entry), states it in general,
 * and gives its result; the children are the smaller derivatives the rule
 * asked for. Nodes collapse, and the graphs of f and f′ sit underneath.
 */

const PLOT_HEIGHT = 300;
const X_RANGE: [number, number] = [-4, 4];

const PRESETS = [
  { label: 'x³ + 2x', value: 'x^3 + 2x' },
  { label: 'x² sin x', value: 'x^2 sin(x)' },
  { label: 'sin(x²)', value: 'sin(x^2)' },
  { label: 'e^(−x²)', value: 'e^(-x^2)' },
  { label: 'x/(1 + x²)', value: 'x/(1 + x^2)' },
  { label: 'ln(cos x)', value: 'ln(cos(x))' },
  { label: 'xˣ', value: 'x^x' },
  { label: '√(1 + tan x)', value: 'sqrt(1 + tan(x))' },
];

/** Tailwind classes per family of rules: chip, border */
function ruleStyle(s: DiffStep): { chip: string; rail: string } {
  if (s.chain) return { chip: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/40', rail: 'border-rose-500/40' };
  switch (s.rule) {
    case 'sum':
    case 'difference':
      return { chip: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40', rail: 'border-emerald-500/40' };
    case 'product':
      return { chip: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40', rail: 'border-sky-500/40' };
    case 'quotient':
    case 'reciprocal':
      return { chip: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/40', rail: 'border-indigo-500/40' };
    case 'power':
      return { chip: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40', rail: 'border-amber-500/40' };
    case 'exponential':
    case 'function':
      return { chip: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/40', rail: 'border-cyan-500/40' };
    case 'logarithmic':
      return { chip: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/40', rail: 'border-fuchsia-500/40' };
    default:
      return { chip: 'bg-muted text-muted-foreground border-border', rail: 'border-border' };
  }
}

function StepNode({
  step,
  path,
  collapsed,
  toggle,
}: {
  step: DiffStep;
  path: string;
  collapsed: Set<string>;
  toggle: (path: string) => void;
}) {
  const style = ruleStyle(step);
  const closed = collapsed.has(path);
  const hasChildren = step.children.length > 0;
  return (
    <li className="space-y-1">
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={() => hasChildren && toggle(path)}
          aria-expanded={hasChildren ? !closed : undefined}
          aria-label={hasChildren ? `${closed ? 'Expand' : 'Collapse'} ${step.name}` : step.name}
          className={cn(
            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs text-muted-foreground',
            hasChildren ? 'hover:bg-muted' : 'cursor-default opacity-40'
          )}
        >
          {hasChildren ? (closed ? '▸' : '▾') : '•'}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className={cn('rounded-full border px-2 py-0.5 text-[11px] font-medium', style.chip)}>{step.name}</span>
            <span className="break-words font-mono text-sm">
              d/dx [<MathText>{toText(step.input)}</MathText>] = <strong><MathText>{toText(step.output)}</MathText></strong>
            </span>
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
            {step.law}
            {step.chain && step.outer && step.inner && (
              <>
                {'  '}· outside: <MathText>{toText(step.outer)}</MathText> with u = <MathText>{toText(step.inner)}</MathText>
              </>
            )}
          </div>
        </div>
      </div>
      {hasChildren && !closed && (
        <ul className={cn('ml-2.5 space-y-2 border-l-2 pl-4', style.rail)}>
          {step.children.map((c, i) => (
            <StepNode key={i} step={c} path={`${path}.${i}`} collapsed={collapsed} toggle={toggle} />
          ))}
        </ul>
      )}
    </li>
  );
}

function allPaths(s: DiffStep, path = 'r', out: string[] = []): string[] {
  if (s.children.length) out.push(path);
  s.children.forEach((c, i) => allPaths(c, `${path}.${i}`, out));
  return out;
}

export function DerivativeMachine() {
  const [source, setSource] = useState('x^2 sin(x)');
  const [expr, setExpr] = useState<Expr>(() => parse('x^2 sin(x)'));
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const m = useMemo(() => {
    const tree = diffSteps(expr);
    const f = compile1(expr);
    const df = compile1(tree.output);
    const [y0, y1] = autoRange(f, X_RANGE[0], X_RANGE[1]);
    const [d0, d1] = autoRange(df, X_RANGE[0], X_RANGE[1]);
    const lo = Math.min(y0, d0);
    const hi = Math.max(y1, d1);
    return { tree, f, df, steps: countSteps(tree), box: { xMin: X_RANGE[0], xMax: X_RANGE[1], yMin: lo, yMax: hi } };
  }, [expr]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const pv = makeView(m.box, width, height);
      clear(ctx, pv);
      drawAxes(ctx, pv, { xLabel: 'x', yLabel: 'y' });
      drawFunction(ctx, pv, m.f, { color: INK.f, width: 2.5 });
      drawFunction(ctx, pv, m.df, { color: INK.df, width: 2.25 });
      drawScreenText(ctx, `f(x) = ${toText(expr)}`, 10, 8, { color: INK.f });
      drawScreenText(ctx, `f′(x) = ${toText(m.tree.output)}`, 10, 26, { color: INK.df });
    },
    [m, expr]
  );

  const toggle = (path: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <FunctionInput
          value={source}
          presets={PRESETS}
          onChange={(src, e) => {
            setSource(src);
            setExpr(e);
            setCollapsed(new Set());
          }}
        />
        <div className="rounded-lg border bg-muted/30 p-3">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-mono text-sm">
              f′(x) = <strong className="text-pink-600 dark:text-pink-300"><MathText>{toText(m.tree.output)}</MathText></strong>
            </p>
            <div className="flex gap-2">
              <ActionButton onClick={() => setCollapsed(new Set())}>Expand all</ActionButton>
              <ActionButton onClick={() => setCollapsed(new Set(allPaths(m.tree)))}>Collapse all</ActionButton>
            </div>
          </div>
          <div className="max-h-[420px] overflow-auto pr-1">
            <ul className="space-y-2">
              <StepNode step={m.tree} path="r" collapsed={collapsed} toggle={toggle} />
            </ul>
          </div>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        className="block w-full border-t"
        style={{ height: PLOT_HEIGHT }}
        role="img"
        aria-label={`Graphs of f(x) = ${toText(expr)} and its derivative ${toText(m.tree.output)}`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={m.steps} label="rule applications" />
          <DemoStat value={allPaths(m.tree).length} label="steps that needed smaller derivatives" />
          <DemoStat value={maxDepth(m.tree)} label="depth of the derivation" />
        </div>
        <DemoNote>
          Each line applies one rule to the expression on its left and lists, beneath it, the smaller derivatives that rule
          needs. Results are tidied as they are assembled (2·3x becomes 6x, x·x becomes x²), but no deeper
          simplification is attempted, so an answer may look different from a textbook’s while being equal to it. xˣ is
          handled by writing it as e<sup>x ln x</sup>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function maxDepth(s: DiffStep): number {
  return 1 + Math.max(0, ...s.children.map(maxDepth));
}
