'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, pointerPos, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { RULE_NAMES, type RuleId } from '@/lib/economics/social-choice/rules';
import { makeYeeEvaluator, type Point } from '@/lib/economics/social-choice/spatial';
import { CANDIDATE, SMALL_FONT, letter, useDragPoints } from '../shared/palette';
import { CandidateChip } from '../shared/Chips';
import { LAYOUTS, OFFSETS, clearMap, drawCandidates, drawYee, squareView, useYeeMaps } from './yee';

/**
 * One voting rule as a map. Drag the candidates around the issue square;
 * every point is coloured by who would win if the electorate were a blob
 * of voters centred there. Hover (or tap) to see that blob. Under the
 * Condorcet rule the map is the candidates' neighbourhoods; under
 * plurality, two similar candidates split their vote and hand territory
 * to a rival.
 */

const HEIGHT = 480;
const RULES: RuleId[] = ['plurality', 'runoff', 'irv', 'borda', 'approval', 'condorcet'];

export function YeeMap() {
  const [rule, setRule] = useState<RuleId>('plurality');
  const [candidates, setCandidates] = useState<Point[]>(LAYOUTS[1].candidates);
  const [sigma, setSigma] = useState(0.35);
  const [diff, setDiff] = useState(false);
  const [probe, setProbe] = useState<Point | null>([0.05, -0.15]);
  const viewRef = useRef<PlotView | null>(null);
  const rules = useMemo(() => [rule], [rule]);

  const job = useYeeMaps(candidates, rules, sigma, 200, () => redraw());

  const probeWinner = useMemo(() => {
    if (!probe) return null;
    const ev = makeYeeEvaluator(candidates, OFFSETS, sigma);
    ev.tally(probe[0], probe[1]);
    return ev.winner(rule);
  }, [probe, candidates, sigma, rule]);

  const drag = useDragPoints({
    points: candidates,
    toScreen: (x, y) => (viewRef.current ? [viewRef.current.sx(x), viewRef.current.sy(y)] : null),
    toWorld: (px, py) => (viewRef.current ? [viewRef.current.wx(px), viewRef.current.wy(py)] : null),
    onMove: (i, x, y) => setCandidates((cs) => cs.map((c, k) => (k === i ? [clamp(x, -0.98, 0.98), clamp(y, -0.98, 0.98)] : c))),
  });

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      clearMap(ctx, width, height);
      const view = squareView(width, height);
      viewRef.current = view;
      drawYee(ctx, view, job.current, 0, diff);
      if (probe && probeWinner !== null && drag.dragging < 0) {
        const px = view.sx(probe[0]);
        const py = view.sy(probe[1]);
        const r = sigma * view.scaleX;
        ctx.save();
        ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
        for (const [ox, oy] of OFFSETS) {
          ctx.globalAlpha = 0.5;
          ctx.beginPath();
          ctx.arc(px + ox * r, py - oy * r, 1.3, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#f8fafc';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(px, py, 2 * r, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, `${letter(probeWinner)} wins here`, px, py - 2 * r - 6, { color: CANDIDATE[probeWinner], align: 'center', baseline: 'bottom', font: '600 12px ui-sans-serif, system-ui, sans-serif' });
        ctx.restore();
      }
      drawCandidates(ctx, view, candidates, drag.selected, 12);
      const done = job.current?.finished;
      drawScreenText(ctx, done ? RULE_NAMES[rule] : `${RULE_NAMES[rule]} · refining…`, view.sx(-1) + 8, view.sy(1) + 8, { color: ECON.text, font: '600 12px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, 'drag candidates · hover or tap to place an electorate', width / 2, height - 14, { color: ECON.muted, align: 'center', baseline: 'bottom', font: SMALL_FONT });
    },
    [candidates, rule, sigma, probe, probeWinner, drag.selected, drag.dragging, diff]
  );

  const setLayout = (id: string) => setCandidates(LAYOUTS.find((l) => l.id === id)!.candidates);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="block w-full cursor-grab touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Yee diagram for ${RULE_NAMES[rule]} with candidates ${candidates.map((_, i) => letter(i)).join(', ')}. Use number keys to pick a candidate and arrow keys to move it.`}
        {...drag.handlers}
        onPointerDown={(e) => {
          drag.handlers.onPointerDown(e);
          const v = viewRef.current;
          if (!v) return;
          const [px, py] = pointerPos(e);
          const near = candidates.some(([x, y]) => Math.hypot(v.sx(x) - px, v.sy(y) - py) < 26);
          if (!near) setProbe([clamp(v.wx(px), -1, 1), clamp(v.wy(py), -1, 1)]);
        }}
        onPointerMove={(e) => {
          drag.handlers.onPointerMove(e);
          const v = viewRef.current;
          if (!v || drag.dragging >= 0 || e.pointerType !== 'mouse') return;
          const [px, py] = pointerPos(e);
          const x = v.wx(px);
          const y = v.wy(py);
          if (Math.abs(x) <= 1 && Math.abs(y) <= 1) setProbe([x, y]);
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Voting rule" options={RULES.map((r) => ({ value: r, label: RULE_NAMES[r] }))} value={rule} onValueChange={setRule} />
          <ToggleButton pressed={diff} onPressedChange={setDiff} disabled={rule === 'condorcet'}>
            Highlight disagreements with Condorcet
          </ToggleButton>
        </div>
        <DemoCallout>
          {probe && probeWinner !== null ? (
            <>
              An electorate centred where you pointed elects <CandidateChip c={probeWinner} className="mx-1 h-5 w-5 align-middle text-[10px]" /> under{' '}
              {RULE_NAMES[rule].toLowerCase()}.{' '}
            </>
          ) : null}
          {rule === 'plurality'
            ? 'Under plurality, candidates who stand close together split their supporters. Push two together and watch a third candidate’s region swell into the gap between them.'
            : rule === 'condorcet'
              ? 'The Condorcet rule elects the candidate nearest the middle of the electorate, so each region is a candidate’s own neighbourhood and the borders are straight.'
              : rule === 'borda'
                ? 'Borda rewards being everyone’s second choice. Its regions are smooth, and a centrist does well, but a candidate can win far from where most voters are.'
                : rule === 'approval'
                  ? 'Here each voter approves every candidate closer than their average distance. A candidate in the middle collects approvals from both sides, so approval maps lean strongly toward centrists.'
                  : 'Runoff methods eliminate weak candidates first. A centrist with few first choices can be squeezed out early, leaving holes and islands in the map.'}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <LabeledSlider label="Spread of each electorate" value={sigma} displayValue={sigma.toFixed(2)} min={0.12} max={0.6} step={0.02} onValueChange={setSigma} />
          <div className="flex flex-wrap gap-2">
            {LAYOUTS.map((l) => (
              <ActionButton key={l.id} onClick={() => setLayout(l.id)}>
                {l.name}
              </ActionButton>
            ))}
          </div>
        </div>
        <DemoNote>
          Each pixel is a separate election among {OFFSETS.length} voters spread normally around that point, each voter ranking candidates by
          distance. Ties go to the earlier letter. Number keys pick a candidate and arrow keys move it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
