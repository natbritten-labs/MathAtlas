'use client';

import React, { useRef } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import type { Circuit, Gate, Logic } from '@/lib/computers/logic';
import type { CircuitLayout } from '@/lib/computers/layout';
import { INK, wireColour } from './palette';
import { useHoldTouch } from '@/hooks/useTouchDrag';

/**
 * A circuit diagram drawn in real pixels at its container's width, so labels stay at 11–12px on
 * a phone. Gates sit at grid positions (columns and rows, see lib/computers/layout.ts) and use the
 * standard distinctive shapes; inputs are switches and outputs are lamps. Every wire is coloured
 * by the value its source drives: yellow for 1, slate for 0, orange for unknown (X).
 *
 * Tapping a switch calls onToggleInput. For editing, pass onTapGate / onTapEmpty / onMoveGate:
 * a tap (press and release without moving) calls one of the first two, and dragging a gate moves
 * it. On a touch screen a swipe that starts off the gates still scrolls the page. Every editor
 * using this must also offer a keyboard route (see CircuitEditor's netlist table).
 */

const FONT = { label: 12, small: 11 } as const;

export interface CircuitViewProps {
  circuit: Circuit;
  layout: CircuitLayout;
  /** The value on each gate's output wire. */
  value: (id: string) => Logic;
  label: string;
  onToggleInput?: (id: string) => void;
  onTapGate?: (id: string) => void;
  onTapEmpty?: (x: number, y: number) => void;
  onMoveGate?: (id: string, x: number, y: number) => void;
  /** A gate drawn with a dashed ring (e.g. the source of a wire being added). */
  selected?: string | null;
  /** Gates drawn with a rose ring (e.g. an oscillating loop). */
  alarm?: ReadonlySet<string>;
  /** Row height in pixels. */
  rowHeight?: number;
  /** Show 0/1 beside each gate output. */
  showValues?: boolean;
  /** Extra columns of empty space on the right, for editors. */
  extraColumns?: number;
  extraRows?: number;
  /**
   * Route every feedback wire (one running right to left) along its own lane below the whole
   * diagram, the longest lowest, instead of just under the two gates it joins. For fixed circuits
   * with several feedback loops, where the default routes would overlap.
   */
  feedbackLanes?: boolean;
  className?: string;
}

interface Box {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

function gateSize(g: Gate, colW: number): { w: number; h: number } {
  if (g.kind === 'INPUT') return { w: 40, h: 22 };
  if (g.kind === 'OUTPUT') return { w: 22, h: 22 };
  if (g.kind === 'CONST0' || g.kind === 'CONST1') return { w: 20, h: 20 };
  if (g.kind === 'DFF') return { w: 38, h: 40 };
  const n = Math.max(2, g.inputs.length);
  const w = Math.max(28, Math.min(44, colW * 0.42));
  return { w, h: Math.max(28, 12 * n + 4) };
}

/** The pin positions of a gate. */
function pins(g: Gate, b: Box) {
  const left = b.cx - b.w / 2;
  const n = g.kind === 'DFF' ? 2 : Math.max(1, g.inputs.length);
  const ins = Array.from({ length: n }, (_, k) => ({ x: left, y: g.kind === 'DFF' ? b.cy + (k === 0 ? -b.h / 4 : b.h / 4) : b.cy + (n === 1 ? 0 : ((k / (n - 1)) - 0.5) * (b.h - 10)) }));
  const bubble = ['NOT', 'NAND', 'NOR', 'XNOR'].includes(g.kind);
  const out = { x: b.cx + b.w / 2 + (bubble ? 8 : 0), y: b.cy };
  return { ins, out };
}

function GateShape({ g, b, stroke, fill }: { g: Gate; b: Box; stroke: string; fill: string }) {
  const l = b.cx - b.w / 2;
  const r = b.cx + b.w / 2;
  const t = b.cy - b.h / 2;
  const bot = b.cy + b.h / 2;
  const sw = 1.8;
  const bubble = <circle cx={r + 4} cy={b.cy} r={3.6} fill={fill} stroke={stroke} strokeWidth={sw} />;
  switch (g.kind) {
    case 'AND':
    case 'NAND': {
      const mid = l + b.w * 0.45;
      return (
        <>
          <path d={`M ${l} ${t} H ${mid} A ${r - mid} ${b.h / 2} 0 0 1 ${mid} ${bot} H ${l} Z`} fill={fill} stroke={stroke} strokeWidth={sw} />
          {g.kind === 'NAND' && bubble}
        </>
      );
    }
    case 'OR':
    case 'NOR':
    case 'XOR':
    case 'XNOR': {
      const back = b.w * 0.18;
      return (
        <>
          <path
            d={`M ${l} ${t} Q ${l + b.w * 0.55} ${t}, ${r} ${b.cy} Q ${l + b.w * 0.55} ${bot}, ${l} ${bot} Q ${l + back} ${b.cy}, ${l} ${t} Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
          />
          {(g.kind === 'XOR' || g.kind === 'XNOR') && <path d={`M ${l - 6} ${t} Q ${l - 6 + back} ${b.cy}, ${l - 6} ${bot}`} fill="none" stroke={stroke} strokeWidth={sw} />}
          {(g.kind === 'NOR' || g.kind === 'XNOR') && bubble}
        </>
      );
    }
    case 'NOT':
    case 'BUF':
      return (
        <>
          <path d={`M ${l} ${t + 2} L ${r} ${b.cy} L ${l} ${bot - 2} Z`} fill={fill} stroke={stroke} strokeWidth={sw} />
          {g.kind === 'NOT' && bubble}
        </>
      );
    case 'DFF':
      return (
        <>
          <rect x={l} y={t} width={b.w} height={b.h} rx={3} fill={fill} stroke={stroke} strokeWidth={sw} />
          <text x={l + 4} y={b.cy - b.h / 4 + 4} fontSize={FONT.small} fill={INK.text} fontFamily="ui-monospace, monospace">
            D
          </text>
          <path d={`M ${l} ${b.cy + b.h / 4 - 5} L ${l + 7} ${b.cy + b.h / 4} L ${l} ${b.cy + b.h / 4 + 5}`} fill="none" stroke={stroke} strokeWidth={1.4} />
          <text x={r - 4} y={b.cy + 4} textAnchor="end" fontSize={FONT.small} fill={INK.text} fontFamily="ui-monospace, monospace">
            Q
          </text>
        </>
      );
    case 'CONST0':
    case 'CONST1':
      return (
        <>
          <rect x={l} y={t} width={b.w} height={b.h} rx={3} fill={fill} stroke={stroke} strokeWidth={sw} />
          <text x={b.cx} y={b.cy + 4} textAnchor="middle" fontSize={FONT.small} fill={INK.text} fontFamily="ui-monospace, monospace">
            {g.kind === 'CONST1' ? '1' : '0'}
          </text>
        </>
      );
    default:
      return null;
  }
}

interface DragState {
  gate: string | null;
  x0: number;
  y0: number;
  moved: boolean;
}

export function CircuitView({
  circuit,
  layout,
  value,
  label,
  onToggleInput,
  onTapGate,
  onTapEmpty,
  onMoveGate,
  selected = null,
  alarm,
  rowHeight = 52,
  showValues = false,
  extraColumns = 0,
  extraRows = 0,
  feedbackLanes = false,
  className,
}: CircuitViewProps) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const w = Math.max(280, measured);
  const gates = circuit.gates;
  const pos = (id: string) => layout[id] ?? { x: 0, y: 0 };
  const maxX = Math.max(1, ...gates.map((g) => pos(g.id).x)) + extraColumns;
  const maxY = Math.max(0, ...gates.map((g) => pos(g.id).y)) + extraRows;
  // Room for input labels on the left and output labels on the right.
  const longestIn = Math.max(1, ...gates.filter((g) => g.kind === 'INPUT').map((g) => (g.label ?? g.id).length));
  const longestOut = Math.max(1, ...gates.filter((g) => g.kind === 'OUTPUT').map((g) => (g.label ?? g.id).length));
  const padL = 26 + Math.min(60, longestIn * 7.4);
  const padR = 22 + Math.min(70, longestOut * 7.4);
  const colW = (w - padL - padR) / maxX;
  const px = (x: number) => padL + x * colW;
  const py = (y: number) => 12 + rowHeight / 2 + y * rowHeight;
  const toGrid = (X: number, Y: number) => ({
    x: Math.max(0, Math.min(maxX, Math.round(((X - padL) / colW) * 2) / 2)),
    y: Math.max(0, Math.round(((Y - 12 - rowHeight / 2) / rowHeight) * 2) / 2),
  });
  const boxes = new Map<string, Box>();
  for (const g of gates) {
    const s = gateSize(g, colW);
    boxes.set(g.id, { cx: px(pos(g.id).x), cy: py(pos(g.id).y), ...s });
  }
  const pinMap = new Map(gates.map((g) => [g.id, pins(g, boxes.get(g.id)!)]));
  const svgRef = useRef<SVGSVGElement>(null);
  const editable = Boolean(onTapGate || onTapEmpty || onMoveGate);
  const interactive = editable || Boolean(onToggleInput);

  const local = (e: { clientX: number; clientY: number }) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return { X: 0, Y: 0 };
    return { X: ((e.clientX - box.left) / box.width) * w, Y: ((e.clientY - box.top) / box.height) * h };
  };
  const hit = (X: number, Y: number): string | null => {
    let best: string | null = null;
    let bestD = Infinity;
    for (const g of gates) {
      const b = boxes.get(g.id)!;
      const dx = Math.max(0, Math.abs(X - b.cx) - b.w / 2 - 6);
      const dy = Math.max(0, Math.abs(Y - b.cy) - b.h / 2 - 6);
      const d = dx * dx + dy * dy;
      if (d === 0 && Math.hypot(X - b.cx, Y - b.cy) < bestD) {
        best = g.id;
        bestD = Math.hypot(X - b.cx, Y - b.cy);
      }
    }
    return best;
  };

  // Whether the last press landed on a gate that moves, so dragging it up or down does not scroll.
  const holding = useRef(false);
  useHoldTouch(svgRef, () => holding.current);
  const drag = useSinglePointerDrag<DragState, SVGSVGElement>({
    onStart: (e) => {
      if (!interactive) return null;
      const { X, Y } = local(e);
      const gate = hit(X, Y);
      holding.current = gate !== null && !!onMoveGate;
      return { gate, x0: X, y0: Y, moved: false };
    },
    onMove: (e, d) => {
      const { X, Y } = local(e);
      if (!d.moved && (X - d.x0) ** 2 + (Y - d.y0) ** 2 < 36) return;
      d.moved = true;
      if (d.gate !== null && onMoveGate) {
        const g = toGrid(X, Y);
        onMoveGate(d.gate, g.x, g.y);
      }
    },
    onEnd: (d) => {
      if (d.moved) return;
      if (d.gate !== null) {
        const g = gates.find((x) => x.id === d.gate)!;
        if (onTapGate) onTapGate(d.gate);
        else if (g.kind === 'INPUT') onToggleInput?.(d.gate);
      } else if (onTapEmpty) {
        const g = toGrid(d.x0, d.y0);
        onTapEmpty(g.x, g.y);
      }
    },
  });

  // Each source gets its own vertical channel between its column and the gates it feeds, so
  // wires from different sources never share a vertical run; a source's branches share its
  // channel and are joined with dots.
  const fanout = new Map<string, { to: { x: number; y: number }; gate: string; pin: number }[]>();
  gates.forEach((g) => {
    const target = pinMap.get(g.id)!;
    g.inputs.forEach((src, k) => {
      const to = target.ins[Math.min(k, target.ins.length - 1)];
      if (!to || !pinMap.has(src)) return;
      (fanout.get(src) ?? fanout.set(src, []).get(src)!).push({ to, gate: g.id, pin: k });
    });
  });
  const channelOf = new Map<string, number>();
  const bySourceColumn = new Map<number, string[]>();
  for (const src of fanout.keys()) {
    const key = Math.round(pos(src).x * 2);
    (bySourceColumn.get(key) ?? bySourceColumn.set(key, []).get(key)!).push(src);
  }
  for (const list of bySourceColumn.values()) {
    list.sort((a, b) => pos(a).y - pos(b).y);
    list.forEach((src, i) => {
      const from = pinMap.get(src)!.out;
      const forward = fanout.get(src)!.filter((t) => t.to.x > from.x + 8);
      const limit = forward.length ? Math.min(...forward.map((t) => t.to.x)) - 8 : from.x + colW / 2;
      const left = from.x + 6;
      channelOf.set(src, left + Math.max(4, limit - left) * ((i + 1) / (list.length + 1)));
    });
  }
  const wires: React.ReactNode[] = [];
  const dots: React.ReactNode[] = [];
  // Feedback lanes: below every gate, one per wire, the widest span lowest so loops nest.
  const laneOf = new Map<string, number>();
  const stubOf = new Map<string, number>();
  const riserOf = new Map<string, number>();
  if (feedbackLanes) {
    const back: { key: string; span: number }[] = [];
    const perColumn = new Map<number, number>();
    for (const [src, list] of fanout) {
      const from = pinMap.get(src)!.out;
      for (const t of list)
        if (t.to.x <= from.x + 8) {
          back.push({ key: `${t.gate}.${t.pin}`, span: from.x - t.to.x });
          const col = Math.round(t.to.x);
          const k = perColumn.get(col) ?? 0;
          perColumn.set(col, k + 1);
          riserOf.set(`${t.gate}.${t.pin}`, 10 + 6 * k);
        }
      if (list.some((t) => t.to.x <= from.x + 8)) stubOf.set(src, 10 + 5 * stubOf.size);
    }
    back.sort((a, b) => a.span - b.span).forEach((b, i) => laneOf.set(b.key, i));
  }
  const bottom = Math.max(0, ...[...boxes.values()].map((b) => b.cy + b.h / 2));
  const h = Math.round(Math.max(24 + (maxY + 1) * rowHeight, laneOf.size ? bottom + 14 + 7 * laneOf.size : 0));
  for (const [src, list] of fanout) {
    const from = pinMap.get(src)!.out;
    const sb = boxes.get(src)!;
    const v = value(src);
    const colour = wireColour(v);
    const width = v === 1 ? 2.6 : 1.8;
    const xm = channelOf.get(src)!;
    const forward = list.filter((t) => t.to.x > from.x + 8);
    list.forEach(({ to, gate, pin }) => {
      let d: string;
      if (to.x > from.x + 8) d = `M ${from.x} ${from.y} H ${xm} V ${to.y} H ${to.x}`;
      else {
        // Feedback: out to the right, round below, and back in from the left.
        const tb = boxes.get(gate)!;
        const lane = laneOf.get(`${gate}.${pin}`);
        const below = lane !== undefined ? bottom + 10 + 7 * lane : Math.max(sb.cy + sb.h / 2, tb.cy + tb.h / 2) + 10 + 6 * pin;
        const stub = stubOf.get(src) ?? 10;
        d = `M ${from.x} ${from.y} H ${from.x + stub} V ${below} H ${to.x - (riserOf.get(`${gate}.${pin}`) ?? 10 + 4 * pin)} V ${to.y} H ${to.x}`;
      }
      wires.push(<path key={`${gate}.${pin}`} d={d} fill="none" stroke={colour} strokeWidth={width} strokeLinejoin="round" />);
    });
    if (forward.length > 1) {
      const ys = forward.map((t) => t.to.y);
      const lo = Math.min(from.y, ...ys);
      const hi = Math.max(from.y, ...ys);
      for (const y of new Set(ys)) if (y > lo + 0.5 && y < hi - 0.5) dots.push(<circle key={`${src}.${y}`} cx={xm} cy={y} r={2.6} fill={colour} />);
      if (from.y > lo + 0.5 && from.y < hi - 0.5) dots.push(<circle key={`${src}.o`} cx={xm} cy={from.y} r={2.6} fill={colour} />);
    }
  }

  return (
    <div ref={ref} className={className} style={{ width: '100%' }} data-keyboard-scope={editable ? '' : undefined}>
      <svg
        ref={svgRef}
        width="100%"
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={label}
        style={{ display: 'block', touchAction: interactive ? 'pan-y pinch-zoom' : undefined, cursor: interactive ? 'pointer' : undefined, userSelect: 'none' }}
        {...(interactive ? drag : {})}
      >
        <rect x={0} y={0} width={w} height={h} fill={INK.background} />
        {editable &&
          Array.from({ length: Math.floor(maxX) + 1 }, (_, i) => <line key={`gx${i}`} x1={px(i)} x2={px(i)} y1={4} y2={h - 4} stroke={INK.grid} strokeDasharray="2 6" />)}
        {wires}
        {dots}
        {gates.map((g) => {
          const b = boxes.get(g.id)!;
          const out = value(g.id);
          const name = g.label ?? g.id;
          const ring = alarm?.has(g.id) ? INK.fault : selected === g.id ? INK.selected : null;
          if (g.kind === 'INPUT') {
            const on = out === 1;
            return (
              <g key={g.id} aria-label={`input ${name} is ${out === 2 ? 'unknown' : out}`}>
                <text x={b.cx - b.w / 2 - 6} y={b.cy + 4} textAnchor="end" fontSize={FONT.label} fill={INK.text} fontFamily="ui-monospace, monospace">
                  {name}
                </text>
                <rect x={b.cx - b.w / 2} y={b.cy - b.h / 2} width={b.w} height={b.h} rx={b.h / 2} fill={on ? 'rgba(250, 204, 21, 0.25)' : INK.panel} stroke={wireColour(out)} strokeWidth={1.8} />
                <circle cx={on ? b.cx + b.w / 2 - b.h / 2 : b.cx - b.w / 2 + b.h / 2} cy={b.cy} r={b.h / 2 - 4} fill={wireColour(out)} />
                <text x={on ? b.cx - 7 : b.cx + 7} y={b.cy + 4} textAnchor="middle" fontSize={FONT.small} fill={INK.text} fontFamily="ui-monospace, monospace">
                  {out === 2 ? 'X' : out}
                </text>
                {ring && <rect x={b.cx - b.w / 2 - 4} y={b.cy - b.h / 2 - 4} width={b.w + 8} height={b.h + 8} rx={b.h / 2 + 4} fill="none" stroke={ring} strokeDasharray="4 3" strokeWidth={1.5} />}
              </g>
            );
          }
          if (g.kind === 'OUTPUT') {
            return (
              <g key={g.id} aria-label={`output ${name} is ${out === 2 ? 'unknown' : out}`}>
                <circle cx={b.cx} cy={b.cy} r={b.w / 2} fill={out === 1 ? INK.one : out === 2 ? 'rgba(251, 146, 60, 0.3)' : INK.panel} stroke={wireColour(out)} strokeWidth={2} />
                {out === 1 && <circle cx={b.cx} cy={b.cy} r={b.w / 2 + 5} fill="none" stroke="rgba(250, 204, 21, 0.35)" strokeWidth={3} />}
                <text x={b.cx + b.w / 2 + 6} y={b.cy + 4} fontSize={FONT.label} fill={INK.text} fontFamily="ui-monospace, monospace">
                  {name}
                </text>
                {ring && <circle cx={b.cx} cy={b.cy} r={b.w / 2 + 6} fill="none" stroke={ring} strokeDasharray="4 3" strokeWidth={1.5} />}
              </g>
            );
          }
          const pm = pinMap.get(g.id)!;
          return (
            <g key={g.id}>
              <GateShape g={g} b={b} stroke={g.kind === 'BUF' && g.inputs.length === 0 ? INK.unknown : INK.machine} fill={INK.panelLight} />
              {g.kind !== 'DFF' && g.kind !== 'CONST0' && g.kind !== 'CONST1' && (
                <text x={b.cx - (g.kind === 'NOT' || g.kind === 'BUF' ? b.w * 0.18 : 0)} y={b.cy + 4} textAnchor="middle" fontSize={FONT.small - 1} fill={INK.dim} fontFamily="ui-monospace, monospace">
                  {g.label && g.label.length <= 4 ? g.label : ''}
                </text>
              )}
              {showValues && (
                <text x={pm.out.x + 3} y={b.cy - 5} fontSize={FONT.small} fill={wireColour(out)} fontFamily="ui-monospace, monospace">
                  {out === 2 ? 'X' : out}
                </text>
              )}
              {ring && <rect x={b.cx - b.w / 2 - 6} y={b.cy - b.h / 2 - 6} width={b.w + 20} height={b.h + 12} rx={6} fill="none" stroke={ring} strokeDasharray="4 3" strokeWidth={1.5} />}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
