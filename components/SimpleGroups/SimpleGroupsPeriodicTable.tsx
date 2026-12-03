'use client';

import React, { useMemo, useState } from 'react';
import { FAMILIES, type Family, type FamilyKind } from '@/lib/simple-groups/periodic-table';
import { dynkinDiagram, twistSymmetry } from '@/lib/simple-groups/dynkin';
import {
  GENERATION_COLORS,
  GENERATION_LABELS,
  SPORADIC_GROUPS,
  formatBigInt,
  formatFactorization,
  groupOrder,
  type Generation,
  type SporadicGroup,
} from '@/lib/simple-groups/sporadic';
import { CLASSIFICATION_TIMELINE } from '@/lib/simple-groups/timeline';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const KIND_COLORS: Record<FamilyKind, string> = {
  cyclic: '#94a3b8',
  alternating: '#f59e0b',
  classical: '#38bdf8',
  'twisted-classical': '#2dd4bf',
  exceptional: '#f43f5e',
  'twisted-exceptional': '#c084fc',
};
const KIND_LABELS: Record<FamilyKind, string> = {
  cyclic: 'Cyclic',
  alternating: 'Alternating',
  classical: 'Classical',
  'twisted-classical': 'Twisted classical',
  exceptional: 'Exceptional',
  'twisted-exceptional': 'Twisted exceptional',
};

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) => String(k).split('').map((c) => SUP[Number(c)]).join('');

/** Short order for a cell: exact below a million, else like 1.7·10⁷. */
function shortOrder(n: bigint): string {
  if (n < BigInt(1000000)) return formatBigInt(n);
  const s = n.toString();
  return `${s[0]}.${s[1]}·10${sup(s.length - 1)}`;
}

type Selection = { type: 'family'; id: string } | { type: 'sporadic'; id: string };

const GEN_ORDER: Generation[] = ['first', 'second', 'third', 'pariah'];
const YEAR_MIN = 1825;
const YEAR_MAX = 2010;

/** A small Dynkin diagram, with the twisting symmetry drawn as curved arrows. */
function DynkinGlyph({ family }: { family: Family }) {
  if (!family.dynkin) return null;
  const { type, n, twist } = family.dynkin;
  const d = dynkinDiagram(type, n);
  const sym = twistSymmetry(type, n, twist);
  const U = 34;
  const xs = d.nodes.map((p) => p.x);
  const ys = d.nodes.map((p) => p.y);
  const minX = Math.min(...xs) - 0.5;
  const maxX = Math.max(...xs) + 0.5;
  const minY = Math.min(...ys) - (sym ? 1 : 0.5);
  const maxY = Math.max(...ys) + 0.5;
  const color = KIND_COLORS[family.kind];
  const swaps = sym ? sym.permutation.flatMap((to, from) => (to !== from && (twist === 'triality' || from < to) ? [[from, to]] : [])) : [];
  return (
    <svg
      viewBox={`${minX * U} ${minY * U} ${(maxX - minX) * U} ${(maxY - minY) * U}`}
      className="h-auto max-h-28 w-full max-w-[240px]"
      role="img"
      aria-label={`Dynkin diagram ${d.name}${sym ? ' with its twisting symmetry' : ''}`}
    >
      <defs>
        <marker id={`dk-${family.id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#fde68a" />
        </marker>
      </defs>
      {swaps.map(([a, b]) => {
        const p = d.nodes[a];
        const q = d.nodes[b];
        const mx = (p.x + q.x) / 2;
        const my = Math.min(p.y, q.y) - 0.75 - 0.08 * Math.abs(p.x - q.x);
        return (
          <path
            key={`${a}-${b}`}
            d={`M${p.x * U},${(p.y - 0.25) * U} Q${mx * U},${my * U} ${q.x * U},${(q.y - 0.25) * U}`}
            fill="none"
            stroke="#fde68a"
            strokeWidth={1.4}
            strokeDasharray="3 2"
            markerEnd={`url(#dk-${family.id})`}
            markerStart={twist === 'triality' ? undefined : `url(#dk-${family.id})`}
          />
        );
      })}
      {d.bonds.map((b, i) => {
        const p = d.nodes[b.a];
        const q = d.nodes[b.b];
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const len = Math.hypot(dx, dy);
        const nx = -dy / len;
        const ny = dx / len;
        const offs = b.multiplicity === 1 ? [0] : b.multiplicity === 2 ? [-0.07, 0.07] : [-0.1, 0, 0.1];
        const arrow =
          b.shortEnd !== undefined
            ? (() => {
                const toward = b.shortEnd === b.b ? 1 : -1;
                const cx = (p.x + q.x) / 2;
                const cy = (p.y + q.y) / 2;
                const ux = (dx / len) * toward;
                const uy = (dy / len) * toward;
                const tip = [cx + ux * 0.12, cy + uy * 0.12];
                const back = [cx - ux * 0.08, cy - uy * 0.08];
                return `M${(back[0] + nx * 0.16) * U},${(back[1] + ny * 0.16) * U} L${tip[0] * U},${tip[1] * U} L${(back[0] - nx * 0.16) * U},${(back[1] - ny * 0.16) * U}`;
              })()
            : null;
        return (
          <g key={i}>
            {offs.map((o) => (
              <line key={o} x1={(p.x + nx * o) * U} y1={(p.y + ny * o) * U} x2={(q.x + nx * o) * U} y2={(q.y + ny * o) * U} stroke="currentColor" strokeOpacity={0.7} strokeWidth={1.4} />
            ))}
            {arrow && <path d={arrow} fill="none" stroke="currentColor" strokeWidth={1.6} />}
          </g>
        );
      })}
      {d.nodes.map((p, i) => (
        <circle key={i} cx={p.x * U} cy={p.y * U} r={0.17 * U} fill={color} stroke="var(--background, #0a0a1a)" strokeWidth={1.5} />
      ))}
    </svg>
  );
}

export function SimpleGroupsPeriodicTable() {
  const [sel, setSel] = useState<Selection>({ type: 'family', id: 'Alt' });
  const [year, setYear] = useState(YEAR_MAX);

  const family = sel.type === 'family' ? FAMILIES.find((f) => f.id === sel.id)! : null;
  const sporadic = sel.type === 'sporadic' ? SPORADIC_GROUPS.find((g) => g.id === sel.id)! : null;
  const selYear = family?.year ?? sporadic?.year ?? null;

  const knownFamilies = FAMILIES.filter((f) => f.year <= year).length;
  const knownSporadics = SPORADIC_GROUPS.filter((g) => g.year <= year).length;

  // Stack timeline dots that share a year.
  const dots = useMemo(() => {
    const items: { key: string; year: number; color: string; label: string; sel: Selection }[] = [
      ...FAMILIES.map((f) => ({ key: `f-${f.id}`, year: f.year, color: KIND_COLORS[f.kind], label: f.symbol, sel: { type: 'family', id: f.id } as Selection })),
      ...SPORADIC_GROUPS.map((g) => ({ key: `s-${g.id}`, year: g.year, color: GENERATION_COLORS[g.generation], label: g.symbol, sel: { type: 'sporadic', id: g.id } as Selection })),
    ];
    const seen = new Map<number, number>();
    return items
      .sort((a, b) => a.year - b.year)
      .map((it) => {
        const k = seen.get(it.year) ?? 0;
        seen.set(it.year, k + 1);
        return { ...it, stack: k };
      });
  }, []);

  const isSel = (s: Selection) => s.type === sel.type && s.id === sel.id;
  const W = 1000;
  const xOf = (y: number) => ((y - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * W;

  const cell = (opts: {
    key: string;
    label: React.ReactNode;
    sub?: React.ReactNode;
    color: string;
    selected: boolean;
    known: boolean;
    onClick: () => void;
    header?: boolean;
    title?: string;
  }) => (
    <button
      key={opts.key}
      type="button"
      onClick={opts.onClick}
      title={opts.title}
      className={`flex h-14 w-full min-w-0 flex-col items-center justify-center rounded-md border px-0.5 text-center transition ${
        opts.selected ? 'ring-2 ring-white' : 'hover:brightness-125'
      } ${opts.known ? '' : 'opacity-20 grayscale'}`}
      style={{
        borderColor: opts.color,
        background: opts.header ? `${opts.color}40` : `${opts.color}14`,
      }}
    >
      <span className={`font-mono leading-tight text-white ${opts.header ? 'text-sm font-bold' : 'text-[11px]'}`}>{opts.label}</span>
      {opts.sub && <span className="font-mono text-[9px] leading-tight text-white/60">{opts.sub}</span>}
    </button>
  );

  return (
    <DemoFrame>
      <div className="bg-[#0a0a1a] p-3">
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[1120px] space-y-3">
            {/* Families: header row, then the smallest members underneath */}
            <div className="grid grid-cols-[repeat(18,minmax(0,1fr))] gap-1">
              {FAMILIES.map((f) =>
                cell({
                  key: f.id,
                  label: f.cell,
                  color: KIND_COLORS[f.kind],
                  selected: isSel({ type: 'family', id: f.id }),
                  known: f.year <= year,
                  header: true,
                  title: f.name,
                  onClick: () => setSel({ type: 'family', id: f.id }),
                }),
              )}
              {[0, 1, 2, 3].map((row) =>
                FAMILIES.map((f) => {
                  const m = f.members[row];
                  if (!m) return <div key={`${f.id}-${row}`} />;
                  return cell({
                    key: `${f.id}-${row}`,
                    label: m.symbol,
                    sub: shortOrder(m.order),
                    color: KIND_COLORS[f.kind],
                    selected: false,
                    known: f.year <= year,
                    title: `${m.symbol}${m.alias ? ` = ${m.alias}` : ''}: order ${formatBigInt(m.order)}`,
                    onClick: () => setSel({ type: 'family', id: f.id }),
                  });
                }),
              )}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-white/60">
              {(Object.keys(KIND_LABELS) as FamilyKind[]).map((k) => (
                <span key={k} className="inline-flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-sm" style={{ background: KIND_COLORS[k] }} />
                  {KIND_LABELS[k]}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-[repeat(18,minmax(0,1fr))] gap-1 text-center text-[10px] text-white/40">
              <div className="col-span-2">abelian and Aₙ</div>
              <div className="col-span-16">… the 16 families of Lie type go on forever down each column …</div>
            </div>

            {/* Sporadics */}
            <div className="space-y-1 border-t border-white/10 pt-3">
              {GEN_ORDER.map((gen) => (
                <div key={gen} className="grid grid-cols-[7rem_repeat(8,minmax(0,1fr))] items-center gap-1">
                  <div className="pr-1 text-right text-[10px] leading-tight" style={{ color: GENERATION_COLORS[gen] }}>
                    {GENERATION_LABELS[gen]}
                  </div>
                  {SPORADIC_GROUPS.filter((g) => g.generation === gen).map((g) =>
                    cell({
                      key: g.id,
                      label: g.symbol,
                      sub: shortOrder(groupOrder(g)),
                      color: GENERATION_COLORS[gen],
                      selected: isSel({ type: 'sporadic', id: g.id }),
                      known: g.year <= year,
                      title: g.fullName,
                      onClick: () => setSel({ type: 'sporadic', id: g.id }),
                    }),
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Timeline strip */}
        <div className="overflow-x-auto">
        <svg viewBox={`-20 -78 ${W + 40} 112`} className="mt-2 h-auto w-full min-w-[640px]" role="img" aria-label="When each family and sporadic group was found">
          <line x1={0} x2={W} y1={0} y2={0} stroke="#475569" />
          {[1850, 1900, 1950, 2000].map((y) => (
            <g key={y}>
              <line x1={xOf(y)} x2={xOf(y)} y1={0} y2={5} stroke="#475569" />
              <text x={xOf(y)} y={18} textAnchor="middle" fontSize={11} fill="#94a3b8" fontFamily="ui-monospace, monospace">
                {y}
              </text>
            </g>
          ))}
          <rect x={xOf(Math.min(year, YEAR_MAX))} y={-78} width={Math.max(0, W - xOf(year))} height={112} fill="#0a0a1a" opacity={0.6} />
          {CLASSIFICATION_TIMELINE.filter((e) => [1963, 1983, 2004].includes(e.year)).map((e) => (
            <g key={e.year}>
              <line x1={xOf(e.year)} x2={xOf(e.year)} y1={-70} y2={0} stroke="#fde68a" strokeOpacity={0.5} strokeDasharray="2 3" />
              <text x={xOf(e.year) + 3} y={-66} fontSize={9.5} fill="#fde68a" fillOpacity={0.85}>
                {e.year === 1963 ? 'Feit–Thompson' : e.year === 1983 ? 'announced' : 'gap closed'}
              </text>
            </g>
          ))}
          {selYear && <line x1={xOf(selYear)} x2={xOf(selYear)} y1={-60} y2={8} stroke="#ffffff" strokeWidth={2} />}
          {dots.map((d) => (
            <circle
              key={d.key}
              cx={xOf(d.year)}
              cy={-7 - d.stack * 9}
              r={isSel(d.sel) ? 6 : 4}
              fill={d.color}
              stroke={isSel(d.sel) ? '#ffffff' : '#0a0a1a'}
              strokeWidth={1.5}
              opacity={d.year <= year ? 1 : 0.25}
              className="cursor-pointer"
              onClick={() => setSel(d.sel)}
            >
              <title>{`${d.label}, ${d.year}`}</title>
            </circle>
          ))}
        </svg>
        </div>
      </div>

      <DemoControls>
        <LabeledSlider
          label="What was known by"
          value={year}
          min={YEAR_MIN}
          max={YEAR_MAX}
          displayValue={year >= 2004 ? 'today' : year}
          onValueChange={setYear}
        />
        <div className="text-xs text-muted-foreground">
          {knownFamilies} of 18 families and {knownSporadics} of 26 sporadic groups
          {year >= 2004 ? ', and a proof that the list is complete.' : year >= 1983 ? '; the proof is announced but has a gap.' : '.'}
        </div>

        {family && <FamilyDetail family={family} />}
        {sporadic && <SporadicDetail group={sporadic} />}

        <DemoNote>
          Cells under each family are its smallest simple members, found by computing orders from the formula and dropping
          the handful of small cases that are not simple. Years are when a family or group first appeared in print as
          usually cited; for the Monster it is the 1973 prediction.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function FamilyDetail({ family }: { family: Family }) {
  return (
    <DemoCallout>
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <div className="text-lg font-semibold">
              <span className="font-mono">
                <MathText>{family.symbol}</MathText>
              </span>
              <span className="ml-2 text-sm font-normal text-muted-foreground">{family.name}</span>
            </div>
            <div className="mt-1 font-mono text-sm">|G| = <MathText>{family.orderFormula}</MathText></div>
          </div>
          <p className="text-sm">{family.story}</p>
          <p className="text-xs text-muted-foreground">
            <strong className="text-foreground">{family.year}</strong> · {family.people}
          </p>
        </div>
        {family.dynkin && (
          <div className="flex shrink-0 items-center justify-center text-foreground md:w-64">
            <DynkinGlyph family={family} />
          </div>
        )}
      </div>
      <table className="mt-3 w-full text-left text-xs">
        <tbody>
          {family.members.map((m) => (
            <tr key={m.symbol} className="border-t border-primary/20 align-top">
              <td className="whitespace-nowrap py-1 pr-3 font-mono font-semibold"><MathText>{m.symbol}</MathText></td>
              <td className="py-1 pr-3 font-mono [overflow-wrap:anywhere]">{formatBigInt(m.order)}</td>
              <td className="hidden py-1 text-muted-foreground sm:table-cell">
                {[m.alias, m.note].filter(Boolean).join('. ')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </DemoCallout>
  );
}

function SporadicDetail({ group }: { group: SporadicGroup }) {
  const order = groupOrder(group);
  return (
    <DemoCallout>
      <div className="text-lg font-semibold">
        <span className="font-mono">{group.symbol}</span>
        <span className="ml-2 text-sm font-normal text-muted-foreground">{group.fullName}</span>
      </div>
      <div className="mt-1 font-mono text-sm [overflow-wrap:anywhere]">|G| = {formatBigInt(order)}</div>
      <div className="font-mono text-xs text-muted-foreground">= {formatFactorization(group)}</div>
      <p className="mt-2 text-sm">{group.description}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        <strong className="text-foreground">{group.year}</strong> · {group.discoverers} ·{' '}
        <span style={{ color: GENERATION_COLORS[group.generation] }}>{GENERATION_LABELS[group.generation]}</span>
      </p>
    </DemoCallout>
  );
}
