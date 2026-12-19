'use client';

/**
 * ArrowDiagram: a function between small finite sets, drawn as arrows the reader can draw.
 *
 * Two columns of labelled discs inside soft blobs, the domain in INK.a (sky) and the codomain in
 * INK.b (amber), with one arrow per input. A function from {0, …, n − 1} to {0, …, m − 1} is a
 * `PartialFunction` from lib/set-theory/functions.ts: value[i] is the target of input i, or null when
 * input i has no arrow yet.
 *
 * Drawing (whenever `onChange` is given and `readOnly` is not set):
 *  - drag from a domain disc to a codomain disc;
 *  - or tap a domain disc (it is ringed in INK.handle) and then tap a codomain disc;
 *  - or by keyboard: Tab to a domain disc, Enter or Space to pick it, Tab or the arrow keys to a
 *    codomain disc (← → move between columns, ↑ ↓ within one), Enter or Space to draw the arrow.
 *    Escape cancels a pick; Delete or Backspace on a domain disc removes its arrow.
 * Drawing from an input that already has an arrow replaces that arrow (a function has exactly one
 * arrow per input). Tapping the picked disc a second time removes its arrow, so no "clear" button is
 * needed. Dragging and dropping anywhere other than a target leaves the old arrow alone.
 *
 * Highlights (`highlight`): `collision` — a pair of inputs with the same target, both arrows drawn
 * in INK.bad and the shared target ringed; `missed` — targets nothing reaches, ringed in dashed
 * INK.missed; `image` — targets that are reached, filled in INK.result; `emphasise` — inputs whose
 * arrows are drawn in INK.result. Pass `highlight="auto"` to have the collision (always) and the
 * missed targets (once every input has an arrow) worked out by `classify`. `arrowColours[i]`
 * overrides the colour of input i's arrow (highlights still win).
 *
 * Composition: pass `then` to add a third column C (in INK.c) and a second function g from the
 * codomain B to C, so the diagram shows A → B → C. The middle column is then both the targets of f
 * and the sources of g; each function has its own value, onChange and highlight. (For a picture of
 * g ∘ f alone, render a second two-column diagram from A to C beside it.)
 *
 * Colours: `columnSets` picks which set colour each column wears (default sky, amber, fuchsia).
 *
 * Accessibility: every interactive disc is a focusable role="button" with an aria-label naming the
 * element, its set and its arrow; a visually hidden description lists every arrow and is linked by
 * aria-describedby; picks and new arrows are announced in a polite live region.
 *
 * Sizes up to about 7 per column fit a 390 px phone; the SVG scales to its container's width.
 * Element names default to 1, 2, 3, … in the domain, a, b, c, … in the codomain and p, q, r, … in a
 * third column (`defaultNames`).
 */
import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import { classify, type PartialFunction } from '@/lib/set-theory/functions';
import { INK, SETS, SETS_SOFT } from './canvas';
import { useHoldTouch } from '@/hooks/useTouchDrag';

export interface ArrowHighlight {
  /** Two inputs with the same target: both arrows glow in INK.bad. */
  collision?: readonly [number, number] | null;
  /** Targets that nothing reaches: ringed in dashed INK.missed. */
  missed?: readonly number[];
  /** Fill every reached target in INK.result (the image f(A)). */
  image?: boolean;
  /** Inputs whose arrows are drawn in INK.result. */
  emphasise?: readonly number[];
}

interface ArrowMap {
  value: PartialFunction;
  /** Omit (or set readOnly on the diagram) to make this function's arrows fixed. */
  onChange?: (next: PartialFunction) => void;
  highlight?: ArrowHighlight | 'auto';
  /** Colour for each input's arrow (null or missing: the default INK.arrow). */
  arrowColours?: readonly (string | null | undefined)[];
  /** The function's name, shown between the columns. */
  label?: string;
}

export interface ArrowDiagramProps {
  /** Size of the domain A (0 to about 7). */
  n: number;
  /** Size of the codomain B. */
  m: number;
  /** The arrows of f: value[i] is the target of input i, or null for no arrow yet. Length n. */
  value: PartialFunction;
  onChange?: (next: PartialFunction) => void;
  /** No drawing at all, for both functions. */
  readOnly?: boolean;
  domainLabel?: string;
  codomainLabel?: string;
  domainNames?: readonly string[];
  codomainNames?: readonly string[];
  /** The name of f, shown between the columns (default "f"). */
  functionLabel?: string;
  highlight?: ArrowHighlight | 'auto';
  arrowColours?: readonly (string | null | undefined)[];
  /** A third column C and a function g from B to C, for composition. */
  then?: { size: number; label?: string; names?: readonly string[]; map: ArrowMap };
  /**
   * Which set colour each column wears, as indices into SETS (0 sky, 1 amber, 2 fuchsia). Default
   * [0, 1, 2]. A composite g ∘ f from A to C drawn on its own passes [0, 2]; a right inverse B → A
   * passes [1, 0].
   */
  columnSets?: readonly (0 | 1 | 2)[];
  /** The accessible name of the whole diagram. */
  ariaLabel?: string;
  className?: string;
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

/** Default element names: column 0 is 1, 2, 3, …; column 1 is a, b, c, …; column 2 is p, q, r, … */
export function defaultNames(column: number, size: number): string[] {
  return Array.from({ length: size }, (_, i) =>
    column === 0 ? String(i + 1) : column === 1 ? (LETTERS[i] ?? `b${i}`) : (LETTERS[(i + 15) % 26] ?? `c${i}`),
  );
}

interface Column {
  size: number;
  label: string;
  names: readonly string[];
  colour: string;
  soft: string;
}

interface ResolvedMap extends ArrowMap {
  editable: boolean;
  label: string;
  hl: ArrowHighlight;
}

const R = 15;
const ROW = 46;
const TOP = 52;
const COL_W = 160;
const SIDE = 80;

function resolveHighlight(h: ArrowHighlight | 'auto' | undefined, value: PartialFunction, m: number): ArrowHighlight {
  if (h !== 'auto') return h ?? {};
  const c = classify(value, m);
  return { collision: c.collision, missed: c.total ? c.missed : [] };
}

type Key = { col: number; idx: number };

export function ArrowDiagram({
  n,
  m,
  value,
  onChange,
  readOnly = false,
  domainLabel = 'A',
  codomainLabel = 'B',
  domainNames,
  codomainNames,
  columnSets = [0, 1, 2],
  functionLabel = 'f',
  highlight,
  arrowColours,
  then,
  ariaLabel,
  className,
}: ArrowDiagramProps) {
  const uid = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const discRefs = useRef(new Map<string, SVGGElement>());
  const [pending, setPending] = useState<Key | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: Key; x: number; y: number; sx: number; sy: number; moved: boolean } | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const columns: Column[] = useMemo(() => {
    const cols: Column[] = [
      { size: n, label: domainLabel, names: domainNames ?? defaultNames(0, n), colour: SETS[columnSets[0] ?? 0], soft: SETS_SOFT[columnSets[0] ?? 0] },
      { size: m, label: codomainLabel, names: codomainNames ?? defaultNames(1, m), colour: SETS[columnSets[1] ?? 1], soft: SETS_SOFT[columnSets[1] ?? 1] },
    ];
    if (then) cols.push({ size: then.size, label: then.label ?? 'C', names: then.names ?? defaultNames(2, then.size), colour: SETS[columnSets[2] ?? 2], soft: SETS_SOFT[columnSets[2] ?? 2] });
    return cols;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- columnSets is compared by value
  }, [n, m, domainLabel, codomainLabel, domainNames, codomainNames, then, columnSets.join()]);

  const maps: ResolvedMap[] = useMemo(() => {
    const first: ResolvedMap = {
      value,
      onChange,
      arrowColours,
      label: functionLabel,
      editable: !readOnly && !!onChange,
      hl: resolveHighlight(highlight, value, m),
    };
    const out = [first];
    if (then) {
      const g = then.map;
      out.push({ ...g, label: g.label ?? 'g', editable: !readOnly && !!g.onChange, hl: resolveHighlight(g.highlight, g.value, then.size) });
    }
    return out;
  }, [value, onChange, arrowColours, functionLabel, readOnly, highlight, m, then]);

  const maxSize = Math.max(1, ...columns.map((c) => c.size));
  const width = SIDE * 2 + COL_W * (columns.length - 1);
  const height = TOP + maxSize * ROW + 18;
  const colX = (c: number) => SIDE + c * COL_W;
  const rowY = (c: number, i: number) => TOP + ((maxSize - columns[c].size) / 2) * ROW + (i + 0.5) * ROW;
  const name = (c: number, i: number) => columns[c].names[i] ?? String(i);

  const isSource = (c: number) => c < maps.length && maps[c].editable;
  const isTarget = (c: number) => c > 0 && maps[c - 1].editable;
  const interactive = (c: number) => isSource(c) || isTarget(c);

  const setArrow = useCallback(
    (k: number, from: number, to: number | null) => {
      const map = maps[k];
      if (!map.editable || !map.onChange) return;
      // A pick made before a set shrank may point past the end: ignore it rather than grow the array.
      if (from < 0 || from >= columns[k].size) return;
      if (to !== null && (to < 0 || to >= columns[k + 1].size)) return;
      const next = Array.from({ length: columns[k].size }, (_, i) => (map.value[i] ?? null) as number | null);
      next[from] = to;
      map.onChange(next);
    },
    [maps, columns],
  );

  const describeArrow = (k: number, i: number, to: number | null) =>
    to === null
      ? `Arrow from ${name(k, i)} removed.`
      : `${maps[k].label}(${name(k, i)}) = ${name(k + 1, to)}.`;

  const tap = (col: number, idx: number) => {
    const live = pending && pending.col < columns.length && pending.idx < columns[pending.col].size ? pending : null;
    if (pending && !live) setPending(null);
    if (live) {
      if (live.col === col && live.idx === idx) {
        const had = maps[col].value[idx] !== null && maps[col].value[idx] !== undefined;
        if (had) setArrow(col, idx, null);
        setPending(null);
        setAnnouncement(had ? describeArrow(col, idx, null) : `${name(col, idx)} put down.`);
        return;
      }
      if (col === live.col + 1 && maps[live.col].editable) {
        setArrow(live.col, live.idx, idx);
        setAnnouncement(describeArrow(live.col, live.idx, idx));
        setPending(null);
        return;
      }
    }
    if (isSource(col)) {
      setPending({ col, idx });
      setAnnouncement(`${name(col, idx)} picked. Now choose its target in ${columns[col + 1].label}.`);
    } else {
      setPending(null);
      setAnnouncement(`Pick an element of ${columns[col - 1]?.label ?? 'the domain'} first.`);
    }
  };

  const toViewBox = (clientX: number, clientY: number): [number, number] => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return [0, 0];
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return [p.x, p.y];
  };

  const discAt = (col: number, x: number, y: number): number | null => {
    if (col >= columns.length) return null;
    let best: number | null = null;
    let bestD = 30;
    for (let i = 0; i < columns[col].size; i++) {
      const d = Math.hypot(x - colX(col), y - rowY(col, i));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  };

  const onPointerDown = (e: React.PointerEvent, col: number, idx: number) => {
    if (!interactive(col)) return;
    e.preventDefault();
    const [x, y] = toViewBox(e.clientX, e.clientY);
    svgRef.current?.setPointerCapture?.(e.pointerId);
    discRefs.current.get(`${col}:${idx}`)?.focus({ preventScroll: true });
    setDrag({ from: { col, idx }, x, y, sx: e.clientX, sy: e.clientY, moved: false });
  };

  useHoldTouch(svgRef, () => drag !== null);

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const [x, y] = toViewBox(e.clientX, e.clientY);
    const moved = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6;
    setDrag({ ...drag, x, y, moved: moved && isSource(drag.from.col) });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (svgRef.current?.hasPointerCapture?.(e.pointerId)) svgRef.current.releasePointerCapture(e.pointerId);
    if (!d.moved) {
      tap(d.from.col, d.from.idx);
      return;
    }
    const [x, y] = toViewBox(e.clientX, e.clientY);
    const target = discAt(d.from.col + 1, x, y);
    if (target !== null) {
      setArrow(d.from.col, d.from.idx, target);
      setAnnouncement(describeArrow(d.from.col, d.from.idx, target));
    }
    setPending(null);
  };

  const focusDisc = (col: number, idx: number) => discRefs.current.get(`${col}:${idx}`)?.focus();

  const onKeyDown = (e: React.KeyboardEvent, col: number, idx: number) => {
    const size = columns[col].size;
    switch (e.key) {
      case 'Enter':
      case ' ':
        e.preventDefault();
        tap(col, idx);
        break;
      case 'Escape':
        if (pending) {
          e.preventDefault();
          setPending(null);
          setAnnouncement('Pick cancelled.');
        }
        break;
      case 'Delete':
      case 'Backspace':
        if (isSource(col) && maps[col].value[idx] !== null) {
          e.preventDefault();
          setArrow(col, idx, null);
          setAnnouncement(describeArrow(col, idx, null));
        }
        break;
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        if (size > 0) focusDisc(col, (idx + (e.key === 'ArrowDown' ? 1 : size - 1)) % size);
        break;
      }
      case 'ArrowRight':
      case 'ArrowLeft': {
        e.preventDefault();
        const c = col + (e.key === 'ArrowRight' ? 1 : -1);
        if (c >= 0 && c < columns.length && columns[c].size > 0 && interactive(c)) focusDisc(c, Math.min(idx, columns[c].size - 1));
        break;
      }
    }
  };

  // Which targets each function reaches, for labels and the image highlight.
  const reachedBy = maps.map((map, k) => {
    const out: number[][] = Array.from({ length: columns[k + 1].size }, () => []);
    map.value.forEach((t, i) => {
      if (t !== null && t !== undefined && t >= 0 && t < out.length) out[t].push(i);
    });
    return out;
  });

  const discLabel = (col: number, idx: number): string => {
    const parts = [`${name(col, idx)} in ${columns[col].label}`];
    if (col > 0) {
      const by = reachedBy[col - 1][idx];
      parts.push(by.length === 0 ? 'nothing arrives' : `arrows arrive from ${by.map((i) => name(col - 1, i)).join(', ')}`);
    }
    if (col < maps.length) {
      const t = maps[col].value[idx];
      parts.push(t === null || t === undefined ? 'no arrow yet' : `arrow to ${name(col + 1, t)}`);
    }
    if (pending && pending.col === col && pending.idx === idx) parts.push('picked: choose a target, or press again to remove its arrow');
    else if (pending && col === pending.col + 1) parts.push(`press to draw ${name(pending.col, pending.idx)} to here`);
    return parts.join('; ');
  };

  const description = maps
    .map((map, k) => {
      const arrows = Array.from({ length: columns[k].size }, (_, i) => {
        const t = map.value[i];
        return t === null || t === undefined ? `${name(k, i)} has no arrow` : `${name(k, i)} ↦ ${name(k + 1, t)}`;
      });
      const head = `${map.label} from ${columns[k].label} (${columns[k].size} elements) to ${columns[k + 1].label} (${columns[k + 1].size} elements)`;
      return arrows.length ? `${head}: ${arrows.join(', ')}.` : `${head}: no inputs, so no arrows (the empty function).`;
    })
    .join(' ');

  const anyEditable = maps.some((mp) => mp.editable);

  return (
    <div className={className}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full select-none"
        style={{ maxHeight: 440 }}
        role="group"
        aria-label={ariaLabel ?? `Arrow diagram of ${maps.map((mp) => mp.label).join(' and ')}`}
        aria-describedby={`${uid}-desc`}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
      >
        <rect x={0} y={0} width={width} height={height} rx={12} fill={INK.background} />
        {/* Blobs and set names */}
        {columns.map((c, k) => {
          const y0 = c.size > 0 ? rowY(k, 0) - ROW / 2 + 4 : TOP + (maxSize * ROW) / 2 - 24;
          const y1 = c.size > 0 ? rowY(k, c.size - 1) + ROW / 2 - 4 : TOP + (maxSize * ROW) / 2 + 24;
          return (
            <g key={`blob${k}`}>
              <rect x={colX(k) - 34} y={y0} width={68} height={y1 - y0} rx={34} fill={c.soft} stroke={c.colour} strokeWidth={1.5} />
              <text x={colX(k)} y={Math.min(y0 - 10, TOP - 14)} textAnchor="middle" fill={c.colour} fontSize={17} fontWeight={700} fontStyle="italic">
                {c.label}
              </text>
              {c.size === 0 && (
                <text x={colX(k)} y={(y0 + y1) / 2 + 6} textAnchor="middle" fill={c.colour} fontSize={18}>
                  ∅
                </text>
              )}
            </g>
          );
        })}
        {/* Function names between columns */}
        {maps.map((mp, k) => (
          <text key={`fl${k}`} x={(colX(k) + colX(k + 1)) / 2} y={TOP - 24} textAnchor="middle" fill={INK.muted} fontSize={15} fontStyle="italic">
            {mp.label} →
          </text>
        ))}
        {/* Arrows */}
        {maps.map((mp, k) =>
          Array.from({ length: columns[k].size }, (_, i) => {
            const t = mp.value[i];
            if (t === null || t === undefined || t < 0 || t >= columns[k + 1].size) return null;
            const bad = !!mp.hl.collision && (mp.hl.collision[0] === i || mp.hl.collision[1] === i);
            const emph = mp.hl.emphasise?.includes(i);
            const colour = bad ? INK.bad : emph ? INK.result : (mp.arrowColours?.[i] ?? INK.arrow);
            const draggingThis = drag?.moved && drag.from.col === k && drag.from.idx === i;
            return (
              <Arrow
                key={`a${k}-${i}`}
                x1={colX(k) + R + 2}
                y1={rowY(k, i)}
                x2={colX(k + 1) - R - 3}
                y2={rowY(k + 1, t)}
                colour={colour}
                glow={bad}
                faded={!!draggingThis}
              />
            );
          }),
        )}
        {/* The arrow being dragged */}
        {drag?.moved && <Arrow x1={colX(drag.from.col) + R + 2} y1={rowY(drag.from.col, drag.from.idx)} x2={drag.x} y2={drag.y} colour={INK.handle} dashed />}
        {/* Discs */}
        {columns.map((c, k) =>
          Array.from({ length: c.size }, (_, i) => {
            const key = `${k}:${i}`;
            const inMap = k > 0 ? maps[k - 1] : null;
            const reached = k > 0 && reachedBy[k - 1][i].length > 0;
            const missed = !!inMap?.hl.missed?.includes(i);
            const collided =
              !!inMap?.hl.collision && inMap.value[inMap.hl.collision[0]] === i && inMap.value[inMap.hl.collision[1]] === i;
            const inImage = !!inMap?.hl.image && reached;
            const picked = pending?.col === k && pending.idx === i;
            const live = interactive(k);
            const x = colX(k);
            const y = rowY(k, i);
            return (
              <g
                key={key}
                ref={(el) => {
                  if (el) discRefs.current.set(key, el);
                  else discRefs.current.delete(key);
                }}
                role={live ? 'button' : undefined}
                tabIndex={live ? 0 : undefined}
                aria-label={live ? discLabel(k, i) : undefined}
                aria-pressed={live && isSource(k) ? picked : undefined}
                onPointerDown={live ? (e) => onPointerDown(e, k, i) : undefined}
                onKeyDown={live ? (e) => onKeyDown(e, k, i) : undefined}
                onFocus={() => setFocused(key)}
                onBlur={() => setFocused((f) => (f === key ? null : f))}
                style={{ cursor: live ? 'pointer' : 'default', outline: 'none' }}
              >
                {live && <circle cx={x} cy={y} r={23} fill="transparent" />}
                {missed && <circle cx={x} cy={y} r={R + 6} fill="none" stroke={INK.missed} strokeWidth={2.5} strokeDasharray="4 3" />}
                {collided && <circle cx={x} cy={y} r={R + 6} fill={INK.badSoft} stroke={INK.bad} strokeWidth={2.5} />}
                {picked && <circle cx={x} cy={y} r={R + 6} fill={INK.accentSoft} stroke={INK.handle} strokeWidth={3} />}
                <circle cx={x} cy={y} r={R} fill={inImage ? INK.resultSoft : '#0b1222'} stroke={inImage ? INK.result : c.colour} strokeWidth={2} />
                <text x={x} y={y + 4.5} textAnchor="middle" fill={inImage ? '#e0ecff' : c.colour} fontSize={13} fontWeight={600}>
                  {name(k, i)}
                </text>
                {focused === key && live && (
                  <circle cx={x} cy={y} r={R + 10} fill="none" stroke="#f8fafc" strokeWidth={1.5} strokeDasharray="3 3" />
                )}
              </g>
            );
          }),
        )}
      </svg>
      <p id={`${uid}-desc`} className="sr-only">
        {description}
        {anyEditable &&
          ' To draw an arrow, drag from a disc to a target, or press a disc and then its target; pressing a picked disc again removes its arrow.'}
      </p>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}

function Arrow({
  x1,
  y1,
  x2,
  y2,
  colour,
  glow = false,
  dashed = false,
  faded = false,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  colour: string;
  glow?: boolean;
  dashed?: boolean;
  faded?: boolean;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 4) return null;
  const ux = dx / len;
  const uy = dy / len;
  const head = 9;
  const bx = x2 - ux * head;
  const by = y2 - uy * head;
  const pts = `${x2},${y2} ${bx - uy * 4.5},${by + ux * 4.5} ${bx + uy * 4.5},${by - ux * 4.5}`;
  return (
    <g opacity={faded ? 0.25 : 1} pointerEvents="none">
      {glow && <line x1={x1} y1={y1} x2={bx} y2={by} stroke={colour} strokeOpacity={0.3} strokeWidth={8} strokeLinecap="round" />}
      <line
        x1={x1}
        y1={y1}
        x2={bx + ux * 1}
        y2={by + uy * 1}
        stroke={colour}
        strokeWidth={glow ? 2.6 : 1.8}
        strokeLinecap="round"
        strokeDasharray={dashed ? '5 4' : undefined}
      />
      <polygon points={pts} fill={colour} />
    </g>
  );
}
