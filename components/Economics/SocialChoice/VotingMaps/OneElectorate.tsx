'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { pairwiseMatrix } from '@/lib/economics/social-choice/profiles';
import {
  RULE_NAMES,
  approvalWinner,
  bordaScores,
  bordaWinner,
  condorcetRuleWinner,
  copelandScores,
  firstChoices,
  irvRounds,
  pluralityWinner,
  runoffFinalists,
  runoffWinner,
  type RuleId,
} from '@/lib/economics/social-choice/rules';
import { electorate, rankByDistance, type Point } from '@/lib/economics/social-choice/spatial';
import { CANDIDATE, SMALL_FONT, letter, useDragPoints } from '../shared/palette';
import { CandidateChip, TallyBars } from '../shared/Chips';
import { OFFSETS, clearMap, drawCandidates, squareView } from './yee';

/**
 * One electorate, counted six ways. The white ring is the centre of a
 * blob of voters, each dot coloured by its first choice. Drag the ring or
 * the candidates and read off how every rule counts the very same
 * ballots: tallies, runoff rounds, Borda points, approvals and the
 * head-to-head table.
 */

const HEIGHT = 420;
const START: Point[] = [[-0.45, 0.05], [0.12, 0.3], [0.2, -0.28], [0.55, 0.05]];
/** where plurality, the runoffs and the Condorcet rule all part ways */
const CENTER: Point = [-0.05, 0];

export function OneElectorate() {
  const [candidates, setCandidates] = useState<Point[]>(START);
  const [center, setCenter] = useState<Point>(CENTER);
  const [sigma, setSigma] = useState(0.35);
  const viewRef = useRef<PlotView | null>(null);

  const e = useMemo(() => electorate(candidates, center[0], center[1], OFFSETS, sigma), [candidates, center, sigma]);
  const m = candidates.length;
  const n = OFFSETS.length;
  const first = firstChoices(e.profile);
  const M = pairwiseMatrix(e.profile);
  const borda = bordaScores(e.profile);
  const irv = irvRounds(e.profile);
  const finalists = runoffFinalists(e.profile);
  const winners: Record<RuleId, number> = {
    plurality: pluralityWinner(e.profile),
    runoff: runoffWinner(e.profile),
    irv: irv.winner,
    borda: bordaWinner(e.profile),
    approval: approvalWinner(e.approvals),
    condorcet: condorcetRuleWinner(e.profile),
  };
  const distinct = new Set(Object.values(winners)).size;
  const cope = copelandScores(M);

  const points = useMemo(() => [...candidates, center], [candidates, center]);
  const drag = useDragPoints({
    points,
    toScreen: (x, y) => (viewRef.current ? [viewRef.current.sx(x), viewRef.current.sy(y)] : null),
    toWorld: (px, py) => (viewRef.current ? [viewRef.current.wx(px), viewRef.current.wy(py)] : null),
    onMove: (i, x, y) => {
      const p: Point = [clamp(x, -0.98, 0.98), clamp(y, -0.98, 0.98)];
      if (i === m) setCenter(p);
      else setCandidates((cs) => cs.map((c, k) => (k === i ? p : c)));
    },
  });

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clearMap(ctx, width, height);
      const view = squareView(width, height);
      viewRef.current = view;
      const x0 = view.sx(-1);
      const y0 = view.sy(1);
      const size = view.sx(1) - x0;
      ctx.fillStyle = '#0f0f26';
      ctx.fillRect(x0, y0, size, size);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.beginPath();
      for (let k = -0.75; k < 1; k += 0.25) {
        ctx.moveTo(view.sx(k), y0);
        ctx.lineTo(view.sx(k), y0 + size);
        ctx.moveTo(x0, view.sy(k));
        ctx.lineTo(x0 + size, view.sy(k));
      }
      ctx.stroke();
      // voters coloured by first choice
      for (const [vx, vy] of e.voters) {
        const top = rankByDistance(candidates, vx, vy)[0];
        ctx.fillStyle = CANDIDATE[top];
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(view.sx(vx), view.sy(vy), 2.6, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const cx = view.sx(center[0]);
      const cy = view.sy(center[1]);
      ctx.save();
      ctx.shadowColor = '#f8fafc';
      ctx.shadowBlur = drag.selected === m ? 16 : 8;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = drag.selected === m ? 3 : 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      drawCandidates(ctx, view, candidates, drag.selected < m ? drag.selected : -1, 12);
      drawScreenText(ctx, 'drag the white ring (the electorate) or any candidate', width / 2, height - 12, { color: ECON.muted, align: 'center', baseline: 'bottom', font: SMALL_FONT });
    },
    [e, candidates, center, drag.selected]
  );

  const card = (rule: RuleId, body: ReactNode) => (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{RULE_NAMES[rule]}</span>
        <CandidateChip c={winners[rule]} />
      </div>
      {body}
    </div>
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="block w-full cursor-grab touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`An electorate of ${n} voters and ${m} candidates. Number keys 1 to ${m} pick a candidate, ${m + 1} picks the electorate; arrow keys move it.`}
        {...drag.handlers}
      />
      <DemoControls>
        <DemoCallout tone={distinct >= 3 ? 'rose' : 'indigo'}>
          {distinct === 1 ? (
            <>
              Every rule agrees on <CandidateChip c={winners.plurality} className="mx-1 h-5 w-5 align-middle text-[10px]" />. Move the electorate
              toward a border between candidates to find disagreement.
            </>
          ) : (
            <>
              The same {n} ballots produce <strong>{distinct} different winners</strong> depending on how they are counted.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {card('plurality', <TallyBars values={first} max={n} highlight={winners.plurality} />)}
          {card(
            'runoff',
            <div className="space-y-2">
              <TallyBars values={first} max={n} struck={(c) => !finalists.includes(c)} />
              <p className="text-xs text-muted-foreground">
                Final: {letter(finalists[0])} {Math.round(M[finalists[0]][finalists[1]])} – {Math.round(M[finalists[1]][finalists[0]])} {letter(finalists[1])}
              </p>
            </div>
          )}
          {card(
            'irv',
            <div className="space-y-1">
              {irv.rounds.map((r, k) => (
                <div key={k} className="flex items-center gap-2 text-xs">
                  <span className="w-12 text-muted-foreground">Round {k + 1}</span>
                  <div className="flex h-3 flex-1 overflow-hidden rounded">
                    {r.tallies.map((t, c) => (t > 0 ? <div key={c} style={{ width: `${(100 * t) / n}%`, backgroundColor: CANDIDATE[c] }} title={`${letter(c)} ${t}`} /> : null))}
                  </div>
                  <span className="w-16 text-right text-muted-foreground">{r.eliminated >= 0 ? `drop ${letter(r.eliminated)}` : 'majority'}</span>
                </div>
              ))}
            </div>
          )}
          {card('borda', <TallyBars values={borda} max={n * (m - 1)} highlight={winners.borda} />)}
          {card('approval', <TallyBars values={e.approvals} max={n} highlight={winners.approval} />)}
          {card(
            'condorcet',
            <table className="w-full text-center text-xs tabular-nums">
              <thead>
                <tr>
                  <th className="text-left font-normal text-muted-foreground">beats →</th>
                  {candidates.map((_, b) => (
                    <th key={b} className="font-semibold" style={{ color: CANDIDATE[b] }}>
                      {letter(b)}
                    </th>
                  ))}
                  <th className="font-normal text-muted-foreground">wins</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((_, a) => (
                  <tr key={a}>
                    <td className="text-left font-semibold" style={{ color: CANDIDATE[a] }}>
                      {letter(a)}
                    </td>
                    {candidates.map((__, b) => (
                      <td key={b} className={a === b ? 'text-muted-foreground' : M[a][b] > M[b][a] ? 'font-semibold text-foreground' : 'text-muted-foreground'}>
                        {a === b ? '·' : Math.round(M[a][b])}
                      </td>
                    ))}
                    <td>{cope[a]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-48 flex-1" label="Spread of the electorate" value={sigma} displayValue={sigma.toFixed(2)} min={0.12} max={0.6} step={0.02} onValueChange={setSigma} />
          <ActionButton onClick={() => { setCandidates(START); setCenter(CENTER); }}>Reset</ActionButton>
        </div>
        <DemoNote>
          Borda gives {m - 1} points for a first place down to 0 for last. The table counts voters preferring the row candidate to the column
          candidate; a Condorcet winner wins every column.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
