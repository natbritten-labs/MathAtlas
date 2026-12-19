'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, makeView, pointerPos, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { RULE_NAMES, type RuleId } from '@/lib/social-choice/rules';
import type { Point } from '@/lib/social-choice/spatial';
import { SMALL_FONT, letter, useDragPoints } from '../shared/palette';
import { LAYOUTS, clearMap, drawCandidates, drawYee, useYeeMaps } from './yee';
import { useHoldTouch } from '@/hooks/useTouchDrag';

/**
 * Six rules, one set of candidates. The same candidates sit on six maps
 * at once; drag one on any map and all six redraw. Where the maps agree
 * the choice is easy. Where they disagree, the voting rule, not the
 * voters, decides the election.
 */

const RULES: RuleId[] = ['plurality', 'runoff', 'irv', 'borda', 'approval', 'condorcet'];

/** Panel layout: three across on wide screens, two across on narrow ones. */
function panels(width: number, height: number): PlotView[] {
  const cols = width >= 600 ? 3 : 2;
  const rows = RULES.length / cols;
  const pw = width / cols;
  const ph = height / rows;
  return RULES.map((_, k) => {
    const c = k % cols;
    const r = Math.floor(k / cols);
    const base = makeView({ xMin: -1.08, xMax: 1.08, yMin: -1.08, yMax: 1.28 }, pw, ph, { equal: true });
    const ox = c * pw;
    const oy = r * ph;
    return { ...base, sx: (x: number) => ox + base.sx(x), sy: (y: number) => oy + base.sy(y), wx: (px: number) => base.wx(px - ox), wy: (py: number) => base.wy(py - oy) };
  });
}

export function YeeGallery() {
  const [candidates, setCandidates] = useState<Point[]>(LAYOUTS[2].candidates);
  const [diff, setDiff] = useState(true);
  const views = useRef<PlotView[]>([]);
  const active = useRef(0);
  const job = useYeeMaps(candidates, RULES, 0.3, 96, () => redraw());

  const view = () => views.current[active.current] ?? null;
  const drag = useDragPoints({
    points: candidates,
    toScreen: (x, y) => (view() ? [view()!.sx(x), view()!.sy(y)] : null),
    toWorld: (px, py) => (view() ? [view()!.wx(px), view()!.wy(py)] : null),
    onMove: (i, x, y) => setCandidates((cs) => cs.map((c, k) => (k === i ? [clamp(x, -0.98, 0.98), clamp(y, -0.98, 0.98)] : c))),
  });

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      clearMap(ctx, width, height);
      views.current = panels(width, height);
      views.current.forEach((v, k) => {
        drawYee(ctx, v, job.current, k, diff && RULES[k] !== 'condorcet');
        drawCandidates(ctx, v, candidates, drag.selected, 8);
        drawScreenText(ctx, RULE_NAMES[RULES[k]], v.sx(-1), v.sy(1) - 6, { color: ECON.text, baseline: 'bottom', font: '600 12px ui-sans-serif, system-ui, sans-serif' });
      });
      if (job.current && !job.current.finished) drawScreenText(ctx, 'refining…', width - 8, 4, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [candidates, drag.selected, diff]
  );

  useHoldTouch(canvasRef, () => drag.dragging >= 0);

  const add = () => {
    if (candidates.length >= 5) return;
    const spots: Point[] = [[0.6, 0.6], [-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6]];
    setCandidates([...candidates, spots[candidates.length - 1] ?? [0, 0]]);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="block aspect-[4/7] w-full cursor-grab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:aspect-[3/2]"
        role="img"
        aria-label={`Six Yee diagrams for plurality, two-round runoff, instant runoff, Borda, approval and Condorcet, sharing candidates ${candidates.map((_, i) => letter(i)).join(', ')}. Number keys pick a candidate, arrow keys move it.`}
        {...drag.handlers}
        onPointerDown={(e) => {
          const [px, py] = pointerPos(e);
          const k = views.current.findIndex((v) => px >= v.sx(-1.08) && px <= v.sx(1.08) && py >= v.sy(1.28) && py <= v.sy(-1.08));
          if (k >= 0) active.current = k;
          drag.handlers.onPointerDown(e);
        }}
      />
      <DemoControls>
        <DemoCallout>
          {diff ? 'Bright colour marks every electorate where a rule elects someone other than the Condorcet winner; faded colour means they agree. ' : ''}
          Try the centre squeeze: <strong>B</strong> sits between A and C and wins head to head across the middle, yet plurality leaves B a
          sliver, and the two runoff rules squeeze it too, because B has the fewest first choices. Borda and approval lean the other way and
          give B more than the Condorcet map does.
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={diff} onPressedChange={setDiff}>
            Highlight disagreements
          </ToggleButton>
          {LAYOUTS.map((l) => (
            <ActionButton key={l.id} onClick={() => setCandidates(l.candidates)}>
              {l.name}
            </ActionButton>
          ))}
          <ActionButton onClick={add} disabled={candidates.length >= 5}>
            Add a candidate
          </ActionButton>
          <ActionButton onClick={() => candidates.length > 2 && setCandidates(candidates.slice(0, -1))} disabled={candidates.length <= 2}>
            Remove {letter(candidates.length - 1)}
          </ActionButton>
        </div>
        <DemoNote>
          Each map uses the same electorates: 120 voters spread normally (spread 0.3) around every point. Approval voters approve every candidate
          nearer than their average distance to the candidates.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
