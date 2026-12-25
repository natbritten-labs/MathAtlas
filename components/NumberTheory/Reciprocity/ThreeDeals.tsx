'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { between, deals, legendre, signOf } from '@/lib/number-theory/reciprocity';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, count, text, useLoop, useStill } from '../shared/Kit';
import { INK, wheel } from '../shared/palette';

const ODD = [3, 5, 7, 11, 13];
type Deal = 'rows' | 'columns' | 'diagonal';
const NAMES: Record<Deal, string> = { rows: 'Along the rows', columns: 'Down the columns', diagonal: 'Along the diagonal' };

/** Zolotarev's proof: deal pq cards three ways and count crossings. */
export function ThreeDeals() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [p, setP] = useState(3);
  const [q, setQ] = useState(7);
  const [from, setFrom] = useState<Deal>('rows');
  const [to, setTo] = useState<Deal>('diagonal');
  const [t, setT] = useState(0.35);
  const [running, setRunning] = useState(false);
  useLoop(box, running && !still, (dt) => setT((v) => { if (v + dt / 2.4 >= 1) { setRunning(false); return 1; } return v + dt / 2.4; }));
  const all = useMemo(() => deals(p, q), [p, q]);
  const signs = useMemo(() => ({ rowsDiagonal: signOf(between(all.rows, all.diagonal)), columnsDiagonal: signOf(between(all.columns, all.diagonal)), rowsColumns: signOf(between(all.rows, all.columns)) }), [all]);
  // Pairs of cards whose order along the rows is reversed between the two deals.
  const swaps = useMemo(() => { let k = 0; const [a, b] = [all[from], all[to]]; for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) if ((a[i] - a[j]) * (b[i] - b[j]) < 0) k++; return k; }, [all, from, to]);
  const go = (next: Deal) => { if (next === to && t >= 1) return; setFrom(to); setTo(next); setT(still ? 1 : 0); setRunning(!still); };
  const size = (a: number, b: number) => { setP(a); setQ(b); setRunning(false); setT(1); };
  const pick = (v: number, isP: boolean) => { const other = isP ? q : p; const w = ODD[v] === other ? ODD[v === ODD.length - 1 ? v - 1 : v + 1] : ODD[v]; if (isP) size(w, q); else size(p, w); };
  const sum = ((p - 1) / 2) * ((q - 1) / 2);
  const show = (v: number) => (v === 1 ? 'even' : 'odd');
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Caption>{p * q} cards, numbered from 0, on a table of {p} rows and {q} columns</Caption>
        <Stage
          height={`clamp(230px, ${Math.round((74 * p) / q)}vw, 430px)`}
          label={`Cards moving from the deal ${NAMES[from].toLowerCase()} to the deal ${NAMES[to].toLowerCase()}.`}
          deps={[all, from, to, t]}
          draw={(ctx, w, h) => {
            const s = Math.min((w - 8) / q, (h - 8) / p, 92);
            const [ox, oy] = [(w - q * s) / 2, (h - p * s) / 2];
            for (let i = 0; i < p; i++) for (let j = 0; j < q; j++) { ctx.fillStyle = INK.panel; ctx.fillRect(ox + j * s + 1, oy + i * s + 1, s - 2, s - 2); }
            const e = t * t * (3 - 2 * t);
            for (let c = 0; c < p * q; c++) {
              const [a, b] = [all[from][c], all[to][c]];
              const [xa, ya, xb, yb] = [a % q, Math.floor(a / q), b % q, Math.floor(b / q)];
              const lift = Math.sin(Math.PI * e) * 0.35 * (a === b ? 0 : 1);
              const [x, y] = [ox + (xa + (xb - xa) * e + 0.5) * s, oy + (ya + (yb - ya) * e + 0.5 - lift) * s];
              const k = s * 0.8;
              ctx.fillStyle = wheel(c / (p * q), 62);
              ctx.strokeStyle = INK.background;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.roundRect?.(x - k / 2, y - k / 2, k, k, k * 0.14);
              if (!ctx.roundRect) ctx.rect(x - k / 2, y - k / 2, k, k);
              ctx.fill();
              ctx.stroke();
              text(ctx, String(c), x, y + 0.5, { size: clamp(k * 0.44, 9, 26), colour: INK.background, mono: true });
            }
          }}
        />
        <Readings>
          <Reading name="Pairs that changed order">{count(swaps)}</Reading>
          <Reading name="Rows to diagonal" colour={INK.prime}>{show(signs.rowsDiagonal)}</Reading>
          <Reading name="Columns to diagonal" colour={INK.other}>{show(signs.columnsDiagonal)}</Reading>
          <Reading name="Rows to columns" colour={INK.third}>{show(signs.rowsColumns)}</Reading>
        </Readings>
        <Key items={[[INK.prime, `even: ${q} is a square on ${p}`], [INK.other, `even: ${p} is a square on ${q}`], [INK.third, `odd only if (${p} − 1)(${q} − 1) ⁄ 4 = ${sum} is odd`]]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Deal the cards" value={to} options={(Object.keys(NAMES) as Deal[]).map((d) => ({ value: d, label: NAMES[d] }))} onValueChange={go} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Rows, p" value={ODD.indexOf(p)} displayValue={p} min={0} max={ODD.length - 1} onValueChange={(v) => pick(v, true)} />
          <LabeledSlider label="Columns, q" value={ODD.indexOf(q)} displayValue={q} min={0} max={ODD.length - 1} tone="blue" onValueChange={(v) => pick(v, false)} />
        </div>
        <LabeledSlider label="Between the two deals" value={Math.round(t * 100)} displayValue={`${Math.round(t * 100)}%`} min={0} max={100} onValueChange={(v) => { setRunning(false); setT(v / 100); }} />
        <ActionButton primary onClick={() => go(to === 'rows' ? 'columns' : to === 'columns' ? 'diagonal' : 'rows')}>Deal the next way</ActionButton>
        <DemoCallout>
          {`Going from rows to columns can be done directly or by way of the diagonal, so the three verdicts must fit together: ${show(signs.rowsDiagonal)} and ${show(signs.columnsDiagonal)} make ${show(signs.rowsColumns)}. ${legendre(q, p) === legendre(p, q) ? `Here ${p} and ${q} give each other the same answer.` : `Here ${p} and ${q} give each other opposite answers.`} That is the whole of quadratic reciprocity.`}
        </DemoCallout>
        <DemoNote>A rearrangement is even or odd according to how many pairs of cards it reverses. Dealing along the diagonal means stepping down one row and across one column each time and wrapping round, which visits every cell by the Chinese remainder theorem. Egor Zolotarev published the idea in 1872.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
