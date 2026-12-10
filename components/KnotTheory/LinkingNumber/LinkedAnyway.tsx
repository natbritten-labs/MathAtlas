'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { jonesHalf } from '@/lib/knots/bracket';
import { borromeanRings, fitCurves, hopfLink, whiteheadLink } from '@/lib/knots/curves';
import { greedyPath } from '@/lib/knots/hard';
import { normalise } from '@/lib/knots/layout';
import { isTrusted, pairwiseGauss, trustedProjection } from '@/lib/knots/linking';
import { type Laurent, lp, pow } from '@/lib/knots/poly';
import { type Projection, type Rotation, type Vec3, projectCurves } from '@/lib/knots/project';
import { cameraRotation } from '@/lib/knots/views';
import { DiagramView } from '../shared/DiagramView';
import { KnotViewer3D, type KnotViewerHandle } from '../shared/KnotViewer3D';
import { STRAND, STRAND_HEX } from '../shared/palette';
import { formatJonesHalf, minus, signed } from '../shared/format';

/**
 * Links whose loops have linking number 0 and still cannot be separated. Remove loops to see what is
 * left: the Jones polynomial and a simplifier say whether the rest falls apart.
 */

const LINKS = {
  hopf: { label: 'Hopf link', make: () => hopfLink() },
  whitehead: { label: 'Whitehead link', make: () => whiteheadLink() },
  borromean: { label: 'Borromean rings', make: () => borromeanRings() },
} as const;
type LinkId = keyof typeof LINKS;

const NAMES = ['cyan', 'amber', 'rose'];
/** The starting camera, matched by the diagram beside it. */
const START = { yaw: 0.45, pitch: 0.35 };
const START_VIEW = cameraRotation(START.yaw, START.pitch);
const BEADS: Record<LinkId, number> = { hopf: 140, whitehead: 300, borromean: 200 };

/** The Jones polynomial of the unlink of k circles, (−t^½ − t^−½)^(k−1), in powers of t^½. */
const unlinkJones = (k: number): Laurent => (k <= 1 ? lp(0, [1]) : pow(lp(-1, [-1, 0, -1]), k - 1));
const same = (p: Laurent, q: Laurent) => p.low === q.low && p.c.length === q.c.length && p.c.every((v, i) => v === q.c[i]);

const fullCurves: Record<LinkId, Vec3[][]> = {} as Record<LinkId, Vec3[][]>;
const curvesOf = (id: LinkId) => (fullCurves[id] ??= fitCurves(LINKS[id].make(), 2.4));

export function LinkedAnyway() {
  const [id, setId] = useState<LinkId>('whitehead');
  const [present, setPresent] = useState<boolean[]>([true, true, true]);
  const all = curvesOf(id);
  const keep = all.map((_, i) => i).filter((i) => present[i]);
  const keepKey = keep.join(',');
  const viewer = useRef<KnotViewerHandle>(null);
  const [live, setLive] = useState<Projection | null>(null);
  useEffect(() => {
    // Start off every coordinate plane, so no ring is seen edge on.
    viewer.current?.setView(START.yaw, START.pitch);
  }, [id]);

  const result = useMemo(() => {
    const cv = keep.map((i) => all[i]);
    const projection = trustedProjection(cv, START_VIEW);
    const path = greedyPath(projection.diagram);
    const pairs = pairwiseGauss(cv);
    const pairList: { a: number; b: number; lk: number }[] = [];
    for (let x = 0; x < keep.length; x++) for (let y = x + 1; y < keep.length; y++) pairList.push({ a: keep[x], b: keep[y], lk: Math.round(pairs[x][y]) });
    const jones = jonesHalf(projection.diagram);
    return { cv, projection, simplified: path[path.length - 1].diagram.x.length, pairList, jones, unlink: same(jones, unlinkJones(keep.length)) };
    // keepKey stands for keep; all is fixed per id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, keepKey]);

  const choose = (next: LinkId) => {
    setId(next);
    setPresent([true, true, true]);
    setLive(null);
  };
  const toggle = (i: number) => {
    setPresent((p) => p.map((v, k) => (k === i ? !v : v)));
    setLive(null);
  };
  // The diagram follows the camera; the invariants below it do not depend on the view.
  const onChange = (cv: Vec3[][], view: Rotation) => {
    if (cv.length !== keep.length) return;
    try {
      const p = projectCurves(cv, view);
      if (isTrusted(p)) setLive(p);
    } catch {
      // Keep the last diagram.
    }
  };
  const shown = live ?? result.projection;
  const drawing = useMemo(() => normalise(shown.drawing), [shown]);
  const linkedPair = result.pairList.find((p) => p.lk !== 0);
  const allZero = result.pairList.length > 0 && !linkedPair;
  const removed = all.map((_, i) => i).filter((i) => !present[i]);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <KnotViewer3D
          ref={viewer}
          onChange={onChange}
          curves={result.cv}
          colours={keep.map((i) => STRAND_HEX[i])}
          beads={BEADS[id]}
          draggable={false}
          height={320}
          ariaLabel={`${LINKS[id].label} in 3D, showing the ${keep.map((i) => NAMES[i]).join(', ')} loop${keep.length === 1 ? '' : 's'}. Drag to turn it.`}
        />
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            raw
            height={304}
            pieceColour={(piece) => STRAND[keep[piece.comp] ?? 0]}
            ariaLabel={`What the camera sees of what is left, with ${shown.diagram.x.length} crossings.`}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <DemoStat
          value={result.pairList.length ? result.pairList.map((p) => signed(p.lk)).join(', ') : '—'}
          label={result.pairList.length ? `Linking number${result.pairList.length > 1 ? 's' : ''} (${result.pairList.map((p) => `${NAMES[p.a]}–${NAMES[p.b]}`).join(', ')})` : 'Linking numbers: one loop left'}
          tone="cyan"
        />
        <DemoStat value={shown.diagram.x.length} label="Crossings in this view" />
        <DemoStat value={result.simplified} label="After the simplifier" tone={result.simplified === 0 ? 'emerald' : undefined} />
        <DemoStat value={result.unlink ? 'unlink’s' : 'different'} label="Jones polynomial vs the unlink" tone={result.unlink ? 'emerald' : 'rose'} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Link" options={(Object.keys(LINKS) as LinkId[]).map((v) => ({ value: v, label: LINKS[v].label }))} value={id} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          {all.map((_, i) => (
            <ToggleButton key={i} pressed={!present[i]} onPressedChange={() => toggle(i)} disabled={present[i] && keep.length === 1}>
              Remove the {NAMES[i]} loop
            </ToggleButton>
          ))}
        </div>
        <p className="font-mono text-xs text-muted-foreground">V = {minus(formatJonesHalf(result.jones))}</p>
        <DemoCallout>
          {keep.length === 1 ? (
            <>
              Only the {NAMES[keep[0]]} loop is left, and the simplifier takes it down to {result.simplified} crossings: on its own it is an unknotted circle.
            </>
          ) : linkedPair ? (
            <>
              The {NAMES[linkedPair.a]} and {NAMES[linkedPair.b]} loops have linking number {signed(linkedPair.lk)}. A nonzero linking number settles it at once:
              no motion can separate them.
            </>
          ) : allZero && !result.unlink ? (
            <>
              {result.pairList.length === 1 ? 'The linking number is 0' : 'Every pair has linking number 0'}, which is what an unlink would show. But the Jones
              polynomial is not the unlink’s, so these loops cannot be pulled apart. {id === 'borromean' ? 'Remove any one ring and see what happens to the other two.' : 'The linking number is blind to this kind of clasp.'}
            </>
          ) : result.simplified > 0 ? (
            <>
              The Jones polynomial matches the unlink’s, but that alone proves nothing, and the simplifier stalls at {result.simplified} crossings.
            </>
          ) : (
            <>
              With the {removed.map((i) => NAMES[i]).join(' and ')} loop gone, the simplifier removes every crossing: what is left
              really is unlinked{id === 'borromean' ? '. Any single ring holds the other two together, though no two are linked' : ''}.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
