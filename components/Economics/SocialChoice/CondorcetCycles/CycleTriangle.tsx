'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { condorcetWinner, majorityCycle, makeProfile, pairwiseMatrix, permutations, seededRandom } from '@/lib/economics/social-choice/profiles';
import { CANDIDATE, SMALL_FONT, drawCandidate, letter } from '../shared/palette';
import { CandidateChip } from '../shared/Chips';
import { ProfileEditor } from '../shared/ProfileEditor';

/**
 * Rock, paper, scissors at the ballot box. Each of the six possible
 * rankings of A, B and C has a group of voters; arrows point from the
 * winner of each head-to-head contest to the loser, thicker for bigger
 * majorities, with sparks flowing along them. When the arrows chase each
 * other round the triangle there is no Condorcet winner.
 */

const HEIGHT = 380;
const RANKINGS = permutations(3);
const PRESETS: { name: string; counts: number[] }[] = [
  // orders: ABC, ACB, BAC, BCA, CAB, CBA
  { name: 'Condorcet’s paradox', counts: [1, 0, 0, 1, 1, 0] },
  { name: 'A clear winner', counts: [4, 2, 1, 2, 0, 1] },
  { name: 'Many voters, still a cycle', counts: [23, 0, 0, 17, 10, 0] },
];

export function CycleTriangle() {
  const [counts, setCounts] = useState<number[]>(PRESETS[0].counts);
  const seed = useRef(1);
  const timeRef = useRef(0);
  const profile = useMemo(() => makeProfile(3, RANKINGS.map((r, i) => [r, counts[i]] as const)), [counts]);
  const M = useMemo(() => pairwiseMatrix(profile), [profile]);
  const winner = condorcetWinner(M);
  const cycle = majorityCycle(M);
  const n = counts.reduce((a, b) => a + b, 0);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      const t = timeRef.current;
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2 + 12;
      const R = Math.min(width * 0.36, height * 0.38);
      const nodes = [0, 1, 2].map((i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as const;
      });
      // a slow halo turning round the triangle when there is a cycle
      if (cycle) {
        ctx.save();
        const g = ctx.createConicGradient(t * 0.8, cx, cy);
        g.addColorStop(0, 'rgba(244, 63, 94, 0.0)');
        g.addColorStop(0.15, 'rgba(244, 63, 94, 0.22)');
        g.addColorStop(0.3, 'rgba(244, 63, 94, 0.0)');
        g.addColorStop(1, 'rgba(244, 63, 94, 0.0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, R + 36, 0, 2 * Math.PI);
        ctx.arc(cx, cy, R - 36, 0, 2 * Math.PI, true);
        ctx.fill();
        ctx.restore();
      }
      for (const [a, b] of [[0, 1], [1, 2], [0, 2]] as const) {
        const margin = M[a][b] - M[b][a];
        const [x0, y0] = nodes[a];
        const [x1, y1] = nodes[b];
        if (n === 0 || margin === 0) {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
          ctx.setLineDash([]);
          if (n) drawScreenText(ctx, `tie ${M[a][b]}–${M[b][a]}`, (x0 + x1) / 2, (y0 + y1) / 2, { color: ECON.muted, align: 'center', baseline: 'middle', font: SMALL_FONT });
          continue;
        }
        const [w, l] = margin > 0 ? [a, b] : [b, a];
        const [wx, wy] = nodes[w];
        const [lx, ly] = nodes[l];
        const len = Math.hypot(lx - wx, ly - wy);
        const ux = (lx - wx) / len;
        const uy = (ly - wy) / len;
        const sx = wx + ux * 26;
        const sy = wy + uy * 26;
        const ex = lx - ux * 30;
        const ey = ly - uy * 30;
        const share = Math.abs(margin) / n;
        const lw = 2 + 9 * share;
        ctx.strokeStyle = CANDIDATE[w];
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex - ux * 8, ey - uy * 8);
        ctx.stroke();
        ctx.globalAlpha = 1;
        // arrowhead
        const h = 10 + lw;
        ctx.fillStyle = CANDIDATE[w];
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - ux * h - uy * h * 0.55, ey - uy * h + ux * h * 0.55);
        ctx.lineTo(ex - ux * h + uy * h * 0.55, ey - uy * h - ux * h * 0.55);
        ctx.closePath();
        ctx.fill();
        // sparks flowing from winner to loser, faster for bigger majorities
        const k = 5;
        ctx.save();
        ctx.shadowColor = CANDIDATE[w];
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#f8fafc';
        for (let j = 0; j < k; j++) {
          const f = (t * (0.25 + share * 0.9) + j / k) % 1;
          const px = sx + (ex - sx) * f;
          const py = sy + (ey - sy) * f;
          ctx.globalAlpha = Math.sin(Math.PI * f) * 0.9;
          ctx.beginPath();
          ctx.arc(px, py, 2.2 + share * 2, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.restore();
        // label on the outside of the edge
        const mx = (wx + lx) / 2;
        const my = (wy + ly) / 2;
        const ox = mx - cx;
        const oy = my - cy;
        const ol = Math.hypot(ox, oy) || 1;
        drawScreenText(ctx, `${letter(w)} beats ${letter(l)}  ${M[w][l]}–${M[l][w]}`, mx + (ox / ol) * 26, my + (oy / ol) * 26, {
          color: CANDIDATE[w],
          align: 'center',
          baseline: 'middle',
          font: '12px ui-sans-serif, system-ui, sans-serif',
        });
      }
      nodes.forEach(([x, y], i) => {
        if (winner === i) {
          ctx.save();
          ctx.shadowColor = CANDIDATE[i];
          ctx.shadowBlur = 30 + 8 * Math.sin(t * 3);
          ctx.strokeStyle = CANDIDATE[i];
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 30, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.restore();
        }
        drawCandidate(ctx, x, y, i, { r: 20, selected: winner === i });
      });
      const headline = n === 0 ? 'Add some voters' : winner !== null ? `${letter(winner)} beats both rivals` : cycle ? `${cycle.map(letter).join(' → ')} → ${letter(cycle[0])}` : 'No Condorcet winner (ties)';
      drawScreenText(ctx, headline, cx, cy, { color: cycle ? '#fda4af' : winner !== null ? CANDIDATE[winner] : ECON.muted, align: 'center', baseline: 'middle', font: '600 15px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, 'arrows point from winner to loser', 10, height - 20, { color: ECON.muted, font: SMALL_FONT });
    },
    [M, winner, cycle, n]
  );

  useAnimationFrame((dt) => {
    timeRef.current += dt;
    redraw();
  }, true);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Majority contests between A, B and C. ${winner !== null ? `${letter(winner)} is the Condorcet winner.` : cycle ? `Majority cycle ${cycle.map(letter).join(' beats ')} beats ${letter(cycle[0])}.` : 'No Condorcet winner.'}`}
      />
      <DemoControls>
        <ProfileEditor rankings={RANKINGS} counts={counts} onChange={setCounts} />
        <DemoCallout tone={cycle ? 'rose' : 'indigo'}>
          {n === 0 ? (
            <>No voters yet. Add some with the + buttons.</>
          ) : cycle ? (
            <>
              Every voter has a perfectly sensible ranking, yet the majority prefers{' '}
              {cycle.map((c, i) => (
                <span key={i}>
                  <CandidateChip c={c} className="mx-0.5 h-5 w-5 align-middle text-[10px]" />
                  {' to '}
                </span>
              ))}
              <CandidateChip c={cycle[0]} className="mx-0.5 h-5 w-5 align-middle text-[10px]" />. Whoever is elected, a majority would rather have
              someone else.
            </>
          ) : winner !== null ? (
            <>
              <CandidateChip c={winner} className="mr-1 h-5 w-5 align-middle text-[10px]" /> wins every head-to-head contest: the Condorcet winner. Try
              shifting a few voters to break its run.
            </>
          ) : (
            <>Some contests are tied, so no candidate beats both others outright.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => setCounts(p.counts)}>
              {p.name}
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              const rand = seededRandom(seed.current++ * 7919);
              setCounts(RANKINGS.map(() => Math.floor(rand() * 8)));
            }}
          >
            Random voters
          </ActionButton>
        </div>
        <DemoNote>{n} voters. Each card is one ranking of the three candidates, best first; use the buttons to change how many voters hold it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
