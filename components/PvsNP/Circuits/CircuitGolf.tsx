'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { formatPow2 } from '@/components/Complexity/shared/canvas';
import {
  EXPLICIT_LOWER_BOUNDS,
  GOLF_TARGETS,
  golfWireTables,
  popcount,
  provedCoefficient,
  runCensus,
  type GolfBasis,
  type GolfGate,
} from '@/lib/pnp/lower-bounds';
import { INK, drawAxes, drawCurve, disc, label, makePlot, useCanvas } from '../shared/canvas';
import { rowBits, useElementWidth } from './shared';

/**
 * Build a circuit for a target function and compare its size with par: the
 * exact optimum, found by trying every smaller circuit. Underneath, the best
 * lower bounds anyone has proved for explicit functions, drawn against the
 * polynomials a proof of P ≠ NP would have to outgrow.
 */

type Op = GolfGate['op'];
interface Draft {
  op: Op;
  a: number | null;
  b: number | null;
  na: boolean;
  nb: boolean;
}
type Pin = 'a' | 'b';
interface Selection {
  gate: number;
  pin: Pin;
}

const MAX_GATES = 10;
const ROW_H = 54;

function gatePath(op: Op, x: number, y: number, w: number, h: number): string {
  const r = h / 2;
  if (op === 'AND') return `M ${x} ${y - r} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w - r} ${y + r} H ${x} Z`;
  return `M ${x} ${y - r} Q ${x + w * 0.55} ${y - r} ${x + w} ${y} Q ${x + w * 0.55} ${y + r} ${x} ${y + r} Q ${x + w * 0.25} ${y} ${x} ${y - r} Z`;
}

function activate(handler: () => void) {
  return {
    role: 'button' as const,
    tabIndex: 0,
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      handler();
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler();
      }
    },
  };
}

export function CircuitGolf() {
  const [targetId, setTargetId] = useState('xor');
  const [basis, setBasis] = useState<GolfBasis>('and-or');
  const [gates, setGates] = useState<Draft[]>([]);
  const [sel, setSel] = useState<Selection | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [size, setSize] = useState(200);
  const [boxRef, width] = useElementWidth<HTMLDivElement>(640);

  const target = GOLF_TARGETS.find((t) => t.id === targetId) ?? GOLF_TARGETS[0];
  const n = target.inputs.length;
  const best = target.best[basis];

  // ---- What the circuit computes ----------------------------------------
  /** A gate is live once both inputs are connected to live wires. */
  const live = useMemo(() => {
    const ok: boolean[] = new Array(n).fill(true);
    for (const g of gates) ok.push(g.a !== null && g.b !== null && ok[g.a] && ok[g.b]);
    return ok;
  }, [gates, n]);
  const tables = useMemo(
    () => golfWireTables(n, gates.map((g) => ({ ...g, a: g.a ?? 0, b: g.b ?? 0 }))),
    [gates, n],
  );
  /** For each output: the live gate that computes it, or failing that the live gate closest to it. */
  const outputs = useMemo(
    () =>
      target.outputs.map((out) => {
        let wire: number | null = null;
        let wrong = 1 << n;
        for (let w = n; w < tables.length; w++) {
          if (!live[w]) continue;
          const miss = popcount(tables[w] ^ out.table);
          if (miss < wrong || (miss === wrong && miss > 0)) {
            wire = w;
            wrong = miss;
          }
        }
        return { ...out, wire, wrong: wire === null ? 1 << n : wrong };
      }),
    [target, tables, live, n],
  );
  const solved = outputs.every((o) => o.wire !== null && o.wrong === 0);
  const anyLive = live.slice(n).some(Boolean);
  const census = useMemo(() => runCensus(n, basis === 'and-or-xor'), [n, basis]);
  const asFormulas = target.outputs.reduce((sum, o) => sum + census.size[o.table], 0);

  // ---- Layout ------------------------------------------------------------
  const layout = useMemo(() => {
    const depth: number[] = new Array(n).fill(0);
    for (const g of gates) depth.push(1 + Math.max(g.a === null ? 0 : depth[g.a], g.b === null ? 0 : depth[g.b]));
    const columns = Math.max(3, ...depth);
    const padL = 30;
    const colW = Math.min(104, (width - padL - 16) / columns);
    const gw = Math.max(24, Math.min(42, colW - 14));
    const gh = Math.min(30, gw * 0.8);
    const perColumn = new Map<number, number[]>();
    depth.forEach((d, w) => perColumn.set(d, [...(perColumn.get(d) ?? []), w]));
    const rows = Math.max(...[...perColumn.values()].map((c) => c.length));
    const height = Math.max(190, rows * ROW_H + 20);
    const pos: Array<{ x: number; y: number }> = [];
    for (const [d, wires] of perColumn) {
      wires.forEach((w, k) => {
        pos[w] = {
          x: d === 0 ? padL - 8 : padL + (d - 1) * colW + (colW - gw) / 2 + 14,
          y: ((k + 0.5) * height) / wires.length,
        };
      });
    }
    return { pos, gw, gh, height };
  }, [gates, n, width]);
  const { pos, gw, gh } = layout;
  const pinY = (w: number, pin: Pin) => pos[w].y + (pin === 'a' ? -gh * 0.27 : gh * 0.27);
  const outX = (w: number) => (w < n ? pos[w].x + 11 : pos[w].x + gw);

  // ---- Editing -----------------------------------------------------------
  const reset = () => {
    setGates([]);
    setSel(null);
    setRevealed(false);
  };
  const addGate = (op: Op) => {
    if (gates.length >= MAX_GATES) return;
    setGates([...gates, { op, a: null, b: null, na: false, nb: false }]);
    setSel({ gate: gates.length, pin: 'a' });
    setRevealed(false);
  };
  const tapWire = (w: number) => {
    if (sel && w < n + sel.gate) {
      const next = gates.map((g, i) => (i === sel.gate ? { ...g, [sel.pin]: w } : g));
      setGates(next);
      const g = next[sel.gate];
      const other: Pin = sel.pin === 'a' ? 'b' : 'a';
      setSel(g[other] === null ? { gate: sel.gate, pin: other } : null);
      setRevealed(false);
    } else if (w >= n) {
      const g = gates[w - n];
      setSel({ gate: w - n, pin: g.a === null ? 'a' : g.b === null ? 'b' : 'a' });
    }
  };
  const toggleNot = () => {
    if (!sel) return;
    const key = sel.pin === 'a' ? 'na' : 'nb';
    setGates(gates.map((g, i) => (i === sel.gate ? { ...g, [key]: !g[key] } : g)));
    setRevealed(false);
  };
  const removeGate = () => {
    if (gates.length === 0) return;
    const index = sel?.gate ?? gates.length - 1;
    const gone = n + index;
    const rewire = (w: number | null) => (w === null || w === gone ? null : w > gone ? w - 1 : w);
    setGates(gates.filter((_, i) => i !== index).map((g) => ({ ...g, a: rewire(g.a), b: rewire(g.b) })));
    setSel(null);
    setRevealed(false);
  };
  const reveal = () => {
    setGates(best.gates.map((g) => ({ ...g })));
    setSel(null);
    setRevealed(true);
  };
  const chooseTarget = (id: string) => {
    setTargetId(id);
    reset();
  };
  const chooseBasis = (next: GolfBasis) => {
    setBasis(next);
    reset();
  };

  const wireName = (w: number) => (w < n ? target.inputs[w] : `gate ${w - n + 1}`);
  const selGate = sel ? gates[sel.gate] : null;

  // ---- The proved bounds ---------------------------------------------------
  const boundsRef = useCanvas(
    (ctx, w, h) => {
      const lo = Math.log10(size);
      const hi = 3.35 * lo;
      const plot = makePlot(w, h, [1968, 2028], [lo, hi], { left: 50, right: 12, top: 30, bottom: 38 });
      drawAxes(ctx, plot, [1970, 1980, 1990, 2000, 2010, 2020], [1, 2, 3].map((e) => e * lo), {
        xLabel: 'year',
        yLabel: 'gates (log scale)',
        fmtY: (v) => (Math.abs(v - lo) < 1e-9 ? 'n' : `n^${Math.round(v / lo)}`),
      });
      for (const power of [2, 3]) {
        drawCurve(ctx, plot, [[1968, power * lo], [2028, power * lo]], INK.open, 1.5, [6, 5]);
      }
      label(ctx, 'P ≠ NP by this road: above every such line', plot.left + 8, plot.y(2 * lo) - 10, INK.dim);
      const steps: [number, number][] = [];
      for (const bound of EXPLICIT_LOWER_BOUNDS) {
        const before = provedCoefficient(bound.year - 1);
        if (before > 0) steps.push([bound.year, Math.log10(before * size)]);
        steps.push([bound.year, Math.log10(bound.coefficient * size)]);
      }
      steps.push([2028, Math.log10(provedCoefficient(2028) * size)]);
      drawCurve(ctx, plot, steps, INK.yes, 2.5);
      EXPLICIT_LOWER_BOUNDS.forEach((bound, i) => {
        const px = plot.x(bound.year);
        const py = plot.y(Math.log10(bound.coefficient * size));
        disc(ctx, px, py, 4, INK.yes);
        const raised = i === 1 || i === 3;
        const align = i === 1 ? 'left' : i === 3 ? 'right' : 'center';
        label(ctx, bound.text, px, py - (raised ? 28 : 13), INK.yes, align);
      });
      // Where almost every function sits: far off the top.
      ctx.fillStyle = INK.hard;
      const ax = plot.left + plot.width - 14;
      ctx.beginPath();
      ctx.moveTo(ax, 6);
      ctx.lineTo(ax - 6, 16);
      ctx.lineTo(ax + 6, 16);
      ctx.fill();
      label(ctx, `almost every function: 2^n/n ≈ ${formatPow2(size - Math.log2(size))}`, ax - 12, 12, INK.hard, 'right');
    },
    [size],
  );

  const basisName = basis === 'and-or' ? 'AND and OR' : 'AND, OR and XOR';

  return (
    <DemoFrame>
      <div ref={boxRef} style={{ background: INK.background }}>
        <svg
          width="100%"
          height={layout.height}
          role="group"
          aria-label={`Circuit editor for ${target.name}: ${gates.length} gates placed.`}
          onClick={() => setSel(null)}
          className="block select-none"
        >
          {/* Wires */}
          {gates.map((g, i) =>
            (['a', 'b'] as const).map((pin) => {
              const from = g[pin];
              const x2 = pos[n + i].x;
              const y2 = pinY(n + i, pin);
              if (from === null) {
                return (
                  <line key={`${i}${pin}`} x1={x2 - 12} y1={y2} x2={x2} y2={y2} stroke={INK.hard} strokeWidth={1.5} strokeDasharray="3 3" />
                );
              }
              const x1 = outX(from);
              const y1 = pos[from].y;
              const bend = Math.max(12, (x2 - x1) * 0.45);
              return (
                <path
                  key={`${i}${pin}`}
                  d={`M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={live[n + i] ? INK.dim : INK.muted}
                  strokeWidth={1.5}
                />
              );
            }),
          )}

          {/* Inputs */}
          {target.inputs.map((name, w) => {
            const eligible = sel !== null;
            return (
              <g key={name} {...activate(() => tapWire(w))} aria-label={`Input ${name}${eligible ? ': connect the selected pin here' : ''}`} className="cursor-pointer outline-none">
                <circle cx={pos[w].x} cy={pos[w].y} r={18} fill="transparent" />
                <circle cx={pos[w].x} cy={pos[w].y} r={11} fill={INK.panel} stroke={eligible ? INK.accent : INK.axis} strokeWidth={eligible ? 2 : 1.2} strokeDasharray={eligible ? '4 3' : undefined} />
                <text x={pos[w].x} y={pos[w].y + 4} textAnchor="middle" fontSize={12} fontFamily="ui-monospace, monospace" fill={INK.text}>
                  {name}
                </text>
              </g>
            );
          })}

          {/* Gates */}
          {gates.map((g, i) => {
            const w = n + i;
            const { x, y } = pos[w];
            const outputHere = outputs.filter((o) => o.wire === w && o.wrong === 0);
            const eligible = sel !== null && i < sel.gate;
            const selected = sel?.gate === i;
            const stroke = outputHere.length ? INK.yes : selected ? INK.accent : live[w] ? INK.text : INK.muted;
            return (
              <g key={i}>
                <g {...activate(() => tapWire(w))} aria-label={`Gate ${i + 1}, ${g.op}${eligible ? ': connect the selected pin here' : ': select'}`} className="cursor-pointer outline-none">
                  <rect x={x - 2} y={y - gh / 2 - 6} width={gw + 8} height={gh + 12} fill="transparent" />
                  {g.op === 'XOR' && (
                    <path d={`M ${x - 5} ${y - gh / 2} Q ${x + gw * 0.25 - 5} ${y} ${x - 5} ${y + gh / 2}`} fill="none" stroke={stroke} strokeWidth={1.6} />
                  )}
                  <path
                    d={gatePath(g.op, x, y, gw, gh)}
                    fill={outputHere.length ? INK.yesSoft : INK.panel}
                    stroke={stroke}
                    strokeWidth={selected || eligible ? 2 : 1.5}
                    strokeDasharray={eligible ? '4 3' : undefined}
                  />
                  <text x={x + gw * (g.op === 'AND' ? 0.46 : 0.52)} y={y + 3.5} textAnchor="middle" fontSize={gw < 34 ? 8 : 10} fontFamily="ui-monospace, monospace" fill={INK.text}>
                    {g.op}
                  </text>
                  <text x={x + gw / 2} y={y + gh / 2 + 13} textAnchor="middle" fontSize={9} fill={INK.dim}>
                    {outputHere.length ? outputHere.map((o) => (target.outputs.length > 1 ? o.name : 'output')).join(', ') : i + 1}
                  </text>
                </g>
                {(['a', 'b'] as const).map((pin) => {
                  const negated = pin === 'a' ? g.na : g.nb;
                  const active = selected && sel?.pin === pin;
                  const py = pinY(w, pin);
                  return (
                    <g
                      key={pin}
                      {...activate(() => setSel({ gate: i, pin }))}
                      aria-label={`${pin === 'a' ? 'Upper' : 'Lower'} input of gate ${i + 1}: ${
                        g[pin] === null ? 'not connected' : `reads ${negated ? 'NOT ' : ''}${wireName(g[pin]!)}`
                      }. Select to rewire or negate.`}
                      className="cursor-pointer outline-none"
                    >
                      <circle cx={x - 5} cy={py} r={10} fill="transparent" />
                      {active && <circle cx={x - 5} cy={py} r={8} fill={INK.accentSoft} stroke={INK.accent} strokeWidth={1.5} />}
                      {negated ? (
                        <circle cx={x - 4.5} cy={py} r={4} fill={INK.background} stroke={INK.witness} strokeWidth={1.6} />
                      ) : (
                        <circle cx={x} cy={py} r={2.2} fill={active ? INK.accent : INK.dim} />
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {gates.length === 0 && (
            <text x={width / 2 + 16} y={layout.height / 2 + 4} textAnchor="middle" fontSize={13} fill={INK.dim}>
              Place a gate to begin.
            </text>
          )}
        </svg>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <OptionGroup
            options={GOLF_TARGETS.map((t) => ({ value: t.id, label: t.name }))}
            value={targetId}
            onValueChange={chooseTarget}
            aria-label="Target function"
          />
          <OptionGroup
            options={[
              { value: 'and-or', label: 'Gates: AND, OR' },
              { value: 'and-or-xor', label: 'Gates: AND, OR, XOR' },
            ]}
            value={basis}
            onValueChange={chooseBasis}
            aria-label="Which gates are allowed"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Place</span>
          <ActionButton primary onClick={() => addGate('AND')} disabled={gates.length >= MAX_GATES}>
            AND
          </ActionButton>
          <ActionButton primary onClick={() => addGate('OR')} disabled={gates.length >= MAX_GATES}>
            OR
          </ActionButton>
          {basis === 'and-or-xor' && (
            <ActionButton primary onClick={() => addGate('XOR')} disabled={gates.length >= MAX_GATES}>
              XOR
            </ActionButton>
          )}
          <ActionButton onClick={toggleNot} disabled={!sel} tone="amber" title="Put a NOT on the selected input pin, or take it off">
            NOT on selected pin
          </ActionButton>
          <ActionButton onClick={removeGate} disabled={gates.length === 0}>
            {sel ? `Remove gate ${sel.gate + 1}` : 'Remove last gate'}
          </ActionButton>
          <ActionButton onClick={reset} disabled={gates.length === 0}>
            Clear
          </ActionButton>
          <ActionButton onClick={reveal}>Show an optimal circuit</ActionButton>
        </div>

        <DemoCallout tone={sel ? 'indigo' : solved ? 'emerald' : 'cyan'}>
          {sel && selGate ? (
            <>
              Gate {sel.gate + 1} ({selGate.op}), {sel.pin === 'a' ? 'upper' : 'lower'} input:{' '}
              tap an input or an earlier gate (dashed outline) to connect it, or press NOT to negate it.
            </>
          ) : solved ? (
            gates.length === best.par ? (
              <>
                {revealed ? 'This circuit computes' : 'Correct: your circuit computes'} {target.name} with {gates.length}{' '}
                {gates.length === 1 ? 'gate' : 'gates'}, which is par. Nobody can do better with {basisName} gates, and
                that is a certainty: an exhaustive search found no circuit with {best.par - 1}{' '}
                {best.par - 1 === 1 ? 'gate' : 'gates'} or fewer.
              </>
            ) : (
              <>
                Correct: your circuit computes {target.name} with {gates.length} gates. Par is {best.par}, so{' '}
                {gates.length - best.par === 1 ? 'one gate' : `${gates.length - best.par} gates`} can still be saved.
              </>
            )
          ) : anyLive ? (
            <>
              Not yet:{' '}
              {outputs
                .map((o) => `${target.outputs.length > 1 ? `${o.name}: ` : ''}the closest gate is wrong on ${o.wrong} of ${1 << n} rows`)
                .join('; ')}
              .
            </>
          ) : (
            <>
              {target.blurb} Press AND or OR to place a gate, then tap the two wires it should read. Par is {best.par}.
            </>
          )}
        </DemoCallout>

        <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
          <div className="overflow-x-auto">
            <table className="border-collapse font-mono text-xs">
              <thead>
                <tr className="text-muted-foreground">
                  {target.inputs.map((name) => (
                    <th key={name} className="px-2 py-1 font-normal">
                      {name}
                    </th>
                  ))}
                  {outputs.map((o) => (
                    <React.Fragment key={o.name}>
                      <th className="border-l px-2 py-1 font-normal">{o.name}</th>
                      <th className="px-2 py-1 font-normal">{o.wire === null ? 'yours' : `gate ${o.wire - n + 1}`}</th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 1 << n }, (_, x) => (
                  <tr key={x} className="border-t">
                    {[...rowBits(x, n)].map((bit, i) => (
                      <td key={i} className="px-2 py-0.5 text-center text-muted-foreground">
                        {bit}
                      </td>
                    ))}
                    {outputs.map((o) => {
                      const want = (o.table >>> x) & 1;
                      const got = o.wire === null ? null : (tables[o.wire] >>> x) & 1;
                      const bad = got !== null && got !== want;
                      return (
                        <React.Fragment key={o.name}>
                          <td className="border-l px-2 py-0.5 text-center text-foreground">{want}</td>
                          <td
                            className="px-2 py-0.5 text-center font-bold"
                            style={{ color: got === null ? INK.muted : bad ? INK.hard : INK.yes, background: bad ? INK.hardSoft : undefined }}
                          >
                            {got ?? '·'}
                          </td>
                        </React.Fragment>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid min-w-0 flex-1 basis-56 grid-cols-3 gap-3">
            <DemoStat value={gates.length} label="gates placed" tone={solved ? 'emerald' : undefined} />
            <DemoStat value={best.par} label="par: fewest gates in any circuit" tone="cyan" />
            <DemoStat value={asFormulas} label="fewest gates if no output may be reused" tone="rose" />
          </div>
        </div>

        <DemoNote>
          Only two-input gates count; NOT is free, drawn as an amber bubble on the input it negates. A gate reads the
          inputs and gates placed before it, and one gate’s output may feed many others: that reuse is what
          separates a circuit from a formula. The truth table compares each target with the complete gate that comes
          closest to it. Par comes from an exhaustive search of every circuit with fewer gates over the chosen gate
          set (it skips only circuits that repeat a wire, waste a gate, or list the same gates in another order). Up to{' '}
          {MAX_GATES} gates.
        </DemoNote>
      </DemoControls>

      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={boundsRef}
          className="block w-full"
          style={{ height: 300 }}
          role="img"
          aria-label={`Best proved circuit lower bounds for explicit functions from 1974 to 2022, between 2n and 3.1n gates, against n squared and n cubed for n = ${size}.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Inputs, n" value={size} min={40} max={1000} step={20} onValueChange={setSize} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Math.round(provedCoefficient(2026) * size).toLocaleString('en-US')} label="gates: the best proved bound, 3.1n" tone="emerald" />
          <DemoStat value={(size ** 2).toLocaleString('en-US')} label="n^2" />
          <DemoStat value={(size ** 3).toLocaleString('en-US')} label="n^3" />
          <DemoStat value={formatPow2(size - Math.log2(size))} label="2^n/n: what almost every function needs" tone="rose" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[26rem] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">Year</th>
                <th className="py-1 pr-3 font-normal">Proved lower bound</th>
                <th className="py-1 font-normal">Proved by</th>
              </tr>
            </thead>
            <tbody>
              {EXPLICIT_LOWER_BOUNDS.map((bound) => (
                <tr key={bound.year} className="border-t">
                  <td className="py-1 pr-3 font-mono">{bound.year}</td>
                  <td className="py-1 pr-3 font-mono" style={{ color: INK.yes }}>
                    {bound.text}
                  </td>
                  <td className="py-1">{bound.who}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout tone="rose">
          Exhaustive search settled the small cases above. For large n nobody can search, and proof has to take over.
          The emerald line is everything proof has delivered in fifty years for an explicit function: a constant times
          n, with the constant creeping from 2 to 3.1. Showing that a problem in NP is outside P by this road needs a
          bound above n<sup>2</sup>, above n<sup>3</sup>, above every polynomial.
        </DemoCallout>
        <DemoNote>
          Emerald: the best proved lower bound on the number of gates for some explicit function of n inputs, for
          circuits whose gates may be any two-input operation, ignoring lower-order terms. Dashed: polynomials, for
          scale. The vertical axis is logarithmic, which is why the steps from 2n to 3.1n are almost invisible. The
          rose arrow points to where the counting argument puts almost every function, far above the chart.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
