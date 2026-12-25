'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { describe, group } from '@/lib/group-theory/catalogue';
import { blockOf, leftCosets, quotient, times, type FiniteGroup, type Subgroup } from '@/lib/group-theory/finite';
import { Springs, spectral } from '@/lib/group-theory/layout';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, shade, useStill } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';
import { Space } from '../shared/Space';
import { subgroupChoices } from '../Tables/TableColoring';

const GROUPS = ['Z_12', 'S_3', 'D_4', 'Q_8', 'D_6', 'A_4', 'S_4'];

export interface Clash {
  a: number;
  a2: number;
  b: number;
  b2: number;
}
/** Two elements a, a₂ of one coset and b, b₂ of another whose products lie in different cosets, for the cell (row, column) or for the first cell that has one. */
export function clashIn(G: FiniteGroup, cosets: readonly (readonly number[])[], block: ArrayLike<number>, cell?: readonly [number, number]): Clash | null {
  const cells = cell ? [cell] : cosets.flatMap((_, i) => cosets.map((__, j) => [i, j] as const));
  for (const [i, j] of cells) {
    const [a, b] = [cosets[i][0], cosets[j][0]];
    for (const a2 of cosets[i]) for (const b2 of cosets[j]) if (block[times(G, a2, b2)] !== block[times(G, a, b)]) return { a, a2, b, b2 };
  }
  return null;
}
/** A subgroup makes a good first example if it is normal and of middling size. */
const favourite = (choices: { H: Subgroup; normal: boolean }[], n: number) => {
  const ok = choices.map((c, i) => ({ i, c })).filter(({ c }) => c.normal);
  return (ok.sort((p, q) => Math.abs(p.c.H.length - Math.sqrt(n)) - Math.abs(q.c.H.length - Math.sqrt(n)))[0] ?? { i: 0 }).i;
};

/** Pull the members of each coset together, in the diagram and in the table, and see whether what is left is a group. */
export function QuotientCollapse() {
  const [name, setName] = useState('S_4');
  const G = group(name);
  const choices = useMemo(() => subgroupChoices(G), [G]);
  const [k, setK] = useState(() => favourite(subgroupChoices(group('S_4')), 24));
  const { H, normal } = choices[Math.min(k, choices.length - 1)];
  const cosets = useMemo(() => leftCosets(G, H), [G, H]);
  const block = useMemo(() => blockOf(G.n, cosets), [G, cosets]);
  const m = cosets.length;
  const h = H.length;
  const [pull, setPull] = useState(0);
  const shown = useRef(0);
  const lastPaint = useRef(-1);
  const still = useStill();
  const [cell, setCell] = useState<[number, number] | null>(null);
  useEffect(() => {
    if (still) shown.current = pull / 100;
  }, [pull, still]);
  const glide = (dt: number) => {
    const goal = pull / 100;
    if (Math.abs(shown.current - goal) < 0.002) {
      const moved = shown.current !== goal;
      shown.current = goal;
      return moved;
    }
    shown.current += (goal - shown.current) * Math.min(1, 7 * dt);
    return true;
  };
  const colours = useMemo(() => cosets.map((A) => cosets.map((B) => [...new Set(A.flatMap((a) => B.map((b) => block[times(G, a, b)])))])), [G, cosets, block]);
  const broken = colours.flat().filter((c) => c.length > 1).length;
  const clash = useMemo(() => clashIn(G, cosets, block, cell ?? undefined), [G, cosets, block, cell]);
  const result = useMemo(() => (normal ? describe(quotient(G, H).Q) : null), [G, H, normal]);
  const links = useMemo(() => arrowsOf(G, G.gens), [G]);
  // Where each coset gathers: a layout of the cosets themselves, joined wherever an arrow joins their members.
  const places = useMemo(() => {
    const joined = [...new Map(links.map(([a, b]) => [block[a], block[b]]).filter(([a, b]) => a !== b).map((e) => [e.join(), e])).values()] as [number, number][];
    const s = new Springs(m, joined, spectral(m, joined)).settle(120);
    return s.pos.map((v) => v / s.radius);
  }, [links, block, m]);
  const c = (i: number) => shade(i, Math.max(m, 2));
  const say = (x: number) => <MathText>{G.names[x]}</MathText>;
  const change = () => {
    setPull(0);
    setCell(null);
  };

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        <GraphView
          id={name}
          n={G.n}
          links={links}
          twoWay={G.gens.map((g) => times(G, g, g) === 0)}
          height={400}
          frame={glide}
          gather={{ block, places, amount: () => shown.current }}
          label={`The Cayley diagram, with the ${m} cosets in different colours${pull > 95 ? ' and each pulled into one dot' : ''}.`}
          colour={(i) => c(block[i])}
          size={() => 1.1}
          look={([a, b]) => ({ opacity: block[a] === block[b] ? 0.25 : 0.8 })}
        />
        <Space
          still
          height={400}
          touch="pan-y"
          label={`The multiplication table in ${m} by ${m} blocks. ${broken ? `${broken} blocks hold more than one colour.` : 'Every block has one colour.'} Drag sideways to pull the cosets together.`}
          frame={() => {
            // The diagram moves the shared position on; this only repaints.
            const moving = Math.abs(shown.current - pull / 100) > 1e-6 || lastPaint.current !== shown.current;
            lastPaint.current = shown.current;
            return moving;
          }}
          draw={(ctx, { width: w, height: hh }) => {
            const t = shown.current;
            const side = Math.min(w, hh) - 24;
            const [x0, y0] = [(w - side) / 2, (hh - side) / 2];
            const [u, U] = [side / G.n, side / m];
            // Row r of block i shrinks towards the whole of block i.
            const at = (i: number, r: number) => i * U + r * u * (1 - t);
            const size = u + (U - u) * t;
            for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
              if (t < 0.985) {
                for (let r = 0; r < h; r++) for (let s = 0; s < h; s++) {
                  ctx.fillStyle = c(block[times(G, cosets[i][r], cosets[j][s])]);
                  ctx.globalAlpha = r || s ? 1 - 0.35 * t : 1;
                  ctx.fillRect(x0 + at(j, s) + 0.7, y0 + at(i, r) + 0.7, size - 1.4, size - 1.4);
                }
                ctx.globalAlpha = 1;
              } else {
                const cs = colours[i][j];
                ctx.save();
                ctx.beginPath();
                ctx.rect(x0 + j * U + 1.5, y0 + i * U + 1.5, U - 3, U - 3);
                ctx.clip();
                // A block that cannot make up its mind keeps all of its colours, in stripes.
                const stripes = cs.length > 1 ? Math.max(cs.length * 2, 6) : 1;
                for (let q = -stripes; q < 2 * stripes; q++) {
                  const v = (U / stripes) * q;
                  ctx.fillStyle = c(cs[((q % cs.length) + cs.length) % cs.length]);
                  ctx.beginPath();
                  ctx.moveTo(x0 + j * U + v, y0 + i * U);
                  ctx.lineTo(x0 + j * U + v + (2 * U) / stripes, y0 + i * U);
                  ctx.lineTo(x0 + j * U + v + (2 * U) / stripes - U, y0 + i * U + U);
                  ctx.lineTo(x0 + j * U + v - U, y0 + i * U + U);
                  ctx.fill();
                }
                ctx.restore();
              }
              if (cell?.[0] === i && cell[1] === j) {
                ctx.strokeStyle = INK.home;
                ctx.lineWidth = 3;
                ctx.strokeRect(x0 + j * U, y0 + i * U, U, U);
              }
            }
          }}
          onGrab={(x) => {
            const from = pull;
            return { move: (px) => setPull(Math.max(0, Math.min(100, Math.round(from + (px - x) / 2)))) };
          }}
          onTap={(x, y, { width: w, height: hh }) => {
            const side = Math.min(w, hh) - 24;
            const [j, i] = [Math.floor(((x - (w - side) / 2) / side) * m), Math.floor(((y - (hh - side) / 2) / side) * m)];
            if (i >= 0 && j >= 0 && i < m && j < m) setCell([i, j]);
          }}
          onKey={(key) => {
            if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
            setPull((p) => Math.max(0, Math.min(100, p + (key === 'ArrowRight' ? 10 : -10))));
            return true;
          }}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Pull the cosets together" value={pull} min={0} max={100} displayValue={`${pull}%`} onValueChange={setPull} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPull(pull < 100 ? 100 : 0)}>{pull < 100 ? 'Collapse' : 'Open up again'}</ActionButton>
        </div>
        <OptionGroup aria-label="Group" options={GROUPS.map((x) => ({ value: x, label: <MathText>{x}</MathText> }))} value={name} onValueChange={(v) => {
          setName(v);
          setK(favourite(subgroupChoices(group(v)), group(v).n));
          change();
        }} />
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Subgroup to collapse</p>
          <OptionGroup aria-label="Subgroup" options={choices.map((q, i) => ({ value: i, label: <><MathText>{q.name}</MathText>{choices.filter((d) => d.name === q.name).length > 1 && <span className="ml-1 text-xs opacity-80">{q.normal ? 'normal' : 'not normal'}</span>}</> }))} value={Math.min(k, choices.length - 1)} onValueChange={(v) => {
            setK(v);
            change();
          }} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${G.n} → ${m}`} label="elements, before and after" />
          <DemoStat value={broken} label={`of ${m * m} blocks disagree with themselves`} alarming={broken > 0} />
          <DemoStat value={result ? <MathText>{result}</MathText> : 'none'} label="group that is left" alarming={!result} />
        </div>
        <DemoCallout>
          {normal && pull < 90 ? (
            <>Dots and rows of one colour are a coset. Drag the table sideways to pull them together until each colour is a single dot and a single row.</>
          ) : normal ? (
            <>Every block has settled on one colour, so the {m} cosets multiply like the elements of a group: <strong><MathText>{result!}</MathText></strong>. This is the <strong>quotient</strong> of the group by the subgroup.</>
          ) : clash ? (
            <>
              This does not work. {clash.a === clash.a2 ? <>Take {say(clash.a)} from one coset</> : <>{say(clash.a)} and {say(clash.a2)} are in one coset</>}, and {say(clash.b)} and {say(clash.b2)} {clash.a === clash.a2 ? 'from another' : 'are in one coset'}. Then {say(clash.a)} · {say(clash.b)} = {say(times(G, clash.a, clash.b))} and {say(clash.a2)} · {say(clash.b2)} = {say(times(G, clash.a2, clash.b2))} are in different cosets. So the product of the two cosets has no single value.
            </>
          ) : (
            <>This block agrees with itself, but others do not. Tap a striped one.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
