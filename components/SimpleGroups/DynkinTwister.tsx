'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  FIXED_RANK,
  MIN_RANK,
  availableTwists,
  classicalName,
  formulaText,
  lieGroupNotes,
  lieOrder,
  lieSymbol,
  oddPowers,
  orderFormula,
  primePowers,
  specialTwistCharacteristic,
  type DynkinType,
  type LieGroupSpec,
  type Twist,
} from '@/lib/simple-groups/lie-type';
import { dynkinDiagram, orbitIndex, twistSymmetry, type Diagram, type Symmetry } from '@/lib/simple-groups/dynkin';
import { formatBigInt, log10BigInt } from '@/lib/simple-groups/sporadic';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';

const TYPES: { value: DynkinType; label: string }[] = [
  { value: 'A', label: 'Aₙ' },
  { value: 'B', label: 'Bₙ' },
  { value: 'C', label: 'Cₙ' },
  { value: 'D', label: 'Dₙ' },
  { value: 'E6', label: 'E₆' },
  { value: 'E7', label: 'E₇' },
  { value: 'E8', label: 'E₈' },
  { value: 'F4', label: 'F₄' },
  { value: 'G2', label: 'G₂' },
];
const MAX_RANK = 8;
const Q_LIST = primePowers(32);
const ORBIT_COLORS = ['#f59e0b', '#38bdf8', '#f43f5e', '#a78bfa', '#34d399'];
const NEUTRAL = '#f59e0b';
const UNIT = 92; // px per diagram unit
const NODE_R = 0.16;

const TWIST_LABELS: Record<Twist, string> = {
  none: 'No twist',
  flip: 'Flip (order 2)',
  triality: 'Triality (order 3)',
  special: 'Swap long and short',
};

const frob = (
  <>
    x ↦ x<sup>q</sup>
  </>
);

/** What each twist does, in words. */
function twistStory(spec: LieGroupSpec): React.ReactNode {
  const { type, twist } = spec;
  if (twist === 'flip' && type === 'A')
    return (
      <>
        Flipping Aₙ end to end, paired with the field automorphism {frob} of the field with q² elements, cuts
        out the unitary group: matrices that preserve a Hermitian form.
      </>
    );
  if (twist === 'flip' && type === 'D')
    return (
      <>
        Swapping the two forked ends of Dₙ, paired with {frob} on the field with q² elements, gives the
        orthogonal group of a quadratic form of minus type.
      </>
    );
  if (twist === 'triality')
    return (
      <>
        D₄ alone among Dynkin diagrams has a symmetry of order 3, called triality. Pairing the rotation with the
        order-3 automorphism {frob} of the field with q³ elements gives Steinberg’s triality groups ³D₄(q).
      </>
    );
  if (twist === 'flip' && type === 'E6')
    return (
      <>
        E₆’s left–right flip, paired with {frob} on the field with q² elements, gives the Steinberg groups ²E₆(q).
        The Baby Monster contains a double cover of ²E₆(2).
      </>
    );
  if (twist === 'special' && type === 'B')
    return (
      <>
        Turning B₂ around reverses its arrow, so this is not an ordinary symmetry. In characteristic 2 the long and
        short roots can be swapped anyway, and when q is an odd power of 2 the field has an automorphism whose
        square is x ↦ x². That gives the Suzuki groups Sz(q) = ²B₂(q).
      </>
    );
  if (twist === 'special' && type === 'G2')
    return (
      <>
        Turning G₂ around reverses its arrow. In characteristic 3 the long and short roots can be swapped anyway,
        and when q is an odd power of 3 this gives the Ree groups ²G₂(q).
      </>
    );
  if (twist === 'special' && type === 'F4')
    return (
      <>
        Turning F₄ around reverses its arrow. In characteristic 2 the long and short roots can be swapped anyway,
        and when q is an odd power of 2 this gives the Ree groups ²F₄(q).
      </>
    );
  return null;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const ROTATE_S = 1.5;
const HOLD_S = 1.1;

/** Positions of the nodes at angle θ of the symmetry's motion, with a depth for perspective. */
function posed(diagram: Diagram, sym: Symmetry | null, theta: number) {
  return diagram.nodes.map(({ x, y }) => {
    if (!sym) return { x, y, depth: 0 };
    if (sym.motion === 'flipVertical') {
      const dx = x - sym.axis;
      return { x: sym.axis + dx * Math.cos(theta), y, depth: dx * Math.sin(theta) };
    }
    if (sym.motion === 'flipHorizontal') return { x, y: y * Math.cos(theta), depth: y * Math.sin(theta) };
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return { x: x * c + y * s, y: -x * s + y * c, depth: 0 };
  });
}

function DiagramSvg({
  diagram,
  positions,
  colors,
  arrowAlarm = false,
  title,
  scale = 1,
  guide = null,
}: {
  guide?: Symmetry | null;
  diagram: Diagram;
  positions: { x: number; y: number; depth: number }[];
  colors: string[];
  arrowAlarm?: boolean;
  title: string;
  scale?: number;
}) {
  // Fit the box to the resting diagram so it does not jump while animating.
  const xs = diagram.nodes.map((p) => p.x);
  const ys = diagram.nodes.map((p) => p.y);
  const reach = Math.max(1, ...diagram.nodes.map((p) => Math.hypot(p.x, p.y)));
  const round = diagram.nodes.length === 4 && diagram.name === 'D₄';
  const pad = 0.55;
  const minX = (round ? -reach : Math.min(...xs)) - pad;
  const maxX = (round ? reach : Math.max(...xs)) + pad;
  const minY = (round ? -reach : Math.min(...ys)) - pad;
  const maxY = (round ? reach : Math.max(...ys)) + pad;
  const u = UNIT * scale;
  // Round coordinates so server and client render identical attributes.
  positions = positions.map((p) => ({ x: Math.round(p.x * 1e4) / 1e4, y: Math.round(p.y * 1e4) / 1e4, depth: Math.round(p.depth * 1e4) / 1e4 }));
  const r = (p: { depth: number }) => NODE_R * (1 + 0.22 * p.depth);
  const order = positions.map((p, i) => [p.depth, i] as const).sort((a, b) => a[0] - b[0]);

  return (
    <svg
      viewBox={[minX * u, minY * u, (maxX - minX) * u, (maxY - minY) * u].map((v) => v.toFixed(2)).join(' ')}
      className="mx-auto block h-auto max-h-[280px] w-full"
      style={{ maxWidth: Math.round((maxX - minX) * u) }}
      role="img"
      aria-label={title}
    >
      {guide?.motion === 'flipVertical' && (
        <line
          x1={guide.axis * u}
          x2={guide.axis * u}
          y1={(minY + 0.15) * u}
          y2={(maxY - 0.15) * u}
          stroke="#64748b"
          strokeDasharray="4 5"
        />
      )}
      {guide?.motion === 'flipHorizontal' && (
        <line x1={(minX + 0.15) * u} x2={(maxX - 0.15) * u} y1={0} y2={0} stroke="#64748b" strokeDasharray="4 5" />
      )}
      {guide?.motion === 'rotate120' && (
        <circle cx={0} cy={0} r={u} fill="none" stroke="#64748b" strokeDasharray="4 5" />
      )}
      {diagram.bonds.map((b, i) => {
        const p = positions[b.a];
        const q = positions[b.b];
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const gap = 0.07;
        const offsets = b.label ? [0] : b.multiplicity === 1 ? [0] : b.multiplicity === 2 ? [-gap / 2, gap / 2] : [-gap, 0, gap];
        const lines = offsets.map((o, k) => (
          <line
            key={k}
            x1={(p.x + nx * o) * u}
            y1={(p.y + ny * o) * u}
            x2={(q.x + nx * o) * u}
            y2={(q.y + ny * o) * u}
            stroke="#cbd5e1"
            strokeWidth={2}
            strokeLinecap="round"
          />
        ));
        let arrow = null;
        if (b.shortEnd !== undefined && len > 0.2) {
          const toShort = b.shortEnd === b.b ? 1 : -1;
          const mx = ((p.x + q.x) / 2) * u;
          const my = ((p.y + q.y) / 2) * u;
          const ax = (dx / len) * toShort;
          const ay = (dy / len) * toShort;
          const s = 0.16 * u;
          arrow = (
            <polyline
              points={`${mx - ax * s + nx * s},${my - ay * s + ny * s} ${mx + ax * s * 0.4},${my + ay * s * 0.4} ${mx - ax * s - nx * s},${my - ay * s - ny * s}`}
              fill="none"
              stroke={arrowAlarm ? '#f43f5e' : '#e2e8f0'}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          );
        }
        return (
          <g key={i}>
            {lines}
            {arrow}
            {b.label && (
              <text
                x={((p.x + q.x) / 2) * u}
                y={((p.y + q.y) / 2) * u - 8}
                textAnchor="middle"
                className="fill-foreground text-[13px]"
              >
                {b.label}
              </text>
            )}
          </g>
        );
      })}
      {order.map(([, i]) => {
        const p = positions[i];
        return (
          <g key={i}>
            <circle cx={p.x * u} cy={p.y * u} r={r(p) * u} fill={colors[i]} stroke="#0a0a1a" strokeWidth={2} />
            {diagram.doubled?.includes(i) && (
              <circle cx={p.x * u} cy={p.y * u} r={r(p) * u + 5} fill="none" stroke={colors[i]} strokeWidth={1.5} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function DynkinTwister() {
  const [type, setType] = useState<DynkinType>('D');
  const [rank, setRank] = useState(4);
  const [qIndex, setQIndex] = useState(0);
  const [twist, setTwist] = useState<Twist>('triality');
  const [playing, setPlaying] = useState(true);
  const [clock, setClock] = useState(0);

  const n = FIXED_RANK[type] ?? Math.max(rank, MIN_RANK[type as 'A' | 'B' | 'C' | 'D']);
  const specialChar = specialTwistCharacteristic(type, n);
  const qList = twist === 'special' && specialChar ? oddPowers(specialChar, specialChar === 2 ? 2048 : 2187) : Q_LIST;
  const q = qList[Math.min(qIndex, qList.length - 1)];
  const spec: LieGroupSpec = { type, n, q, twist };

  const diagram = useMemo(() => dynkinDiagram(type, n), [type, n]);
  const sym = useMemo(() => twistSymmetry(type, n, twist), [type, n, twist]);
  const orbits = useMemo(() => orbitIndex(diagram.nodes.length, sym?.permutation ?? null), [diagram, sym]);

  // Drive the animation clock.
  useEffect(() => {
    if (!sym || !playing) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      setClock((c) => c + (now - last) / 1000);
      last = now;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [sym, playing]);

  const step = sym?.motion === 'rotate120' ? (2 * Math.PI) / 3 : Math.PI;
  const period = ROTATE_S + HOLD_S;
  const cycles = Math.floor(clock / period);
  const local = Math.min(1, (clock - cycles * period) / ROTATE_S);
  const theta = sym ? (cycles + ease(local)) * step : 0;
  // For long/short swaps, the arrow points "wrong" whenever the diagram is turned round.
  const turned = sym?.swapsLengths ? Math.cos(theta) < 0 : false;

  const positions = posed(diagram, sym, theta);
  const colors = diagram.nodes.map((_, i) => (sym ? ORBIT_COLORS[orbits[i] % ORBIT_COLORS.length] : NEUTRAL));

  const twists = availableTwists(type, n, q);
  const order = lieOrder(spec);
  const notes = lieGroupNotes(spec);
  const simple = notes.every((x) => x.simple);
  const name = classicalName(spec);
  const digits = order.toString().length;

  const chooseType = (t: DynkinType) => {
    setType(t);
    if (!FIXED_RANK[t]) setRank((r) => Math.max(r, MIN_RANK[t as 'A' | 'B' | 'C' | 'D']));
    const nn = FIXED_RANK[t] ?? Math.max(rank, MIN_RANK[t as 'A' | 'B' | 'C' | 'D']);
    if (!availableTwists(t, nn, q).includes(twist) || twist === 'special') {
      setTwist('none');
      setQIndex(Math.max(0, Q_LIST.indexOf(q)));
    }
    setClock(0);
  };

  const chooseRank = (r: number) => {
    setRank(r);
    if (!availableTwists(type, r, q).includes(twist)) {
      setTwist('none');
      if (twist === 'special') setQIndex(Math.max(0, Q_LIST.indexOf(q)));
    }
    setClock(0);
  };

  const chooseTwist = (t: Twist) => {
    if (t === 'special') {
      // Start from the smallest q where the twisted group is simple (8 or 27).
      setQIndex(1);
    } else if (twist === 'special') {
      setQIndex(Math.max(0, Q_LIST.indexOf(q)));
    }
    setTwist(t);
    setClock(0);
    setPlaying(true);
  };

  const possibleTwists: Twist[] = ['none'];
  if ((type === 'A' && n >= 2) || type === 'D' || type === 'E6') possibleTwists.push('flip');
  if (type === 'D' && n === 4) possibleTwists.push('triality');
  if (specialChar) possibleTwists.push('special');

  const field =
    twist === 'flip' ? (
      <>
        the field with q² = {q * q} elements
      </>
    ) : twist === 'triality' ? (
      <>
        the field with q³ = {q ** 3} elements
      </>
    ) : null;

  return (
    <DemoFrame>
      <div className="relative bg-[#0a0a1a] px-4 pb-4 pt-10">
        <div className="absolute left-4 top-3 text-xs text-white/70">
          Dynkin diagram <span className="font-semibold text-white">{diagram.name}</span>
          {sym && (
            <span>
              {' '}
              · symmetry of order {sym.motion === 'rotate120' ? 3 : 2}
              {sym.swapsLengths && turned && <span className="text-rose-300"> · arrow reversed</span>}
            </span>
          )}
        </div>
        <DiagramSvg
          diagram={diagram}
          positions={positions}
          colors={colors}
          arrowAlarm={turned}
          guide={sym}
          title={`Dynkin diagram ${diagram.name}${sym ? ', turning under its symmetry' : ''}`}
        />
        {sym && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-white/10 pt-3">
            <div className="text-xs text-white/70">
              Fold along the symmetry: each color becomes one node of{' '}
              <span className="font-semibold text-white">{sym.folded.name}</span>
            </div>
            <div className="w-56">
              <DiagramSvg
                diagram={sym.folded}
                positions={sym.folded.nodes.map((p) => ({ ...p, depth: 0 }))}
                colors={sym.foldedOrbits.map((o) => ORBIT_COLORS[o % ORBIT_COLORS.length])}
                title={`Folded diagram ${sym.folded.name}`}
                scale={0.75}
              />
            </div>
          </div>
        )}
      </div>

      <DemoControls>
        <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
          <div className="space-y-3">
            <div>
              <div className="mb-1.5 text-xs text-muted-foreground">Diagram</div>
              <OptionGroup aria-label="Dynkin type" value={type} onValueChange={chooseType} options={TYPES} />
            </div>
            {!FIXED_RANK[type] && (
              <LabeledSlider
                label="Rank n (number of nodes)"
                value={n}
                min={MIN_RANK[type as 'A' | 'B' | 'C' | 'D']}
                max={MAX_RANK}
                onValueChange={chooseRank}
              />
            )}
            <LabeledSlider
              label="Field size q"
              value={Math.min(qIndex, qList.length - 1)}
              displayValue={q}
              min={0}
              max={qList.length - 1}
              onValueChange={(i) => setQIndex(i)}
            />
            {twist === 'special' && (
              <DemoNote>q runs over odd powers of {specialChar}, the only fields where this twist exists.</DemoNote>
            )}
          </div>
          <div className="space-y-3">
            <div>
              <div className="mb-1.5 text-xs text-muted-foreground">Twist by a symmetry of the diagram</div>
              <OptionGroup
                aria-label="Twist"
                value={twist}
                onValueChange={chooseTwist}
                options={possibleTwists.map((t) => ({
                  value: t,
                  label: TWIST_LABELS[t],
                  disabled: t === 'special' ? false : !twists.includes(t),
                }))}
              />
              {possibleTwists.length === 1 && (
                <DemoNote className="mt-1.5">
                  {diagram.name} has no symmetries{type === 'B' || type === 'C' ? ' (its arrow rules out a flip)' : ''}, so
                  it has no twisted version. Try Aₙ, Dₙ, E₆, or the special swaps on B₂, G₂ and F₄.
                </DemoNote>
              )}
            </div>
            {sym && (
              <div className="flex gap-2">
                <ActionButton onClick={() => setPlaying((p) => !p)}>{playing ? 'Pause' : 'Play'}</ActionButton>
                <ActionButton onClick={() => setClock(0)}>Restart</ActionButton>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-lg border bg-muted/40 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="text-lg font-semibold text-foreground">
              {lieSymbol(spec)}
              {name && <span className="text-foreground/70"> = {name}</span>}
            </div>
            <span
              className={`rounded-full border px-2 py-0.5 text-xs ${
                simple ? 'border-emerald-500/50 text-emerald-600 dark:text-emerald-300' : 'border-rose-500/50 text-rose-600 dark:text-rose-300'
              }`}
            >
              {simple ? 'simple' : 'not simple'}
            </span>
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            Order = <span className="text-foreground/90">{formulaText(orderFormula(spec))}</span>, with q = {q}
            {field && <> · built over {field}</>}
          </div>
          <div className="mt-1 break-all font-mono text-sm text-module">{formatBigInt(order)}</div>
          <div className="text-xs text-muted-foreground">
            {digits} digit{digits === 1 ? '' : 's'}
            {digits > 6 && (
              <>
                , about 10<sup>{log10BigInt(order).toFixed(1)}</sup>
              </>
            )}
          </div>
          {notes.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm text-foreground/80">
              {notes.map((x) => (
                <li key={x.text}>{x.text}</li>
              ))}
            </ul>
          )}
        </div>

        {sym && <DemoCallout>{twistStory(spec)}</DemoCallout>}
        {twist === 'special' && !twists.includes('special') && (
          <DemoNote>This q is not an odd power of {specialChar}.</DemoNote>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
