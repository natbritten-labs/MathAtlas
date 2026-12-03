'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import {
  BLOWUP_LABEL,
  type Blowup,
  PROBLEMS,
  type Problem,
  REDUCTIONS,
  ancestry,
  getProblem,
  worstBlowup,
} from '@/lib/complexity/eth-data';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * What ETH rules out: a flow of reductions from 3-SAT. Click a problem to
 * see the path that carries the lower bound to it, the size of each
 * translation, and how the transferred lower bound compares with the best
 * known algorithm. "If ETH were false" removes the foundation — bounds
 * equivalent to ETH become false, the others open; the algorithms are untouched.
 */

const VIEW_W = 1000;
const VIEW_H = 470;
const NODE_W = 150;
const NODE_H = 42;
const COL_X = [85, 270, 480, 705, 905];
const CHART_HEIGHT = 230;

const BLOWUP_COLOUR: Record<Blowup, string> = {
  sparsification: INK.claim,
  linear: INK.yes,
  quadratic: INK.warm,
  parameterized: INK.cool,
};

function pos(p: Problem): [number, number] {
  return [COL_X[p.col], 40 + p.row * 78];
}

/** Lower and upper bounds for the mini chart, as log₂ of the running time against size. */
function chartSeries(p: Problem): {
  xRange: [number, number];
  xLabel: string;
  yLabel: string;
  upper: (x: number) => number;
  lower: (x: number) => number;
  brute: ((x: number) => number) | null;
  lowerLabel: string;
  upperLabel: string;
  bruteLabel: string;
} {
  if (p.shape === 'kexp') {
    return {
      xRange: [1, 20],
      xLabel: 'clique size k',
      yLabel: 'exponent of n',
      upper: (k) => p.upperRate * k,
      lower: (k) => 0.18 * k,
      brute: (k) => k,
      lowerLabel: 'must grow linearly in k: some δk (δ unknown)',
      upperLabel: 'n^(ωk/3), Nešetřil–Poljak',
      bruteLabel: 'n^k, brute force',
    };
  }
  if (p.shape === 'sqrt') {
    return {
      xRange: [0, 400],
      xLabel: 'vertices N',
      yLabel: 'log₂ time',
      upper: (N) => p.upperRate * Math.sqrt(N),
      lower: (N) => 0.6 * Math.sqrt(N),
      brute: (N) => N * Math.log2(3),
      lowerLabel: '2^(δ√N), δ unknown',
      upperLabel: '2^(C√N), planar separators',
      bruteLabel: '3ᴺ or 2ᴺ, brute force',
    };
  }
  return {
    xRange: [0, 100],
    xLabel: p.size,
    yLabel: 'log₂ time',
    upper: (N) => p.upperRate * N,
    lower: (N) => 0.08 * N,
    brute: (N) => N,
    lowerLabel: '2^(δN), δ unknown but positive',
    upperLabel: `best known, ${p.upper}`,
    bruteLabel: '2ᴺ, brute force',
  };
}

export function ConsequenceChain() {
  const [selectedId, setSelectedId] = useState('planar-3col');
  const [ethFalse, setEthFalse] = useState(false);
  const selected = getProblem(selectedId)!;
  const path = useMemo(() => ancestry(selectedId), [selectedId]);
  const worst = worstBlowup(selectedId);

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const s = chartSeries(selected);
      const [x0, x1] = s.xRange;
      const yMax = s.brute ? Math.max(s.upper(x1) * 1.6, Math.min(s.brute(x1), s.upper(x1) * 3)) : s.upper(x1) * 1.6;
      const plot = makePlot(width, height, [x0, x1], [0, yMax], { left: 52, right: 16, top: 14, bottom: 40 });
      const xt: number[] = [];
      const step = (x1 - x0) / 5;
      for (let i = 0; i <= 5; i++) xt.push(Math.round(x0 + i * step));
      const yt: number[] = [];
      const ystep = Math.max(1, Math.round(yMax / 4 / (yMax > 20 ? 10 : 1)) * (yMax > 20 ? 10 : 1));
      for (let v = 0; v <= yMax; v += ystep) yt.push(v);
      drawAxes(ctx, plot, xt, yt, { xLabel: s.xLabel, yLabel: s.yLabel, fmtY: (v) => String(Math.round(v)) });
      const sample = (f: (x: number) => number): [number, number][] => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 200; i++) {
          const x = x0 + ((x1 - x0) * i) / 200;
          pts.push([x, f(x)]);
        }
        return pts;
      };

      // forbidden region under the lower bound
      const lowColour = ethFalse ? 'rgba(148,163,184,0.5)' : INK.no;
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(plot.x(x0), plot.y(0));
      for (const [x, y] of sample(s.lower)) ctx.lineTo(plot.x(x), plot.y(y));
      ctx.lineTo(plot.x(x1), plot.y(0));
      ctx.closePath();
      ctx.fillStyle = ethFalse ? 'rgba(148,163,184,0.08)' : 'rgba(251,113,133,0.16)';
      ctx.fill();
      ctx.restore();

      if (s.brute) drawCurve(ctx, plot, sample(s.brute), INK.brute, 1.5, [2, 3]);
      drawCurve(ctx, plot, sample(s.upper), INK.warm, 2.5);
      drawCurve(ctx, plot, sample(s.lower), lowColour, 2, [6, 5]);

      const xl = x0 + (x1 - x0) * 0.62;
      label(ctx, s.upperLabel, plot.x(xl), plot.y(s.upper(xl)) - 12, INK.warm, 'right');
      label(
        ctx,
        ethFalse
          ? selected.ethEquivalent
            ? 'false in this scenario: a 2^(o(n)) algorithm would exist'
            : 'lower bound: unknown without ETH'
          : `ruled out below: ${s.lowerLabel}`,
        plot.x(x1) - 6,
        plot.y(s.lower(x1)) - 12,
        lowColour,
        'right'
      );
      if (s.brute) {
        const xb = x0 + (x1 - x0) * 0.25;
        if (s.brute(xb) < yMax) label(ctx, s.bruteLabel, plot.x(xb) + 8, plot.y(s.brute(xb)), INK.brute, 'left');
      }
    },
    [selected, ethFalse]
  );

  const derived = !selected.ethEquivalent;
  const showLower = !ethFalse;

  return (
    <DemoFrame>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block w-full"
          style={{ minWidth: 720, background: INK.background }}
          role="img"
          aria-label="Reductions from 3-SAT to other problems; click a problem to select it"
        >
          <defs>
            {(['sparsification', 'linear', 'quadratic', 'parameterized'] as Blowup[]).map((b) => (
              <marker
                key={b}
                id={`eth-arrow-${b}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M0,0 L10,5 L0,10 z" fill={BLOWUP_COLOUR[b]} />
              </marker>
            ))}
          </defs>
          {REDUCTIONS.map((r, i) => {
            const a = getProblem(r.from)!;
            const b = getProblem(r.to)!;
            const [ax, ay] = pos(a);
            const [bx, by] = pos(b);
            const sx = ax + NODE_W / 2;
            const ex = bx - NODE_W / 2 - 3;
            const mx = (sx + ex) / 2;
            const onPath = path.edges.has(i);
            const colour = ethFalse ? 'rgba(148,163,184,0.45)' : BLOWUP_COLOUR[r.blowup];
            return (
              <g key={i} opacity={onPath ? 1 : 0.35}>
                <path
                  d={`M${sx},${ay} C${mx},${ay} ${mx},${by} ${ex},${by}`}
                  fill="none"
                  stroke={colour}
                  strokeWidth={onPath ? 2.6 : 1.5}
                  markerEnd={`url(#eth-arrow-${r.blowup})`}
                />
                {onPath && (
                  <text
                    x={mx}
                    y={(ay + by) / 2 - 6}
                    fill={colour}
                    fontSize={13}
                    textAnchor="middle"
                    style={{ paintOrder: 'stroke', stroke: INK.background, strokeWidth: 4 }}
                  >
                    <SvgMathText>{BLOWUP_LABEL[r.blowup]}</SvgMathText>
                  </text>
                )}
              </g>
            );
          })}
          {PROBLEMS.map((p) => {
            const [x, y] = pos(p);
            const isSel = p.id === selectedId;
            const onPath = path.problems.has(p.id);
            const greyed = ethFalse;
            const stroke = isSel ? INK.accent : onPath ? 'rgba(232,121,249,0.6)' : 'rgba(148,163,184,0.4)';
            return (
              <g
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                style={{ cursor: 'pointer' }}
                role="button"
                tabIndex={0}
                aria-label={p.name}
                aria-pressed={isSel}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(p.id);
                  }
                }}
              >
                <rect
                  x={x - NODE_W / 2}
                  y={y - NODE_H / 2}
                  width={NODE_W}
                  height={NODE_H}
                  rx={9}
                  fill={isSel ? 'rgba(232,121,249,0.18)' : 'rgba(30,27,75,0.7)'}
                  stroke={stroke}
                  strokeWidth={isSel ? 2.5 : 1.2}
                />
                <text x={x} y={y - 3} fill={INK.text} fontSize={14} fontWeight={600} textAnchor="middle">
                  <SvgMathText>{p.name}</SvgMathText>
                </text>
                <text
                  x={x}
                  y={y + 13}
                  fill={greyed ? 'rgba(148,163,184,0.55)' : p.isHypothesis ? INK.accent : INK.no}
                  fontSize={11}
                  textAnchor="middle"
                  fontFamily="ui-monospace, monospace"
                >
                  <SvgMathText>{greyed
                    ? p.ethEquivalent
                      ? 'false: 2^o(n) exists'
                      : 'lower bound: ?'
                    : p.shape === 'sqrt'
                      ? 'no 2^o(√N)'
                      : p.shape === 'kexp'
                        ? 'no n^o(k)'
                        : p.isHypothesis
                          ? 'ETH: no 2^o(n)'
                          : 'no 2^o(N)'}</SvgMathText>
                </text>
              </g>
            );
          })}
          <g fontSize={12} fontFamily="ui-sans-serif, system-ui">
            {(['sparsification', 'linear', 'quadratic', 'parameterized'] as Blowup[]).map((b, i) => (
              <g key={b} transform={`translate(${20 + i * 175}, ${VIEW_H - 16})`}>
                <line x1={0} y1={-4} x2={24} y2={-4} stroke={BLOWUP_COLOUR[b]} strokeWidth={2.5} />
                <text x={30} y={0} fill={INK.dim}>
                  <SvgMathText>{b === 'sparsification' ? 'sparsification' : b === 'parameterized' ? 'parameterized (k groups)' : `${b} blow-up`}</SvgMathText>
                </text>
              </g>
            ))}
          </g>
        </svg>
      </div>
      <canvas
        ref={chartRef}
        className="block w-full"
        style={{ height: CHART_HEIGHT }}
        aria-label={`Lower bound under ETH against best known algorithm for ${selected.name}`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton pressed={ethFalse} onPressedChange={setEthFalse} tone="rose">
            If ETH were false
          </ToggleButton>
          <span className="text-xs text-muted-foreground">Click any problem in the diagram.</span>
        </div>
        <DemoCallout tone={ethFalse ? undefined : 'fuchsia'}>
          <div className="space-y-1.5">
            <div>
              <strong><MathText>{selected.name}</MathText></strong> <span className="text-muted-foreground">— size: <MathText>{selected.size}</MathText></span>
            </div>
            {[...path.edges]
              .sort((a, b) => getProblem(REDUCTIONS[a].from)!.col - getProblem(REDUCTIONS[b].from)!.col)
              .map((i) => {
                const r = REDUCTIONS[i];
                return (
                  <div key={i} className="text-xs">
                    <span style={{ color: BLOWUP_COLOUR[r.blowup] }}>
                      <MathText>{getProblem(r.from)!.name}</MathText> → <MathText>{getProblem(r.to)!.name}</MathText> (<MathText>{BLOWUP_LABEL[r.blowup]}</MathText>):
                    </span>{' '}
                    <MathText>{r.detail}</MathText>
                  </div>
                );
              })}
            <div>
              <span className="font-semibold" style={{ color: showLower ? INK.no : INK.muted }}>
                Lower bound{selected.isHypothesis ? '' : ' under ETH'}:
              </span>{' '}
              {showLower ? (
                <MathText>{selected.lower}</MathText>
              ) : !derived ? (
                <span className="text-muted-foreground">
                  false in this scenario: <MathText>{selected.isHypothesis || selected.id === '3sat-sparse'
                    ? 'if ETH fails, 3-SAT — sparse or not — has a 2^(o(n)) algorithm.'
                    : 'this problem stands or falls with ETH (Impagliazzo, Paturi & Zane 2001), so it would get a 2^(o(N)) algorithm too.'}</MathText>
                </span>
              ) : (
                <span className="text-muted-foreground">
                  unknown. Without ETH this bound is no longer proved, and no known reduction turns a fast 3-SAT
                  algorithm into a fast algorithm for this problem, so the question is simply open.
                </span>
              )}
            </div>
            <div>
              <span className="font-semibold" style={{ color: INK.warm }}>
                Best known algorithm:
              </span>{' '}
              <MathText>{selected.upper}</MathText> — <MathText>{selected.upperRef}</MathText>. {ethFalse && 'This still stands: algorithms do not depend on ETH.'}
            </div>
            <div className="text-xs text-muted-foreground">
              <MathText>{showLower ? selected.tightness : 'Tightness is lost along with the lower bound.'}</MathText>
              {worst === 'quadratic' &&
                showLower &&
                <MathText>{' A quadratic blow-up turns 2^(o(n)) into 2^(o(√N)): with N ≈ n², a 2^(o(√N)) algorithm would be a 2^(o(n)) algorithm for 3-SAT.'}</MathText>}
            </div>
          </div>
        </DemoCallout>
        <DemoNote>
          Arrows are reductions, coloured by how much they enlarge the instance; the highlighted path carries the
          lower bound from 3-SAT to the selected problem. In the chart, log₂ of the running time is plotted against
          size, so 2<sup>cN</sup> is a straight line and 2<sup>c√N</sup> a square-root curve. The dashed rose line is the shape ETH
          forbids going below — its constant is unknown, so its slope is illustrative — and amber is the best known
          algorithm{selected.upperRateSchematic ? ' (its constant drawn schematically)' : ''}. “If ETH were false”
          removes the foundation: bounds equivalent to ETH become false, the rest become open questions, and every algorithm still stands.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
