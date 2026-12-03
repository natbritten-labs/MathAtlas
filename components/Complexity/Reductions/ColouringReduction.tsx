'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  type Assignment,
  type Formula,
  clauseSatisfied,
  formatClause,
  formatLiteral,
  mulberry32,
  randomKCnf,
  subscript,
} from '@/lib/complexity/cnf';
import {
  F,
  GADGET_EDGES,
  GADGET_SIZE,
  T,
  type Colour,
  type GadgetColouring,
  type GadgetEnd,
  colourGadget,
  colouringToAssignment,
  formulaToColouring,
  threeColour,
} from '@/lib/complexity/reductions';
import { INK, MONO, disc, label, prepareCanvas, useAnimationLoop } from '../shared/canvas';

/**
 * 3-SAT → 3-Colouring. A palette triangle T, F, B; for each variable a pair
 * x, ¬x joined to each other and to B, so one is T and the other F; for each
 * clause a six-vertex OR gadget whose output is joined to F and B, so it must
 * be T — which is possible exactly when some input literal is T.
 */

const HEIGHT = 500;
/** Indexed by colour: T, F, B. */
const COLOUR_INK = [INK.yes, INK.no, INK.cool];
const COLOUR_NAME = ['T', 'F', 'B'];

/** Gadget vertex positions relative to the gadget's top centre. */
const GADGET_POS: [number, number][] = [
  [-26, 0], // p₁
  [-2, 0], // q₁
  [-14, 34], // u = or(a, b)
  [4, 64], // p₂
  [26, 34], // q₂
  [18, 96], // o = or(u, c), forced to T
];
const GADGET_NAMES = ['p₁', 'q₁', 'u', 'p₂', 'q₂', 'o'];
const GADGET_W = 84;
const GADGET_H = 140;

type Preset = 'small' | 'unsat' | 'random';

const SMALL: Formula = {
  n: 3,
  clauses: [
    [1, 2, -3],
    [-1, 2, 3],
    [-1, -2, -3],
  ],
};
const ALL_EIGHT: Formula = {
  n: 3,
  clauses: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [1, 2, 3].map((v, i) => ((k >> (2 - i)) & 1 ? -v : v))),
};

function makeFormula(preset: Preset, seed: number): Formula {
  if (preset === 'small') return SMALL;
  if (preset === 'unsat') return ALL_EIGHT;
  return randomKCnf(4, 5, 3, mulberry32(seed));
}

const gadgetCache = new Map<string, GadgetColouring>();
function cachedGadget(inputs: [Colour, Colour, Colour]): GadgetColouring {
  const key = inputs.join('');
  let g = gadgetCache.get(key);
  if (!g) {
    g = colourGadget(inputs);
    gadgetCache.set(key, g);
  }
  return g;
}

interface SolveReport {
  found: boolean;
  nodes: number;
  assignment: Assignment | null;
}

export function ColouringReduction() {
  const [preset, setPreset] = useState<Preset>('small');
  const [seed, setSeed] = useState(3);
  const formula = useMemo(() => makeFormula(preset, seed), [preset, seed]);
  const graph = useMemo(() => formulaToColouring(formula), [formula]);
  const [assignment, setAssignment] = useState<Assignment>(() => new Array(formula.n + 1).fill(false));
  const [report, setReport] = useState<SolveReport | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);

  const m = formula.clauses.length;
  const literalColour = useCallback(
    (lit: number): Colour => ((lit > 0) === assignment[Math.abs(lit)] ? T : F),
    [assignment]
  );
  const gadgets = useMemo(
    () =>
      formula.clauses.map((c) => {
        const lits = [c[0], c[1] ?? c[0], c[2] ?? c[1] ?? c[0]];
        return cachedGadget(lits.map(literalColour) as [Colour, Colour, Colour]);
      }),
    [formula, literalColour]
  );
  const clashing = gadgets.filter((g) => g.clashes.length > 0).length;

  const render = useCallback(() => {
    const prepared = canvasRef.current && prepareCanvas(canvasRef.current);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    const pulse = 0.5 + 0.5 * Math.sin(timeRef.current * 6);

    // palette triangle, top left
    const pal: [number, number][] = [
      [34, 40],
      [94, 40],
      [64, 88],
    ];
    // literal pairs across the top
    const litY = 150;
    const litLeft = Math.min(150, width * 0.3);
    const span = width - litLeft - 24;
    const pairW = span / formula.n;
    const litPos = (lit: number): [number, number] => {
      const v = Math.abs(lit);
      const cx = litLeft + pairW * (v - 0.5);
      const dx = Math.min(22, pairW * 0.26);
      return [lit > 0 ? cx - dx : cx + dx, litY];
    };
    // gadgets in rows
    const perRow = Math.max(1, Math.floor((width - 16) / GADGET_W));
    const gadgetOrigin = (j: number): [number, number] => {
      const row = Math.floor(j / perRow);
      const inRow = Math.min(perRow, m - row * perRow);
      const col = j - row * perRow;
      const slot = width / inRow;
      return [slot * (col + 0.5), 230 + row * GADGET_H];
    };

    const line = (a: [number, number], b: [number, number], colour: string, w = 1.2) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.stroke();
    };

    // edges: palette triangle
    line(pal[0], pal[1], 'rgba(148,163,184,0.6)', 1.5);
    line(pal[1], pal[2], 'rgba(148,163,184,0.6)', 1.5);
    line(pal[0], pal[2], 'rgba(148,163,184,0.6)', 1.5);
    // literal pairs: to each other and to B
    for (let v = 1; v <= formula.n; v++) {
      line(litPos(v), litPos(-v), 'rgba(148,163,184,0.6)', 1.5);
      line(litPos(v), pal[2], 'rgba(56,189,248,0.18)');
      line(litPos(-v), pal[2], 'rgba(56,189,248,0.18)');
    }

    // gadgets
    formula.clauses.forEach((clause, j) => {
      const [ox, oy] = gadgetOrigin(j);
      const g = gadgets[j];
      const lits = [clause[0], clause[1] ?? clause[0], clause[2] ?? clause[1] ?? clause[0]];
      const at = (e: GadgetEnd): [number, number] | null => {
        if (typeof e === 'number') return [ox + GADGET_POS[e][0], oy + GADGET_POS[e][1]];
        if (e === 'a') return litPos(lits[0]);
        if (e === 'b') return litPos(lits[1]);
        if (e === 'c') return litPos(lits[2]);
        return null; // F, B: drawn as tags
      };
      const broken = g.clashes.length > 0;
      // frame
      ctx.strokeStyle = broken ? `rgba(251,113,133,${0.25 + 0.35 * pulse})` : 'rgba(148,163,184,0.18)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.strokeRect(ox - GADGET_W / 2 + 4, oy - 14, GADGET_W - 8, GADGET_H - 18);
      ctx.setLineDash([]);
      GADGET_EDGES.forEach(([p, q], k) => {
        const clash = g.clashes.includes(k);
        if (p === 'F' || q === 'F' || p === 'B' || q === 'B') {
          // the output's edges to the palette, as short stubs to F and B tags
          const tag = p === 'F' || q === 'F' ? 'F' : 'B';
          const o = at(5)!;
          const t: [number, number] = [o[0] + (tag === 'F' ? -12 : 12), o[1] + 22];
          line(o, t, clash ? `rgba(251,113,133,${0.4 + 0.6 * pulse})` : 'rgba(148,163,184,0.55)', clash ? 3 : 1.2);
          ctx.fillStyle = tag === 'F' ? INK.no : INK.cool;
          ctx.fillRect(t[0] - 5, t[1] - 4, 10, 9);
          label(ctx, tag, t[0], t[1] + 13, INK.dim, 'center');
          return;
        }
        const a = at(p)!;
        const b = at(q)!;
        const external = typeof p !== 'number' || typeof q !== 'number';
        const colour = clash
          ? `rgba(251,113,133,${0.4 + 0.6 * pulse})`
          : external
            ? 'rgba(148,163,184,0.16)'
            : 'rgba(148,163,184,0.6)';
        line(a, b, colour, clash ? 3 : external ? 1 : 1.4);
      });
      for (let i = 0; i < GADGET_SIZE; i++) {
        const [x, y] = at(i)!;
        const involved = g.clashes.some((k) => GADGET_EDGES[k].includes(i));
        disc(ctx, x, y, 7.5, COLOUR_INK[g.colours[i]]);
        if (involved) {
          ctx.strokeStyle = `rgba(255,255,255,${0.4 + 0.6 * pulse})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      label(ctx, GADGET_NAMES[5], ox + GADGET_POS[5][0] + 14, oy + GADGET_POS[5][1], INK.dim);
      label(ctx, `C${subscript(j + 1)}`, ox - GADGET_W / 2 + 10, oy - 14, broken ? INK.no : INK.dim);
      if (broken) label(ctx, 'no colour works', ox, oy + GADGET_H - 24, INK.no, 'center');
    });

    // palette and literal vertices on top
    pal.forEach(([x, y], i) => {
      disc(ctx, x, y, 12, COLOUR_INK[i]);
      label(ctx, COLOUR_NAME[i], x, y + 1, '#ffffff', 'center', `bold ${MONO}`);
    });
    label(ctx, 'palette', 64, 112, INK.dim, 'center');
    for (let v = 1; v <= formula.n; v++)
      for (const lit of [v, -v]) {
        const [x, y] = litPos(lit);
        disc(ctx, x, y, 11, COLOUR_INK[literalColour(lit)]);
        label(ctx, formatLiteral(lit), x, y - 20, INK.text, 'center', MONO);
      }
  }, [formula, gadgets, literalColour, m]);

  useEffect(() => {
    render();
    const ro = new ResizeObserver(render);
    if (canvasRef.current) ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, [render]);

  useAnimationLoop((dt) => {
    timeRef.current += dt;
    render();
  }, clashing > 0);

  const reset = (p: Preset, s: number) => {
    const f = makeFormula(p, s);
    setAssignment(new Array(f.n + 1).fill(false));
    setReport(null);
  };

  const solve = () => {
    const r = threeColour(graph);
    if (r.colours) {
      const a = colouringToAssignment(graph, r.colours, formula.n);
      setAssignment(a);
      setReport({ found: true, nodes: r.nodes, assignment: a });
    } else setReport({ found: false, nodes: r.nodes, assignment: null });
  };

  const satisfied = formula.clauses.filter((c) => clauseSatisfied(c, assignment)).length;
  const edges = graph.edges.length;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        aria-label="The 3-colouring graph built from a formula: palette triangle, literal pairs, and one OR gadget per clause"
      />
      <DemoControls>
        <div className="space-y-2">
          <div className="font-mono text-xs leading-relaxed text-muted-foreground">
            {formula.clauses.map((c, j) => (
              <span key={j} className={clauseSatisfied(c, assignment) ? undefined : 'text-rose-400'}>
                {j > 0 && ' ∧ '}
                {formatClause(c)}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {Array.from({ length: formula.n }, (_, i) => i + 1).map((v) => (
              <ToggleButton
                key={v}
                pressed={assignment[v]}
                onPressedChange={() => {
                  setAssignment((a) => a.map((x, i) => (i === v ? !x : x)));
                  setReport(null);
                }}
                tone={assignment[v] ? 'emerald' : undefined}
                aria-label={`Toggle x${v}`}
              >
                x{subscript(v)} = {assignment[v] ? 'T' : 'F'}
              </ToggleButton>
            ))}
            <ActionButton primary onClick={solve}>
              Solve the colouring
            </ActionButton>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Formula"
            value={preset}
            onValueChange={(p) => {
              setPreset(p);
              reset(p, seed);
            }}
            options={[
              { value: 'small', label: '3 variables, 3 clauses' },
              { value: 'unsat', label: 'All eight clauses (unsatisfiable)' },
              { value: 'random', label: 'Random (4 vars, 5 clauses)' },
            ]}
          />
          {preset === 'random' && (
            <ActionButton
              onClick={() => {
                const s = seed + 1;
                setSeed(s);
                reset('random', s);
              }}
            >
              New formula
            </ActionButton>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={graph.size} label={`vertices = 3 + 2·${formula.n} + 6·${m}`} />
          <DemoStat value={edges} label={`edges = 3 + 3·${formula.n} + 12·${m}`} />
          <DemoStat value={`${m - clashing} / ${m}`} label="gadgets properly coloured" alarming={clashing > 0} />
          <DemoStat value={report ? report.nodes.toLocaleString('en-US') : '—'} label="colour choices tried by the solver" />
        </div>
        <DemoCallout tone={report && !report.found ? 'rose' : clashing > 0 ? 'rose' : 'emerald'}>
          {report ? (
            report.found ? (
              <>
                The backtracking solver 3-coloured all {graph.size} vertices. Reading the T-coloured literal vertices back
                gives{' '}
                {report.assignment!
                  .slice(1)
                  .map((val, i) => `x${subscript(i + 1)} = ${val ? 'T' : 'F'}`)
                  .join(', ')}
                , which satisfies all {m} clauses.
              </>
            ) : (
              <>
                The solver tried {report.nodes.toLocaleString('en-US')} colour choices and proved no 3-colouring exists.
                So no assignment satisfies the formula either: whichever way the switches go, some gadget clashes.
              </>
            )
          ) : clashing > 0 ? (
            <>
              {satisfied} of {m} clauses are satisfied. In {clashing === 1 ? 'the red gadget' : `the ${clashing} red gadgets`}{' '}
              all three inputs are F; every one of the 729 ways to colour the six gadget vertices breaks at least one edge
              (the pulsing one is the best attempt).
            </>
          ) : (
            <>
              Every clause has a T input, so every gadget can be coloured with its output o in T. The whole graph is
              properly 3-coloured — the colouring is a disguised satisfying assignment.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Green = T, rose = F, blue = B. Each literal pair is joined to B, so one of x, ¬x is T and the other F. In each
          gadget, u is or(a, b) and o is or(u, c); the little F and B tags under o stand for edges to the palette, which
          force o to be T. Gadgets are coloured by trying all 3⁶ = 729 options; “Solve the colouring” searches the whole
          graph by backtracking and reads the switches off the result.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
