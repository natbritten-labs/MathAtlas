'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawDiagram } from '@/lib/knots/layout';
import { type Trial, simplifierTrial } from '@/lib/knots/random';
import { knotsTo10, prettyName } from '@/lib/knots/table';
import { cn } from '@/lib/utils';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';

/**
 * A batch of random knots, each a closed polygon through random points in a ball, projected and fed
 * to the greedy simplifier. The results are identified from the KnotInfo table: most end at the
 * crossing number of their knot, some stall above it, and some are composite or too big to name.
 */

const BATCH = 30;

const OUTCOME = {
  minimal: { colour: '#34d399', text: 'reached the minimum' },
  stuck: { colour: '#fb7185', text: 'stuck above the minimum' },
  unknown: { colour: '#a78bfa', text: 'not identified' },
} as const;

function label(t: Trial) {
  if (t.unknot) return 'unknot';
  if (t.knot) return prettyName(t.knot.name);
  return '?';
}

export function SimplifierRecord() {
  const [vertices, setVertices] = useState(24);
  const [batch, setBatch] = useState(1);
  const [trials, setTrials] = useState<Trial[] | null>(null);
  const [picked, setPicked] = useState(0);

  useEffect(() => {
    setTrials(null);
    // Let the "running" state paint before the batch (a few hundred milliseconds) runs.
    const t = setTimeout(() => {
      const table = knotsTo10();
      const out = Array.from({ length: BATCH }, (_, k) => simplifierTrial(vertices, (batch - 1) * BATCH + k + 1, table));
      setTrials(out);
      const firstStuck = out.findIndex((x) => x.outcome === 'stuck');
      setPicked(firstStuck >= 0 ? firstStuck : 0);
    }, 30);
    return () => clearTimeout(t);
  }, [vertices, batch]);

  const trial = trials?.[picked] ?? null;
  const startDrawing = trial?.drawing ?? null;
  const endDrawing = useMemo(() => (trial ? drawDiagram(trial.end) : null), [trial]);
  const tally = { minimal: 0, stuck: 0, unknown: 0 };
  trials?.forEach((t) => tally[t.outcome]++);

  return (
    <DemoFrame>
      <div className="grid gap-0 sm:grid-cols-2">
        <div className="p-2">
          <div className="px-2 pb-1 text-xs text-muted-foreground">Random polygon, projected{trial ? `: ${trial.start.x.length} crossings` : ''}</div>
          {startDrawing ? (
            <DiagramView drawing={startDrawing} height={260} strokeWidth={2} ariaLabel={`The projected random polygon, ${trial!.start.x.length} crossings`} />
          ) : (
            <div className="flex h-[260px] items-center justify-center text-xs text-muted-foreground">Running {BATCH} random knots…</div>
          )}
        </div>
        <div className="p-2">
          <div className="px-2 pb-1 text-xs text-muted-foreground">After the greedy simplifier{trial ? `: ${trial.end.x.length} crossings` : ''}</div>
          {endDrawing ? (
            <DiagramView drawing={endDrawing} height={260} ariaLabel={`The simplified diagram, ${trial!.end.x.length} crossings`} />
          ) : (
            <div className="h-[260px]" />
          )}
        </div>
      </div>
      <div className="border-t px-4 py-3">
        <div className="mb-2 flex h-3 w-full overflow-hidden rounded" role="img" aria-label={`${tally.minimal} reached the minimum, ${tally.stuck} stuck, ${tally.unknown} not identified`}>
          {(['minimal', 'stuck', 'unknown'] as const).map((o) => (
            <div key={o} style={{ width: `${(100 * tally[o]) / BATCH}%`, background: OUTCOME[o].colour }} />
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          {trials?.map((t, k) => (
            <button
              key={t.seed}
              type="button"
              onClick={() => setPicked(k)}
              aria-pressed={k === picked}
              aria-label={`Random knot ${k + 1}: ${label(t)}, ${OUTCOME[t.outcome].text}`}
              className={cn('h-7 min-w-[2.6rem] rounded border px-1.5 font-mono text-xs', k === picked ? 'ring-2 ring-primary' : 'hover:bg-accent')}
              style={{ borderColor: OUTCOME[t.outcome].colour, color: OUTCOME[t.outcome].colour }}
            >
              {label(t)}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 px-4 pb-2">
        <DemoStat value={trials ? tally.minimal : '…'} label="Reached the minimum" tone="emerald" />
        <DemoStat value={trials ? tally.stuck : '…'} label="Stuck above it" tone="rose" />
        <DemoStat value={trials ? tally.unknown : '…'} label="Not identified" tone="violet" />
      </div>
      <DemoControls>
        <LabeledSlider label="Vertices of each random polygon" value={vertices} min={6} max={26} onValueChange={setVertices} />
        <ActionButton onClick={() => setBatch((b) => b + 1)}>Another {BATCH}</ActionButton>
        <DemoCallout>
          {!trials || !trial ? (
            <>Projecting {BATCH} random polygons and simplifying each one…</>
          ) : trial.outcome === 'stuck' ? (
            <>
              This one started with {trial.start.x.length} crossings and the simplifier stopped at {trial.end.x.length}.{' '}
              {trial.unknot ? (
                <>But its Jones and Alexander polynomials are both 1, the values of the unknot, and no other knot with both equal to 1 is known: almost certainly an unknot, stuck with crossings that no move the simplifier tried removes.</>
              ) : (
                <>
                  Its invariants match <Knot name={trial.knot!.name} />, which can be drawn with {trial.knot!.crossings}. The simplifier never adds crossings, and here
                  it found no way down without doing so.
                </>
              )}{' '}
              {tally.stuck} of these {BATCH} stalled like this.
            </>
          ) : trial.outcome === 'unknown' ? (
            <>
              The simplifier took {trial.start.x.length} crossings down to {trial.end.x.length}, but the result matches no single knot in the table to 10 crossings.
              It may be a composite knot, a bigger prime knot, or a stalled diagram; the table cannot tell.
            </>
          ) : (
            <>
              From {trial.start.x.length} crossings to {trial.end.x.length}: {trial.unknot ? 'the unknot, fully untangled' : <>the crossing number of <Knot name={trial.knot!.name} /></>}, in{' '}
              {trial.moves} moves. {tally.stuck ? `${tally.stuck} of the ${BATCH} stalled above their minimum; red buttons show them.` : 'None of this batch stalled; try more vertices or another batch.'}
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          Knots are identified by their Jones and Alexander polynomials against the KnotInfo table to 10 crossings (Data: KnotInfo, Livingston and Moore). Up to
          30 crossings are identified; bigger results count as not identified.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
