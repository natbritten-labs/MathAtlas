'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { agendaVote, makeProfile, pairwiseMatrix, permutations } from '@/lib/economics/social-choice/profiles';
import { CANDIDATE, SMALL_FONT, drawCandidate, letter } from '../shared/palette';
import { CandidateChip, RankingChips } from '../shared/Chips';

/**
 * Whoever sets the agenda picks the winner. Three voters hold the rankings
 * below, and the majority relation runs in a loop through all four
 * candidates. Candidates face
 * off in the order of the agenda, winner staying on. Choose the order and
 * any candidate can win, including D, whom every voter ranks below C.
 */

const HEIGHT = 340;
const VOTERS = [
  [0, 1, 2, 3],
  [1, 2, 3, 0],
  [2, 3, 0, 1],
];
const PROFILE = makeProfile(4, VOTERS.map((r) => [r, 1] as const));
const M = pairwiseMatrix(PROFILE);
const STEP_SECONDS = 1.1;

function agendaFor(target: number): number[] {
  return permutations(4).find((o) => agendaVote(M, o).winner === target)!;
}

export function AgendaControl() {
  const [agenda, setAgenda] = useState<number[]>([0, 1, 2, 3]);
  const [shown, setShown] = useState(3);
  const [running, setRunning] = useState(false);
  const timeRef = useRef(0);

  const complete = agenda.length === 4;
  const result = useMemo(() => (complete ? agendaVote(M, agenda) : null), [agenda, complete]);
  const champ = result ? (shown === 0 ? agenda[0] : result.survivors[shown - 1]) : null;
  const facing = result && shown < 3 ? agenda[shown + 1] : null;
  const out = new Set<number>();
  if (result) for (let i = 0; i <= shown; i++) if (agenda[i] !== champ) out.add(agenda[i]);

  useEffect(() => {
    if (!running) return;
    if (shown >= 3) {
      setRunning(false);
      return;
    }
    const id = setTimeout(() => setShown((s) => s + 1), STEP_SECONDS * 1000);
    return () => clearTimeout(id);
  }, [running, shown]);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      const t = timeRef.current;
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const R = Math.min(width * 0.3, height * 0.36);
      const nodes = [0, 1, 2, 3].map((i) => {
        const a = -Math.PI * 0.75 + (i * Math.PI) / 2;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as const;
      });
      for (let a = 0; a < 4; a++)
        for (let b = a + 1; b < 4; b++) {
          const [w, l] = M[a][b] > M[b][a] ? [a, b] : [b, a];
          const active = champ !== null && facing !== null && ((w === champ && l === facing) || (l === champ && w === facing));
          const [wx, wy] = nodes[w];
          const [lx, ly] = nodes[l];
          const len = Math.hypot(lx - wx, ly - wy);
          const ux = (lx - wx) / len;
          const uy = (ly - wy) / len;
          const sx = wx + ux * 26;
          const sy = wy + uy * 26;
          const ex = lx - ux * 28;
          const ey = ly - uy * 28;
          ctx.globalAlpha = active ? 1 : 0.4;
          ctx.strokeStyle = CANDIDATE[w];
          ctx.lineWidth = active ? 4 : 2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex - ux * 8, ey - uy * 8);
          ctx.stroke();
          ctx.fillStyle = CANDIDATE[w];
          const h = active ? 14 : 10;
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(ex - ux * h - uy * h * 0.55, ey - uy * h + ux * h * 0.55);
          ctx.lineTo(ex - ux * h + uy * h * 0.55, ey - uy * h - ux * h * 0.55);
          ctx.closePath();
          ctx.fill();
          if (active) {
            ctx.save();
            ctx.shadowColor = CANDIDATE[w];
            ctx.shadowBlur = 12;
            ctx.fillStyle = '#f8fafc';
            for (let j = 0; j < 4; j++) {
              const f = (t * 0.9 + j / 4) % 1;
              ctx.globalAlpha = Math.sin(Math.PI * f);
              ctx.beginPath();
              ctx.arc(sx + (ex - sx) * f, sy + (ey - sy) * f, 3, 0, 2 * Math.PI);
              ctx.fill();
            }
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        }
      nodes.forEach(([x, y], i) => {
        const isChamp = champ === i;
        if (isChamp) {
          ctx.save();
          ctx.shadowColor = CANDIDATE[i];
          ctx.shadowBlur = 26 + 6 * Math.sin(t * 4);
          ctx.strokeStyle = CANDIDATE[i];
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 29, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.restore();
        }
        drawCandidate(ctx, x, y, i, { r: 20, selected: isChamp, dim: out.has(i) });
      });
      // the Pareto relation: everyone prefers C to D
      const [c0, c1] = [nodes[2], nodes[3]];
      drawScreenText(ctx, 'all 3 voters prefer C to D', (c0[0] + c1[0]) / 2, Math.max(c0[1], c1[1]) + 34, { color: ECON.muted, align: 'center', font: SMALL_FONT });
      drawScreenText(ctx, 'arrows point from the majority’s choice', 10, 10, { color: ECON.muted, font: SMALL_FONT });
    },
    [agenda, shown, champ, facing]
  );

  useAnimationFrame((dt) => {
    timeRef.current += dt;
    redraw();
  }, true);

  const start = (next: number[]) => {
    setAgenda(next);
    setShown(0);
    setRunning(true);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Majority arrows among four candidates forming a cycle. ${result && shown === 3 ? `With agenda ${agenda.map(letter).join(', ')}, ${letter(result.winner)} wins.` : ''}`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          {VOTERS.map((r, i) => (
            <span key={i} className="inline-flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Voter {i + 1}</span>
              <RankingChips ranking={r} />
            </span>
          ))}
        </div>
        <div className="space-y-2 rounded-lg border p-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Agenda:</span>
            {[0, 1, 2, 3].map((k) => (
              <span key={k} className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-dashed">
                {agenda[k] !== undefined ? <CandidateChip c={agenda[k]} /> : null}
              </span>
            ))}
            <span className="ml-2 text-xs text-muted-foreground">{complete ? '' : 'click candidates in order:'}</span>
            {!complete &&
              [0, 1, 2, 3]
                .filter((c) => !agenda.includes(c))
                .map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => {
                      const next = [...agenda, c];
                      if (next.length === 4) start(next);
                      else setAgenda(next);
                    }}
                    aria-label={`Add ${letter(c)} to the agenda`}
                  >
                    <CandidateChip c={c} />
                  </button>
                ))}
          </div>
          {result && (
            <ol className="space-y-1 text-sm">
              {[0, 1, 2].map((k) => {
                const holder = k === 0 ? agenda[0] : result.survivors[k - 1];
                const challenger = agenda[k + 1];
                const w = result.survivors[k];
                return (
                  <li key={k} className={k < shown ? 'flex items-center gap-2' : 'flex items-center gap-2 opacity-30'}>
                    <span className="w-14 text-xs text-muted-foreground">Vote {k + 1}</span>
                    <CandidateChip c={holder} /> <span className="text-xs">vs</span> <CandidateChip c={challenger} />
                    {k < shown && (
                      <span className="text-xs text-muted-foreground">
                        → <span style={{ color: CANDIDATE[w] }}>{letter(w)}</span> wins {M[w][w === holder ? challenger : holder]}–
                        {M[w === holder ? challenger : holder][w]}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        <DemoCallout tone={result && shown === 3 && result.winner === 3 ? 'rose' : 'indigo'}>
          {!complete ? (
            <>Pick the order in which the candidates come up for a vote.</>
          ) : shown < 3 ? (
            <>Voting in progress: the winner of each vote stays on to face the next candidate.</>
          ) : result!.winner === 3 ? (
            <>
              <CandidateChip c={3} className="mr-1 h-5 w-5 align-middle text-[10px]" /> wins, even though every single voter prefers{' '}
              <CandidateChip c={2} className="mx-1 h-5 w-5 align-middle text-[10px]" /> to it. C was knocked out before D ever had to face it.
            </>
          ) : (
            <>
              <CandidateChip c={result!.winner} className="mr-1 h-5 w-5 align-middle text-[10px]" /> wins with this agenda. Each vote was an honest
              majority decision; only the order changed. Try asking for a different winner.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3].map((c) => (
            <ActionButton key={c} tone={(['amber', 'cyan', 'rose', 'emerald'] as const)[c]} primary={c === 3} onClick={() => start(agendaFor(c))}>
              Make {letter(c)} win
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              setAgenda([]);
              setShown(0);
              setRunning(false);
            }}
          >
            Clear the agenda
          </ActionButton>
        </div>
        <DemoNote>
          The majority prefers A to B, B to C, C to D and D to A; C beats A and B beats D too. With no Condorcet winner, the last candidate on
          the agenda has the edge, since it only has to beat whoever survives.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
