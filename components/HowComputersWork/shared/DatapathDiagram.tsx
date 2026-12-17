'use client';

import React from 'react';
import { activeWires, type DatapathWire } from '@/lib/computers/datapath';
import type { StepRecord } from '@/lib/computers/cpu';
import { INK } from './palette';
import { num } from './format';

/**
 * The single-cycle RV32I datapath, drawn once in a fixed 560 × 340 frame with 17.5-unit labels, so
 * inside a phone-width card (about 330px) the labels still render at 10px or more; on wide screens it stops growing at
 * 680px. The wires the current instruction uses are lit; the rest are dim. Values travel in the
 * table beside it (see DatapathValues), not on the wires, so nothing has to be squeezed in.
 */

const W = 560;
const H = 340;
const FONT = 17.5;

type Block = { x: number; y: number; w: number; h: number; label: string[] };

const B: Record<string, Block> = {
  pcmux: { x: 6, y: 150, w: 14, h: 56, label: [] },
  pc: { x: 30, y: 158, w: 40, h: 40, label: ['PC'] },
  add4: { x: 92, y: 18, w: 44, h: 32, label: ['+4'] },
  tadd: { x: 300, y: 18, w: 56, h: 32, label: ['Add'] },
  ctrl: { x: 186, y: 66, w: 100, h: 32, label: ['Control'] },
  imem: { x: 90, y: 130, w: 80, h: 96, label: ['Instr', 'mem'] },
  regs: { x: 192, y: 130, w: 92, h: 110, label: ['Registers'] },
  imm: { x: 192, y: 266, w: 92, h: 32, label: ['Imm gen'] },
  amux: { x: 302, y: 138, w: 14, h: 44, label: [] },
  bmux: { x: 302, y: 200, w: 14, h: 44, label: [] },
  alu: { x: 330, y: 140, w: 50, h: 100, label: ['ALU'] },
  dmem: { x: 402, y: 168, w: 82, h: 84, label: ['Data', 'mem'] },
  wbmux: { x: 506, y: 160, w: 14, h: 92, label: [] },
};

const cy = (b: Block) => b.y + b.h / 2;
const right = (b: Block) => b.x + b.w;

/** Each wire as a polyline. */
const WIRES: Record<DatapathWire, string> = {
  'pc-imem': `M ${right(B.pc)} ${cy(B.pc)} H ${B.imem.x}`,
  'pc-add4': `M 78 ${cy(B.pc)} V ${cy(B.add4)} H ${B.add4.x}`,
  'pc-tadd': `M 78 ${cy(B.pc)} V 112 H 292 V ${B.tadd.y + 9} H ${B.tadd.x}`,
  'imm-tadd': `M ${right(B.imm)} ${cy(B.imm)} H 290 V ${B.tadd.y + 23} H ${B.tadd.x}`,
  'add4-pcmux': `M ${right(B.add4)} ${cy(B.add4)} H 150 V 8 H 2 V ${B.pcmux.y + 12} H ${B.pcmux.x}`,
  'tadd-pcmux': `M ${right(B.tadd)} ${cy(B.tadd)} H 392 V 4 H 0 V ${cy(B.pcmux)} H ${B.pcmux.x}`,
  'alu-pcmux': `M ${right(B.alu)} 170 H 392 V 4 H 0 V ${B.pcmux.y + 44} H ${B.pcmux.x}`,
  'alu-taken': `M ${B.alu.x + 25} ${B.alu.y} V 60 H 13 V ${B.pcmux.y}`,
  'pcmux-pc': `M ${right(B.pcmux)} ${cy(B.pcmux)} H ${B.pc.x}`,
  'imem-ctrl': `M ${right(B.imem)} 150 H 178 V ${cy(B.ctrl)} H ${B.ctrl.x}`,
  'imem-regs': `M ${right(B.imem)} 178 H ${B.regs.x}`,
  'imem-imm': `M ${right(B.imem)} 206 H 180 V ${cy(B.imm)} H ${B.imm.x}`,
  'rs1-amux': `M ${right(B.regs)} 152 H ${B.amux.x}`,
  'pc-amux': `M 78 ${cy(B.pc)} V 124 H 294 V 172 H ${B.amux.x}`,
  'rs2-bmux': `M ${right(B.regs)} 212 H ${B.bmux.x}`,
  'imm-bmux': `M ${right(B.imm)} ${cy(B.imm)} H 294 V 234 H ${B.bmux.x}`,
  'amux-alu': `M ${right(B.amux)} ${cy(B.amux)} H ${B.alu.x}`,
  'bmux-alu': `M ${right(B.bmux)} ${cy(B.bmux)} H ${B.alu.x}`,
  'alu-dmem': `M ${right(B.alu)} 190 H ${B.dmem.x}`,
  'rs2-dmem': `M 290 212 V 258 H 394 V 232 H ${B.dmem.x}`,
  'alu-wb': `M 390 190 V 160 H 496 V 180 H ${B.wbmux.x}`,
  'dmem-wb': `M ${right(B.dmem)} 210 H ${B.wbmux.x}`,
  'add4-wb': `M 150 ${cy(B.add4)} V 12 H 500 V 236 H ${B.wbmux.x}`,
  'wb-regs': `M ${right(B.wbmux)} ${cy(B.wbmux)} H 534 V 318 H 186 V 230 H ${B.regs.x}`,
};

function Box({ b, on, kind }: { b: Block; on: boolean; kind?: 'mux' | 'alu' }) {
  const stroke = on ? INK.machine : INK.machineDim;
  const fill = on ? 'rgba(192, 132, 252, 0.14)' : INK.panel;
  if (kind === 'mux') return <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={7} fill={fill} stroke={stroke} strokeWidth={1.6} />;
  if (kind === 'alu') {
    const { x, y, w, h } = b;
    return (
      <>
        <path d={`M ${x} ${y} L ${x + w} ${y + h * 0.28} V ${y + h * 0.72} L ${x} ${y + h} V ${y + h * 0.6} L ${x + 10} ${y + h / 2} L ${x} ${y + h * 0.4} Z`} fill={fill} stroke={stroke} strokeWidth={1.6} />
        <text x={x + w * 0.55} y={y + h / 2 + 5} textAnchor="middle" fontSize={FONT} fill={INK.text}>
          ALU
        </text>
      </>
    );
  }
  return (
    <>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={4} fill={fill} stroke={stroke} strokeWidth={1.6} />
      {b.label.map((line, i) => (
        <text key={i} x={b.x + b.w / 2} y={b.y + b.h / 2 + 5 + (i - (b.label.length - 1) / 2) * (FONT + 2)} textAnchor="middle" fontSize={FONT} fill={on ? INK.text : INK.dim}>
          {line}
        </text>
      ))}
    </>
  );
}

export function DatapathDiagram({
  record,
  label = 'Single-cycle RISC-V datapath',
  wires,
}: {
  record: StepRecord | null;
  label?: string;
  /** Light only these wires (for example one phase of the instruction) instead of all it uses. */
  wires?: ReadonlySet<DatapathWire>;
}) {
  const on = wires ?? activeWires(record);
  const blockOn = (k: string) => {
    if (!record?.decoded) return false;
    const touching = (Object.keys(WIRES) as DatapathWire[]).filter((w) => on.has(w));
    const names: Record<string, string[]> = {
      pcmux: ['pcmux'],
      pc: ['pc-'],
      add4: ['add4'],
      tadd: ['tadd'],
      ctrl: ['ctrl'],
      imem: ['imem'],
      regs: ['regs', 'rs1', 'rs2'],
      imm: ['imm'],
      amux: ['amux'],
      bmux: ['bmux'],
      alu: ['alu'],
      dmem: ['dmem'],
      wbmux: ['wb'],
    };
    return touching.some((w) => names[k].some((n) => w.includes(n)));
  };
  // Dim wires first, lit wires on top.
  const order = [...(Object.keys(WIRES) as DatapathWire[])].sort((a, b) => Number(on.has(a)) - Number(on.has(b)));
  return (
    <div style={{ maxWidth: 680 }} className="mx-auto w-full">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={label} style={{ display: 'block', background: INK.background }}>
        <defs>
          <marker id="hcw-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 8 4 L 0 8 Z" fill={INK.one} />
          </marker>
          <marker id="hcw-arrow-dim" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 8 4 L 0 8 Z" fill="rgba(148, 163, 184, 0.4)" />
          </marker>
        </defs>
        {order.map((w) => {
          const lit = on.has(w);
          const control = w === 'alu-taken';
          return (
            <path
              key={w}
              d={WIRES[w]}
              fill="none"
              stroke={lit ? (control ? INK.selected : INK.one) : 'rgba(148, 163, 184, 0.28)'}
              strokeWidth={lit ? 2.6 : 1.4}
              strokeDasharray={control ? '5 4' : undefined}
              markerEnd={lit ? 'url(#hcw-arrow)' : 'url(#hcw-arrow-dim)'}
              strokeLinejoin="round"
            />
          );
        })}
        {Object.entries(B).map(([k, b]) => (
          <Box key={k} b={b} on={blockOn(k)} kind={k.endsWith('mux') ? 'mux' : k === 'alu' ? 'alu' : undefined} />
        ))}
      </svg>
    </div>
  );
}

/** The values on the datapath's main wires for one step, as a compact table. */
export function DatapathValues({ record }: { record: StepRecord | null }) {
  if (!record || !record.decoded) return <p className="text-xs text-muted-foreground">Step to fetch the first instruction.</p>;
  const r = record;
  const decoded = record.decoded;
  const c = r.control!;
  const hx = (v: number) => `0x${(v >>> 0).toString(16)}`;
  const rows: [string, string][] = [
    ['PC', hx(r.pc)],
    ['instruction', `0x${(r.word >>> 0).toString(16).padStart(8, '0')}`],
  ];
  if (c.ImmSel !== '-') rows.push([`immediate (${c.ImmSel}-type)`, String(r.imm)]);
  if (decoded.def.cls !== 'system') {
    rows.push(['ALU A', `${r.aluA} (${c.ASel === 'rs1' ? 'rs1' : c.ASel === 'pc' ? 'PC' : 'zero'})`]);
    rows.push(['ALU B', `${r.aluB} (${c.BSel === 'rs2' ? 'rs2' : 'immediate'})`]);
    rows.push([`ALU ${r.aluOp}`, String(r.aluResult)]);
  }
  if (r.taken !== null) rows.push(['branch', r.taken ? 'taken' : 'not taken']);
  if (r.memAddress !== null) rows.push([r.store ? 'store to' : 'load from', hx(r.memAddress)]);
  if (r.memValue !== null) rows.push(['loaded', String(r.memValue)]);
  if (r.store) rows.push(['stored', String(r.store.value)]);
  if (r.writeback) rows.push([`write x${r.writeback.rd}`, num(r.writeback.value)]);
  rows.push(['next PC', hx(r.nextPc)]);
  return (
    <table className="font-mono text-xs" aria-label="Values on the datapath">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <td className="pr-3 text-muted-foreground">{k}</td>
            <td style={{ color: INK.text }}>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
