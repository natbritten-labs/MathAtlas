'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  CLASSES,
  HYPOTHESES,
  INCLUSIONS,
  RULES,
  SEPARATIONS,
  className,
  closeUnder,
  type ClassId,
  type Closure,
  type Fact,
  type HypothesisId,
} from '@/lib/pnp/zoo';
import { INK, SERIES } from '../shared/canvas';

/**
 * The classes as a Hasse diagram: a line means the lower class is contained
 * in the upper one. Hypothesis toggles feed an inference engine that works
 * out which classes are forced to merge and names the theorem behind each
 * step; hypotheses that contradict a proved separation are refused.
 */

const WIDTH = 360;
const HEIGHT = 624;

const POSITION: Record<ClassId, [number, number]> = {
  EXPSPACE: [180, 28],
  NEXP: [180, 80],
  EXP: [180, 132],
  PSPACE: [180, 190],
  PH: [232, 250],
  BQP: [46, 312],
  Sigma2: [168, 312],
  Pi2: [292, 312],
  BPP: [56, 378],
  NP: [180, 378],
  coNP: [304, 378],
  RP: [106, 442],
  NPcoNP: [250, 442],
  P: [180, 502],
  NL: [180, 552],
  L: [180, 600],
};

const GROUP_COLOURS = [SERIES[1], SERIES[2], SERIES[3], SERIES[4]];

function boxWidth(id: ClassId): number {
  return Math.max(38, className(id).length * 7.4 + 16);
}

/** A gently bowed path between two classes, for inclusions that are not lines of the proved diagram. */
function bowed(a: ClassId, b: ClassId): string {
  const [x1, y1] = POSITION[a];
  const [x2, y2] = POSITION[b];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  const bend = Math.min(46, length * 0.22);
  const cx = (x1 + x2) / 2 - (dy / length) * bend;
  const cy = (y1 + y2) / 2 + (dx / length) * bend;
  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

function statement(fact: { sub: ClassId; sup: ClassId }): string {
  return `${className(fact.sub)} ⊆ ${className(fact.sup)}`;
}

function Chain({ chain }: { chain: Fact[] }) {
  return (
    <ol className="mt-1 space-y-0.5">
      {chain.map((fact, i) => (
        <li key={i}>
          <span className="font-mono">{statement(fact)}</span>
          <span className="text-muted-foreground"> — {fact.reason}</span>
        </li>
      ))}
    </ol>
  );
}

export function ClassZoo() {
  const [active, setActive] = useState<HypothesisId[]>([]);
  const [selected, setSelected] = useState<ClassId>('NP');
  const [separation, setSeparation] = useState<number | null>(0);
  const [refusal, setRefusal] = useState<{ id: HypothesisId; closure: Closure } | null>(null);

  const base = useMemo(() => closeUnder([]), []);
  const closure = useMemo(() => closeUnder(active), [active]);
  const merged = closure.groups.filter((group) => group.length > 1);
  const groupIndex = (id: ClassId) => merged.findIndex((group) => group.includes(id));
  const groupColour = (id: ClassId) => {
    const i = groupIndex(id);
    return i < 0 ? null : GROUP_COLOURS[i % GROUP_COLOURS.length];
  };

  const toggle = (id: HypothesisId, on: boolean) => {
    if (!on) {
      setActive((all) => all.filter((h) => h !== id));
      setRefusal(null);
      return;
    }
    const attempt = closeUnder([...active, id]);
    if (attempt.contradiction) {
      setRefusal({ id, closure: attempt });
      return;
    }
    setRefusal(null);
    setActive((all) => [...all, id]);
  };

  const sep = separation === null ? null : SEPARATIONS[separation];
  const onSeparation = (sub: ClassId, sup: ClassId) =>
    sep !== null && base.includes(sep.smaller, sub) && base.includes(sup, sep.larger);

  const proved = new Set(INCLUSIONS.map((inc) => `${inc.sub}>${inc.sup}`));
  const hypothesised = HYPOTHESES.filter((h) => active.includes(h.id)).flatMap((h) =>
    h.statements.map(([sub, sup]) => ({ sub, sup })),
  );
  // New inclusions worth a line of their own: not along a proved line, and not inside a merged group.
  const extra = [
    ...hypothesised.map((s) => ({ ...s, hypothesis: true })),
    ...closure.derived.map((s) => ({ sub: s.sub, sup: s.sup, hypothesis: false })),
  ].filter(
    (s, i, all) =>
      !proved.has(`${s.sup}>${s.sub}`) &&
      (s.hypothesis || groupIndex(s.sub) < 0 || groupIndex(s.sub) !== groupIndex(s.sup)) &&
      all.findIndex((t) => t.sub === s.sub && t.sup === s.sup) === i,
  );

  const info = CLASSES.find((c) => c.id === selected)!;
  const group = closure.groups.find((members) => members.includes(selected)) ?? [selected];
  const bottom = group[0];
  const top = group[group.length - 1];
  // Why the group is one class: the chain that brings its highest member down to its lowest.
  const collapseChain = group.length > 1 ? closure.explain(top, bottom) : null;
  const newFacts = closure.derived;
  const refused = refusal ? HYPOTHESES.find((h) => h.id === refusal.id) : null;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }} className="grid gap-4 p-3 sm:p-4 md:grid-cols-[minmax(0,380px)_1fr]">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="mx-auto block w-full max-w-[400px] select-none"
          role="group"
          aria-label="Complexity classes, smallest at the bottom. A line means the lower class is contained in the upper one. Tap a class for details."
        >
          {INCLUSIONS.map((inc) => {
            const [x1, y1] = POSITION[inc.sub];
            const [x2, y2] = POSITION[inc.sup];
            const same = groupIndex(inc.sub) >= 0 && groupIndex(inc.sub) === groupIndex(inc.sup);
            const colour = same ? groupColour(inc.sub)! : onSeparation(inc.sub, inc.sup) ? INK.hard : INK.muted;
            return (
              <g key={`${inc.sub}-${inc.sup}`}>
                {same && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeOpacity={0.28} strokeWidth={22} strokeLinecap="round" />}
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={same ? 3 : onSeparation(inc.sub, inc.sup) ? 2.2 : 1.3} />
              </g>
            );
          })}
          {extra.map((s) => (
            <path
              key={`${s.sub}-${s.sup}`}
              d={bowed(s.sub, s.sup)}
              fill="none"
              stroke={INK.accent}
              strokeWidth={s.hypothesis ? 2.4 : 1.8}
              strokeDasharray={s.hypothesis ? '7 4' : '2 4'}
              strokeLinecap="round"
            />
          ))}
          {CLASSES.map((c) => {
            const [x, y] = POSITION[c.id];
            const w = boxWidth(c.id);
            const colour = groupColour(c.id);
            const isSelected = c.id === selected;
            const separated = sep !== null && (sep.smaller === c.id || sep.larger === c.id);
            return (
              <g
                key={c.id}
                role="button"
                tabIndex={0}
                aria-label={`${c.name}${isSelected ? ', selected' : ''}`}
                className="cursor-pointer outline-none"
                onClick={() => setSelected(c.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelected(c.id);
                  }
                }}
              >
                <rect x={x - w / 2 - 4} y={y - 19} width={w + 8} height={38} fill="transparent" />
                {separated && (
                  <rect x={x - w / 2 - 4} y={y - 17} width={w + 8} height={34} rx={10} fill="none" stroke={INK.hard} strokeWidth={2} />
                )}
                <rect
                  x={x - w / 2}
                  y={y - 13}
                  width={w}
                  height={26}
                  rx={7}
                  fill={colour ? '#241f3d' : '#141432'}
                  stroke={isSelected ? INK.accent : (colour ?? INK.axis)}
                  strokeWidth={isSelected ? 3 : colour ? 2 : 1.2}
                />
                <text
                  x={x}
                  y={y + 0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={13}
                  fontWeight={600}
                  fill={colour ?? INK.text}
                >
                  {c.name}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="space-y-3 text-sm" style={{ color: INK.text }}>
          <div className="rounded-lg p-3" style={{ background: INK.panel }} aria-live="polite">
            <div className="text-base font-semibold" style={{ color: INK.accent }}>
              {info.name}
            </div>
            <p className="mt-1">{info.definition}</p>
            <p className="mt-2">
              <span style={{ color: INK.dim }}>Lives here: </span>
              {info.example}
            </p>
            <p className="mt-2">
              <span style={{ color: INK.dim }}>Known: </span>
              {info.known}
            </p>
            {group.length > 1 && (
              <p className="mt-2" style={{ color: groupColour(selected) ?? INK.text }}>
                Under the hypotheses switched on: {group.map(className).join(' = ')}.
              </p>
            )}
          </div>

          <div>
            <div className="mb-1 text-[11px]" style={{ color: INK.dim }}>
              The only proved separations. Tap one to see where the strict inclusion must be hiding.
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SEPARATIONS.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={separation === i}
                  onClick={() => setSeparation(separation === i ? null : i)}
                  className="rounded-md border px-2 py-1 font-mono text-xs"
                  style={{
                    borderColor: INK.hard,
                    color: separation === i ? '#0a0a1a' : INK.hard,
                    background: separation === i ? INK.hard : 'transparent',
                  }}
                >
                  {className(s.smaller)} ≠ {className(s.larger)}
                </button>
              ))}
            </div>
            {sep && (
              <p className="mt-2 text-xs" style={{ color: INK.dim }}>
                <span style={{ color: INK.hard }}>
                  {className(sep.smaller)} ≠ {className(sep.larger)}
                </span>{' '}
                by {sep.theorem}. So on every route up the rose lines at least one inclusion is strict. For no single
                line is it known to be that one.
              </p>
            )}
          </div>
        </div>
      </div>

      <DemoControls>
        <div>
          <div className="mb-2 text-xs text-muted-foreground">Suppose that …</div>
          <div className="flex flex-wrap items-center gap-2">
            {HYPOTHESES.map((h) => (
              <ToggleButton key={h.id} pressed={active.includes(h.id)} onPressedChange={(on) => toggle(h.id, on)} title={h.standing}>
                {h.label}
              </ToggleButton>
            ))}
            <ActionButton
              onClick={() => {
                setActive([]);
                setRefusal(null);
              }}
              disabled={active.length === 0 && !refusal}
            >
              Clear
            </ActionButton>
          </div>
          {active.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
              {HYPOTHESES.filter((h) => active.includes(h.id)).map((h) => (
                <li key={h.id}>
                  <span className="font-mono text-foreground">{h.label}</span>: {h.standing}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={CLASSES.length} label="classes in the diagram" />
          <DemoStat value={closure.groups.length} label="classes still distinct under the hypotheses" tone={merged.length ? 'amber' : undefined} />
          <DemoStat value={INCLUSIONS.length} label="proved inclusions (the lines); none is known to be strict" tone="cyan" />
          <DemoStat value={SEPARATIONS.length} label="proved separations, all from hierarchy theorems" tone="rose" />
        </div>

        {refusal && refused && refusal.closure.contradiction && (
          <DemoCallout tone="rose">
            <strong>Refused: {refused.label}</strong>
            {active.length > 0 ? <> (together with {HYPOTHESES.filter((h) => active.includes(h.id)).map((h) => h.label).join(' and ')})</> : null}{' '}
            contradicts a theorem. It would give {className(refusal.closure.contradiction.separation.larger)} ⊆{' '}
            {className(refusal.closure.contradiction.separation.smaller)}:
            <Chain chain={refusal.closure.contradiction.chain} />
            <p className="mt-1">
              But {className(refusal.closure.contradiction.separation.smaller)} ≠{' '}
              {className(refusal.closure.contradiction.separation.larger)} is proved, by{' '}
              {refusal.closure.contradiction.separation.theorem}.
            </p>
          </DemoCallout>
        )}

        <DemoCallout tone={merged.length ? 'amber' : 'indigo'}>
          {active.length === 0 ? (
            <>
              Nothing is assumed, and nothing merges: {CLASSES.length} classes, {INCLUSIONS.length} proved inclusions,
              and not one of them known to be strict. Switch on a hypothesis and the engine works
              out what it would force. Try P = NP, then NP = co-NP on its own, then L = P together with P = PSPACE.
            </>
          ) : (
            <>
              {merged.length === 0 ? (
                <p>
                  No two classes of the diagram are forced to be equal by{' '}
                  {HYPOTHESES.filter((h) => active.includes(h.id)).map((h) => h.label).join(' and ')}, as far as the
                  theorems the engine knows can tell. The dashed lines are the new inclusions.
                </p>
              ) : (
                merged.map((members, i) => (
                  <p key={i} className={i > 0 ? 'mt-1' : undefined}>
                    <span style={{ color: GROUP_COLOURS[i % GROUP_COLOURS.length] }}>■</span> Forced equal:{' '}
                    <span className="font-mono">{members.map(className).join(' = ')}</span>
                  </p>
                ))
              )}
              {newFacts.length > 0 && (
                <>
                  <p className="mt-2 font-medium">Steps the engine had to derive:</p>
                  <Chain chain={newFacts} />
                </>
              )}
              {collapseChain && collapseChain.length > 0 && (
                <>
                  <p className="mt-2 font-medium">
                    Why {className(top)} falls to {className(bottom)}:
                  </p>
                  <Chain chain={collapseChain} />
                </>
              )}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Smaller classes are lower; a grey line means the lower class is contained in the upper one, and every such
          line is a theorem. Rose marks a proved separation and the lines it must run through. Dashed indigo is a
          hypothesis, dotted indigo an inclusion derived from it, and a coloured band joins classes that the
          hypotheses force to be equal. The engine knows the {INCLUSIONS.length} inclusions, complementation, the{' '}
          {SEPARATIONS.length} separations and {RULES.length} conditional theorems (two collapse theorems,
          Karp–Lipton with Adleman, Ko, and padding). It computes consequences from those alone, so classes it leaves
          apart are not thereby shown to differ, and it may miss consequences that other theorems would give.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
