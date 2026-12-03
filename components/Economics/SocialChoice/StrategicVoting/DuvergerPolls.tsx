'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, makeView, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { gaussian, seededRandom } from '@/lib/economics/social-choice/profiles';
import { sincereVotes, strategicRound, tallyVotes } from '@/lib/economics/social-choice/manipulation';
import type { Point } from '@/lib/economics/social-choice/spatial';
import { CANDIDATE, CANDIDATE_TONE, SMALL_FONT, TINY_FONT, drawCandidate, letter, rgba, useDragPoints } from '../shared/palette';

/**
 * Duverger's law in motion. Six hundred voters on an issue map start by
 * voting for their nearest candidate under plurality. After each poll some
 * of them abandon a candidate who is not in the top two for whichever
 * front-runner they prefer. Round by round the third party's support
 * drains away, until the race is between two.
 */

const HEIGHT = 420;
const ROUND_SECONDS = 0.7;
const MAX_ROUNDS = 30;
const VOTERS: Point[] = (() => {
  const rand = seededRandom(1812);
  return Array.from({ length: 600 }, () => [gaussian(rand) * 0.42, gaussian(rand) * 0.36] as Point);
})();
const START: Point[] = [[-0.45, -0.12], [0.42, -0.08], [0.02, 0.42]];

export function DuvergerPolls() {
  const [candidates, setCandidates] = useState<Point[]>(START);
  const [rate, setRate] = useState(0.25);
  const [history, setHistory] = useState<number[][]>(() => [sincereVotes(VOTERS, START)]);
  const [running, setRunning] = useState(false);
  const rand = useRef(seededRandom(7));
  const viewRef = useRef<PlotView | null>(null);
  const m = candidates.length;
  const votes = history[history.length - 1];
  const tallies = tallyVotes(votes, m);
  const shares = useMemo(() => history.map((v) => tallyVotes(v, m).map((t) => t / v.length)), [history, m]);

  useEffect(() => {
    if (!running) return;
    if (history.length > MAX_ROUNDS) {
      setRunning(false);
      return;
    }
    const id = setTimeout(() => {
      const next = strategicRound(VOTERS, candidates, votes, rate, rand.current);
      if (next.every((v, i) => v === votes[i]) && history.length > 3) setRunning(false);
      setHistory((h) => [...h, next]);
    }, ROUND_SECONDS * 1000);
    return () => clearTimeout(id);
  }, [running, history, candidates, votes, rate]);

  const drag = useDragPoints({
    points: candidates,
    toScreen: (x, y) => (viewRef.current ? [viewRef.current.sx(x), viewRef.current.sy(y)] : null),
    toWorld: (px, py) => (viewRef.current ? [viewRef.current.wx(px), viewRef.current.wy(py)] : null),
    onMove: (i, x, y) => {
      const next = candidates.map((c, k) => (k === i ? ([clamp(x, -1.1, 1.1), clamp(y, -0.95, 0.95)] as Point) : c));
      setCandidates(next);
      setRunning(false);
      setHistory([sincereVotes(VOTERS, next)]);
    },
  });

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 640;
      const mapW = wide ? width * 0.55 : width;
      const mapH = wide ? height : height * 0.62;
      const view = makeView({ xMin: -1.15, xMax: 1.15, yMin: -1, yMax: 1 }, mapW, mapH, { equal: true });
      viewRef.current = view;
      for (let i = 0; i < VOTERS.length; i++) {
        const [x, y] = VOTERS[i];
        const v = votes[i];
        const sincere = history[0][i];
        ctx.fillStyle = CANDIDATE[v];
        ctx.globalAlpha = v === sincere ? 0.85 : 1;
        ctx.beginPath();
        ctx.arc(view.sx(x), view.sy(y), v === sincere ? 2.4 : 3.2, 0, 2 * Math.PI);
        ctx.fill();
        if (v !== sincere) {
          // a ring in the colour of the abandoned favourite
          ctx.strokeStyle = rgba(sincere, 0.9);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      candidates.forEach(([x, y], i) => drawCandidate(ctx, view.sx(x), view.sy(y), i, { r: 13, selected: drag.selected === i }));
      drawScreenText(ctx, 'ringed dots have deserted their favourite', 10, 8, { color: ECON.muted, font: SMALL_FONT });
      // stacked shares over the rounds
      const left = wide ? mapW + 24 : 36;
      const right = width - 14;
      const top = wide ? 36 : mapH + 26;
      const bottom = height - 26;
      const rounds = Math.max(10, history.length - 1);
      const X = (r: number) => left + (r / rounds) * (right - left);
      const Y = (s: number) => bottom - s * (bottom - top);
      for (let c = m - 1; c >= 0; c--) {
        ctx.fillStyle = rgba(c, 0.8);
        ctx.beginPath();
        shares.forEach((s, r) => {
          const below = s.slice(0, c).reduce((a, b) => a + b, 0);
          const y = Y(below + s[c]);
          if (r) ctx.lineTo(X(r), y);
          else ctx.moveTo(X(r), y);
        });
        for (let r = shares.length - 1; r >= 0; r--) ctx.lineTo(X(r), Y(shares[r].slice(0, c).reduce((a, b) => a + b, 0)));
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(left, Y(0.5));
      ctx.lineTo(right, Y(0.5));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'vote shares, poll by poll', left, top - 18, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, 'poll', right, bottom + 6, { color: ECON.muted, align: 'right', font: TINY_FONT });
      drawScreenText(ctx, '0', left, bottom + 6, { color: ECON.muted, align: 'center', font: TINY_FONT });
      drawScreenText(ctx, String(rounds), right - 24, bottom + 6, { color: ECON.muted, align: 'center', font: TINY_FONT });
      drawScreenText(ctx, '50%', left - 4, Y(0.5), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
    },
    [candidates, votes, history, shares, drag.selected]
  );

  const order = tallies.map((_, i) => i).sort((a, b) => tallies[b] - tallies[a]);
  const third = order[2];
  const firstShares = tallyVotes(history[0], m).map((t) => t / VOTERS.length);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="block w-full cursor-grab touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Plurality polls among ${VOTERS.length} voters: ${candidates.map((_, i) => `${letter(i)} ${Math.round((100 * tallies[i]) / VOTERS.length)} percent`).join(', ')} after ${history.length - 1} polls. Number keys pick a candidate, arrow keys move it.`}
        {...drag.handlers}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          {candidates.map((_, i) => (
            <DemoStat key={i} value={`${Math.round((100 * tallies[i]) / VOTERS.length)}%`} label={`${letter(i)} (honest ${Math.round(firstShares[i] * 100)}%)`} tone={CANDIDATE_TONE[i]} />
          ))}
        </div>
        <DemoCallout>
          {history.length === 1
            ? 'Everyone is voting honestly for their nearest candidate. Run the polls and let voters react to who seems to be ahead.'
            : `After ${history.length - 1} polls, ${letter(third)} has fallen from ${Math.round(firstShares[third] * 100)}% to ${Math.round((100 * tallies[third]) / VOTERS.length)}%. Its supporters have not changed their minds; they have stopped wasting their votes. Under plurality, the race tends to settle into two serious candidates.`}
        </DemoCallout>
        <div className="flex flex-wrap items-end gap-3">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={history.length > MAX_ROUNDS}>
            {running ? 'Pause the polls' : 'Run the polls'}
          </ActionButton>
          <ActionButton onClick={() => { setRunning(false); setHistory([sincereVotes(VOTERS, candidates)]); }}>Back to honest votes</ActionButton>
          <ActionButton onClick={() => { setRunning(false); setCandidates(START); setHistory([sincereVotes(VOTERS, START)]); }}>Reset</ActionButton>
          <LabeledSlider className="min-w-48 flex-1" label="Share of voters reacting to each poll" value={rate} displayValue={`${Math.round(rate * 100)}%`} min={0.05} max={0.6} step={0.05} onValueChange={setRate} />
        </div>
        <DemoNote>
          After each poll, each voter whose favourite is not in the top two switches, with the chance shown, to whichever of the top two is
          nearer. Drag a candidate to start again from honest votes. Which two survive depends on the first poll.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
