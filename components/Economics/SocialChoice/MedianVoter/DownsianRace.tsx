'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, pointerPos, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { bestResponse1D, median, voteShares1D, voterLine, type VoterShape } from '@/lib/economics/social-choice/spatial';
import { CANDIDATE, CANDIDATE_TONE, SMALL_FONT, drawCandidate, letter, rgba } from '../shared/palette';

/**
 * Hotelling and Downs on a left–right line. The glowing curve is where the
 * voters are; each votes for the nearest candidate, and the ground under
 * the curve is coloured by whom they choose. Candidates take turns moving
 * to the spot that wins them the most votes. Two candidates squeeze in on
 * the median voter; add a third and the chase never settles.
 */

const HEIGHT = 340;
const N_VOTERS = 401;
const GRID = Array.from({ length: 201 }, (_, i) => i / 200);
const MOVE_SECONDS = 0.7;
const SHAPES: { value: VoterShape; label: string }[] = [
  { value: 'centrist', label: 'Centrist' },
  { value: 'uniform', label: 'Even' },
  { value: 'skewed', label: 'Lopsided' },
  { value: 'polarized', label: 'Polarized' },
];

export function DownsianRace() {
  const [shape, setShape] = useState<VoterShape>('centrist');
  const [positions, setPositions] = useState<number[]>([0.15, 0.85]);
  const [running, setRunning] = useState(false);
  const [turn, setTurn] = useState(0);
  const [moves, setMoves] = useState(0);
  const anim = useRef<{ who: number; from: number; to: number; t: number } | null>(null);
  const plot = useRef({ left: 0, right: 1, base: 0 });
  const dragging = useRef(-1);

  const voters = useMemo(() => voterLine(shape, N_VOTERS), [shape]);
  const med = median(voters);
  const shares = voteShares1D(voters, positions);
  // a smooth density for drawing: a histogram of the voters, lightly blurred
  const density = useMemo(() => {
    const bins = new Array<number>(120).fill(0);
    for (const v of voters) bins[Math.min(119, Math.floor(v * 120))]++;
    const smooth = bins.map((_, i) => {
      let s = 0;
      let w = 0;
      for (let d = -3; d <= 3; d++) {
        const j = i + d;
        if (j < 0 || j >= 120) continue;
        const k = Math.exp(-(d * d) / 4);
        s += bins[j] * k;
        w += k;
      }
      return s / w;
    });
    const mx = Math.max(...smooth);
    return smooth.map((v) => v / mx);
  }, [voters]);

  useAnimationFrame((dt) => {
    const a = anim.current;
    if (a) {
      a.t = Math.min(1, a.t + dt / MOVE_SECONDS);
      const e = a.t < 0.5 ? 2 * a.t * a.t : 1 - (-2 * a.t + 2) ** 2 / 2;
      setPositions((ps) => ps.map((p, i) => (i === a.who ? a.from + (a.to - a.from) * e : p)));
      if (a.t >= 1) anim.current = null;
      return;
    }
    const who = turn % positions.length;
    const to = bestResponse1D(voters, positions, who, GRID);
    setTurn((t) => t + 1);
    if (Math.abs(to - positions[who]) > 1e-9) {
      anim.current = { who, from: positions[who], to, t: 0 };
      setMoves((m) => m + 1);
    } else if (positions.length === 2 && positions.every((p, i) => Math.abs(bestResponse1D(voters, positions, i, GRID) - p) < 1e-9)) {
      setRunning(false);
    }
  }, running);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const left = 28;
      const right = width - 28;
      const base = height - 70;
      const top = 40;
      plot.current = { left, right, base };
      const X = (v: number) => left + v * (right - left);
      const H = base - top;
      // ground under the curve, coloured by each slice's vote
      const order = positions.map((_, i) => i).sort((a, b) => positions[a] - positions[b]);
      for (let i = 0; i < 120; i++) {
        const v = (i + 0.5) / 120;
        let best = 0;
        positions.forEach((p, k) => {
          if (Math.abs(p - v) < Math.abs(positions[best] - v)) best = k;
        });
        const h = density[i] * H;
        const g = ctx.createLinearGradient(0, base - h, 0, base);
        g.addColorStop(0, rgba(best, 0.75));
        g.addColorStop(1, rgba(best, 0.12));
        ctx.fillStyle = g;
        ctx.fillRect(X(i / 120), base - h, (right - left) / 120 + 0.6, h);
      }
      // the density outline, glowing
      ctx.save();
      ctx.shadowColor = '#e2e8f0';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      density.forEach((d, i) => {
        const x = X((i + 0.5) / 120);
        const y = base - d * H;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
      // boundaries between neighbouring candidates
      for (let k = 0; k + 1 < order.length; k++) {
        const mid = (positions[order[k]] + positions[order[k + 1]]) / 2;
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(X(mid), top - 6);
        ctx.lineTo(X(mid), base);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // the median voter
      ctx.strokeStyle = ECON.equilibrium;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(X(med), top - 18);
      ctx.lineTo(X(med), base + 6);
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'median voter', X(med), top - 32, { color: ECON.equilibrium, align: 'center', font: SMALL_FONT });
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, base);
      ctx.lineTo(right, base);
      ctx.stroke();
      drawScreenText(ctx, 'left', left, base + 40, { color: ECON.muted, font: SMALL_FONT });
      drawScreenText(ctx, 'right', right, base + 40, { color: ECON.muted, align: 'right', font: SMALL_FONT });
      // candidates on the axis; overlapping ones are nudged apart vertically
      positions.forEach((p, i) => {
        const clash = positions.findIndex((q, j) => j < i && Math.abs(X(q) - X(p)) < 18);
        drawCandidate(ctx, X(p), base + 20 - (clash >= 0 ? 26 : 0), i, { r: 12 });
        drawScreenText(ctx, `${Math.round(shares[i] * 100)}%`, X(p), base + 36, { color: CANDIDATE[i], align: 'center', font: SMALL_FONT });
      });
    },
    [positions, density, med, shares]
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const { left, right } = plot.current;
    let best = -1;
    let bd = 24;
    positions.forEach((p, i) => {
      const d = Math.abs(left + p * (right - left) - px);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best < 0) return;
    dragging.current = best;
    setRunning(false);
    anim.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragging.current < 0) return;
    const [px] = pointerPos(e);
    const { left, right } = plot.current;
    const v = clamp((px - left) / (right - left), 0, 1);
    setPositions((ps) => ps.map((p, i) => (i === dragging.current ? v : p)));
  };

  const converged = positions.length === 2 && Math.abs(positions[0] - med) < 0.02 && Math.abs(positions[1] - med) < 0.02;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="block w-full cursor-ew-resize touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Candidates on a left-right line at ${positions.map((p, i) => `${letter(i)} ${Math.round(p * 100)}`).join(', ')}; median voter at ${Math.round(med * 100)}. Arrow keys move candidate A.`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (dragging.current = -1)}
        onPointerCancel={() => (dragging.current = -1)}
        onKeyDown={(e) => {
          const d = e.key === 'ArrowLeft' ? -0.01 : e.key === 'ArrowRight' ? 0.01 : 0;
          if (!d) return;
          e.preventDefault();
          setPositions((ps) => ps.map((p, i) => (i === 0 ? clamp(p + d, 0, 1) : p)));
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          {positions.map((p, i) => (
            <DemoStat key={i} value={`${Math.round(shares[i] * 100)}%`} label={`${letter(i)}’s vote share`} tone={CANDIDATE_TONE[i]} />
          ))}
          {positions.length === 2 && <DemoStat value={moves} label="moves so far" />}
        </div>
        <DemoCallout tone={positions.length === 3 ? 'rose' : 'indigo'}>
          {positions.length === 3
            ? 'With three candidates there is no resting place: whoever is squeezed in the middle jumps outside a rival, which squeezes someone else. The candidates chase each other forever.'
            : converged
              ? 'Both candidates have ended up at the median voter, almost indistinguishable. Neither can gain by moving: step away and the other takes the larger side.'
              : 'Each candidate moves right next to its rival, on the side with more voters. Run the race and watch them close in on the median voter, wherever the voters are.'}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Where the voters are" options={SHAPES} value={shape} onValueChange={setShape} />
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run the race'}
          </ActionButton>
          <ActionButton onClick={() => { setRunning(false); anim.current = null; setPositions(positions.length === 2 ? [0.15, 0.85] : [0.15, 0.5, 0.85]); setMoves(0); setTurn(0); }}>
            Reset
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              anim.current = null;
              setPositions(positions.length === 2 ? [0.15, 0.5, 0.85] : [0.15, 0.85]);
              setTurn(0);
              setMoves(0);
            }}
          >
            {positions.length === 2 ? 'Add a third candidate' : 'Back to two'}
          </ActionButton>
        </div>
        <DemoNote>
          Drag a candidate along the line to place it by hand. Each move is a best response: the position that maximises the mover’s vote share
          with everyone else held fixed. Voters always turn out and vote for the nearest candidate.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
