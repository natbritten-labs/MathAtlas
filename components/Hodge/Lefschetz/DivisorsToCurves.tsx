'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { bettiNumbers, type Diamond } from '@/lib/hodge/hodge-numbers';
import { familyDiamond, lefschetzCoverage, type Coverage, type VarietyFamily } from '@/lib/hodge/special-points';
import { INK, MONO, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * The hard Lefschetz theorem as a picture. The Hodge diamond of a variety of dimension n is drawn with
 * degree 0 at the bottom and degree 2n at the top, the (p, p) column lit. Arrows "cup with the
 * hyperplane class L, n − 2k times" carry the row of degree 2k onto the row of degree 2n − 2k, cell
 * (p, q) to cell (p + n − 2k, q + n − 2k), and the numbers on the two ends are equal. The (p, p)
 * cells are coloured by the theorem that makes their Hodge classes algebraic: trivial in degrees 0 and
 * 2n, Lefschetz (1,1) in degree 2, hard Lefschetz in degree 2n − 2; the rest are open in general.
 * "Build up" reveals the theorems one at a time.
 */

const FAMILIES: { value: VarietyFamily; label: string }[] = [
  { value: 'projective', label: 'projective space' },
  { value: 'cubic', label: 'cubic hypersurface' },
  { value: 'quartic', label: 'quartic hypersurface' },
  { value: 'abelian', label: 'abelian variety' },
];
const DIMENSIONS = [2, 3, 4, 5, 6] as const;
const STAGES = ['the diamond', 'degrees 0 and 2n', 'degree 2: Lefschetz (1,1)', 'degree 2n − 2: hard Lefschetz', 'what is left'];
const LAST = STAGES.length - 1;

/** The stage at which a coverage status is revealed. */
const STAGE_OF: Record<Coverage, number> = { odd: 0, trivial: 1, lefschetz: 2, hard: 3, open: 4 };

function drawDiamond(ctx: CanvasRenderingContext2D, width: number, height: number, h: Diamond, stage: number, from: number) {
  const n = h.length - 1;
  const coverage = lefschetzCoverage(n);
  const betti = bettiNumbers(h);
  const wide = width >= 520;
  const right = wide ? 90 : 10;
  const left = wide ? 70 : 10;
  const usable = width - left - right;
  const unitX = Math.min(usable / (2 * n + 2), 46);
  const unitY = Math.min((height - 40) / (2 * n + 1), 40);
  const cx = left + usable / 2;
  const base = height - 22;
  const pos = (p: number, q: number): [number, number] => [cx + (q - p) * unitX, base - (p + q) * unitY];
  const cellW = Math.min(2 * unitX - 6, 52);
  const cellH = Math.min(unitY * 0.8, 24);
  const target = 2 * n - from;
  const showArrows = stage >= 3 && from < n;

  // The lit (p, p) column.
  const [, yTop] = pos(n, n);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.07)';
  ctx.fillRect(cx - cellW / 2 - 6, yTop - cellH / 2 - 6, cellW + 12, base - yTop + cellH + 12);

  // Row labels and Betti numbers.
  for (let k = 0; k <= 2 * n; k++) {
    const y = base - k * unitY;
    const lit = showArrows && (k === from || k === target);
    if (wide) {
      label(ctx, `degree ${k}`, 8, y + 4, lit ? INK.accent : INK.dim, 'left', `10px ${MONO}`);
      label(ctx, `b_${k} = ${betti[k]}`, width - 8, y + 4, lit ? INK.accent : INK.dim, 'right', `10px ${MONO}`);
    }
  }

  // Arrows L^{n−2k}: row `from` to row `target`, drawn behind the cells.
  if (showArrows) {
    for (let p = 0; p <= n; p++) {
      const q = from - p;
      if (q < 0 || q > n) continue;
      const [x0, y0] = pos(p, q);
      const [, y1] = pos(p + n - from, q + n - from);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x0, y0 - cellH / 2);
      ctx.lineTo(x0, y1 + cellH / 2 + 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.9)';
      ctx.beginPath();
      ctx.moveTo(x0, y1 + cellH / 2);
      ctx.lineTo(x0 - 5, y1 + cellH / 2 + 8);
      ctx.lineTo(x0 + 5, y1 + cellH / 2 + 8);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Cells.
  const font = `${cellW < 34 ? 10 : 12}px ${MONO}`;
  for (let p = 0; p <= n; p++)
    for (let q = 0; q <= n; q++) {
      const [x, y] = pos(p, q);
      const k = p + q;
      const status = coverage[k].status;
      const revealed = stage >= STAGE_OF[status];
      let fill = 'rgba(30, 41, 59, 0.95)';
      let stroke = 'rgba(148, 163, 184, 0.25)';
      let text: string = INK.dim;
      let dash: number[] = [];
      if (k % 2 === 0) text = INK.text;
      if (p === q) {
        stroke = 'rgba(250, 204, 21, 0.55)';
        text = INK.hodge;
        if (revealed && status !== 'odd') {
          if (status === 'open') {
            fill = 'rgba(250, 204, 21, 0.14)';
            stroke = INK.hodge;
            dash = [4, 3];
          } else {
            fill = status === 'trivial' ? 'rgba(232, 121, 249, 0.22)' : 'rgba(232, 121, 249, 0.42)';
            stroke = INK.algebraic;
            text = '#fdf4ff';
          }
        }
      }
      const lit = showArrows && (k === from || k === target);
      if (lit && p !== q) stroke = 'rgba(34, 211, 238, 0.7)';
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = p === q || lit ? 1.6 : 1;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.roundRect(x - cellW / 2, y - cellH / 2, cellW, cellH, 5);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `${h[p][q]}`, x, y + 4, text, 'center', font);
      if (p === q && revealed && status === 'open' && stage >= LAST) label(ctx, '?', x + cellW / 2 + 4, y + 4, INK.hodge, 'left', `bold 12px ${MONO}`);
    }

  if (showArrows) {
    const power = n - from;
    const tag = power === 1 ? 'L' : `L^${power}`;
    label(ctx, `arrows: cup with ${tag}, degree ${from} → ${2 * n - from}`, 10, 16, INK.accent, 'left', `11px ${MONO}`);
  }
}

export function DivisorsToCurves() {
  const [n, setN] = useState<number>(4);
  const [family, setFamily] = useState<VarietyFamily>('quartic');
  const [stage, setStage] = useState(LAST);
  const [from, setFrom] = useState(2);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);

  const h = useMemo(() => familyDiamond(family, n), [family, n]);
  const coverage = useMemo(() => lefschetzCoverage(n), [n]);
  const betti = useMemo(() => bettiNumbers(h), [h]);
  const sources = useMemo(() => [2, 4, 6].filter((k) => k < n), [n]);
  const source = sources.includes(from) ? from : 2;

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 1.1) return;
    clock.current = 0;
    setStage((s) => {
      if (s >= LAST) {
        setPlaying(false);
        return LAST;
      }
      return s + 1;
    });
  }, playing);

  const ref = useCanvas((ctx, width, height) => drawDiamond(ctx, width, height, h, stage, source), [h, stage, source]);

  const even = coverage.filter((c) => c.status !== 'odd');
  const proved = even.filter((c) => c.status !== 'open').map((c) => c.degree);
  const open = even.filter((c) => c.status === 'open').map((c) => c.degree);
  const target = 2 * n - source;

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        className="h-[440px] w-full rounded-md"
        aria-label={`The Hodge diamond of a ${FAMILIES.find((f) => f.value === family)?.label} of dimension ${n}, degree 0 at the bottom and degree ${2 * n} at the top, with the middle column of (p, p) cells lit. Arrows carry the cells of degree ${source} straight up to the cells of degree ${target}. Fuchsia cells are covered by a theorem; dashed gold cells are open in general.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Dimension n =</span>
          <OptionGroup options={DIMENSIONS.map((d) => ({ value: d, label: `${d}` }))} value={n} onValueChange={(v) => setN(v)} aria-label="Dimension" />
        </div>
        <OptionGroup options={FAMILIES} value={family} onValueChange={setFamily} aria-label="Variety" />
        {sources.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Follow the arrows from degree</span>
            <OptionGroup options={sources.map((k) => ({ value: k, label: `${k}` }))} value={source} onValueChange={setFrom} aria-label="Starting degree of the arrows" />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              clock.current = 0;
              if (!playing) setStage(0);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Build up'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setStage((s) => Math.min(LAST, s + 1));
            }}
            disabled={stage >= LAST}
          >
            Step
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            Showing: <span className="text-foreground">{STAGES[stage]}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={`${betti[source]} = ${betti[target]}`}
            label={
              <>
                b<sub>{source}</sub> = b<sub>{target}</sub>
              </>
            }
            tone="cyan"
          />
          <DemoStat
            value={`${h[source / 2][source / 2]} = ${h[n - source / 2][n - source / 2]}`}
            label={
              <>
                h<sup>{`${source / 2},${source / 2}`}</sup> = h<sup>{`${n - source / 2},${n - source / 2}`}</sup>
              </>
            }
            tone="amber"
          />
          <DemoStat value={proved.join(', ')} label="even degrees covered" tone="fuchsia" />
          <DemoStat value={open.length ? open.join(', ') : 'none'} label="even degrees open in general" tone="amber" />
        </div>

        <DemoCallout tone={open.length ? 'amber' : 'fuchsia'}>
          {open.length === 0
            ? `In dimension ${n} every even degree is covered: degree 2 by Lefschetz (1,1)${n >= 3 ? `, degree ${2 * n - 2} by hard Lefschetz` : ''}, and degrees 0 and ${2 * n} trivially. The Hodge conjecture holds for every smooth projective variety of dimension ${n}.`
            : source === 2
              ? `Cupping with L${n - 2 === 1 ? '' : ` ${n - 2} times`} carries degree 2 onto degree ${2 * n - 2} with equal numbers at both ends, so divisor classes give curve classes. But degree${open.length > 1 ? 's' : ''} ${open.join(' and ')} ${open.length > 1 ? 'are' : 'is'} reached by neither theorem: open in general.`
              : `The arrows from degree ${source} reach degree ${target}: if every Hodge class in degree ${source} were known to be algebraic, hard Lefschetz would give degree ${target} too. Degree ${source} itself is not covered, so both stay open in general.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.algebraic}>Hodge classes known to be algebraic</Key>
          <Key colour={INK.hodge} dashed>
            open in general
          </Key>
          <Key colour={INK.accent}>cup with the hyperplane class L</Key>
        </Legend>
        <DemoNote>
          The diamond is computed for the chosen variety (hypersurfaces by Griffiths’ count, abelian varieties by binomial coefficients).
          Only the gold column of (p, p) cells can hold Hodge classes. The colours say which theorem covers every variety of dimension n in
          that degree; for particular varieties other arguments sometimes settle an open cell, and those are not shown.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
