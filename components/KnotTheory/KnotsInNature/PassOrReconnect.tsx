'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { type Diagram, componentCount, linkingNumber, switchCrossings } from '@/lib/knots/diagram';
import { seeded } from '@/lib/knots/examples';
import { drawDiagram } from '@/lib/knots/layout';
import { simplify, smooth } from '@/lib/knots/moves';
import { reducesToUnlink } from '@/lib/knots/ribbon';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { INK, STRAND } from '../shared/palette';
import { nameDiagram } from '../shared/naming';
import { Knot } from '../shared/Knot';

/**
 * Two ways nature changes a knot. A type II topoisomerase cuts one double strand of DNA, passes another
 * through the gap and reseals it: a crossing change. Vortex lines in a fluid reconnect instead: two
 * strands touch, break and rejoin the other way, which is a smoothing and can split one loop in two.
 * Click crossings to do either, and follow the knot or link type as it changes.
 */

type Mode = 'pass' | 'reconnect';
const STARTS = ['3_1', '4_1', '5_1', '5_2'] as const;
type Start = (typeof STARTS)[number];

/** A short name for what a diagram is: a table knot, the unknot, an unlink, or a link with its linking number. */
function describe(d: Diagram): string {
  const n = componentCount(d);
  if (n === 1) return nameDiagram(d).short;
  if (reducesToUnlink(d)) return `unlink of ${n}`;
  if (n === 2) {
    const s = simplify(d).diagram;
    const lk = linkingNumber(s, 0, 1);
    if (s.x.length === 2 && Math.abs(lk) === 1) return 'Hopf link';
    return `${n}-loop link, lk ${lk}`;
  }
  return `${n}-loop link`;
}

export function PassOrReconnect() {
  const [start, setStart] = useState<Start>('3_1');
  const [mode, setMode] = useState<Mode>('reconnect');
  const [history, setHistory] = useState<{ d: Diagram; op: Mode | 'start' }[]>(() => [{ d: diagramOf(findKnot('3_1')!), op: 'start' }]);
  const [seed, setSeed] = useState(1);
  const d = history[history.length - 1].d;
  const drawing = useMemo(() => drawDiagram(d), [d]);
  const curves = useMemo(() => diagramCurves(d), [d]);
  const names = useMemo(() => history.map((h) => describe(h.d)), [history]);
  const comps = componentCount(d);

  const choose = (s: Start) => {
    setStart(s);
    setHistory([{ d: diagramOf(findKnot(s)!), op: 'start' }]);
  };
  const act = (i: number) => {
    const next = mode === 'pass' ? switchCrossings(d, [i]) : smooth(d, i);
    setHistory((h) => [...h, { d: next, op: mode }]);
  };
  const enzyme = () => {
    if (!d.x.length) return;
    const r = seeded(seed * 7919 + history.length);
    setSeed((s) => s + 1);
    act(Math.floor(r() * d.x.length));
  };

  const last = history[history.length - 1];
  const prevName = names[names.length - 2];
  const nowName = names[names.length - 1];

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            height={300}
            onCrossingClick={act}
            pieceColour={(p) => STRAND[p.comp % STRAND.length]}
            ariaLabel={`Diagram with ${d.x.length} crossings and ${comps} loops. Click a crossing to ${mode === 'pass' ? 'pass one strand through the other' : 'reconnect the strands'}.`}
          />
        </div>
        <KnotViewer3D curves={curves} relax relaxSteps={Infinity} draggable height={300} ariaLabel="The same loop or loops as tubes in 3D" />
      </div>
      <div className="flex flex-wrap items-center gap-1 px-4 pt-3 text-xs">
        {names.map((nm, i) => (
          <React.Fragment key={i}>
            {i > 0 && (
              <span className="text-muted-foreground" title={history[i].op === 'pass' ? 'strand passage' : 'reconnection'}>
                {history[i].op === 'pass' ? '⇄' : '⋈'}
              </span>
            )}
            <span className="rounded border border-border px-1.5 py-0.5 font-mono" style={i === names.length - 1 ? { borderColor: INK.knot, color: INK.knot } : undefined}>
              {nm}
            </span>
          </React.Fragment>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3 p-4">
        <DemoStat value={nowName} label="Now" tone="cyan" />
        <DemoStat value={comps} label="Loops" />
        <DemoStat value={d.x.length} label="Crossings drawn" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Click a crossing to</span>
          <OptionGroup
            aria-label="Operation"
            options={[
              { value: 'reconnect' as Mode, label: 'Reconnect (vortex)' },
              { value: 'pass' as Mode, label: 'Pass through (enzyme)' },
            ]}
            value={mode}
            onValueChange={setMode}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Start from</span>
          <OptionGroup aria-label="Starting knot" options={STARTS.map((k) => ({ value: k, label: <Knot name={k} /> }))} value={start} onValueChange={choose} />
          <ActionButton onClick={enzyme} disabled={!d.x.length}>
            Act at a random crossing
          </ActionButton>
          <ActionButton onClick={() => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h))} disabled={history.length === 1}>
            Undo
          </ActionButton>
        </div>
        <DemoCallout>
          {last.op === 'start' ? (
            <>
              {start === '3_1' ? (
                <>
                  In 2013 Dustin Kleckner and William Irvine made trefoil-shaped vortex loops in water. They did not stay knotted: the vortex lines reconnected,
                  breaking and rejoining, until the knot came apart.{' '}
                </>
              ) : null}
              Click a crossing. In Reconnect mode the two strands break and rejoin the other way round, as vortex lines do; in Pass-through mode one strand passes
              through the other, as a topoisomerase does to DNA.
            </>
          ) : last.op === 'reconnect' ? (
            <>
              Reconnection turned {prevName} into {nowName}.{' '}
              {comps > componentCount(history[history.length - 2].d)
                ? 'It split one loop into two, which a strand passage never does.'
                : 'Two loops joined into one.'}{' '}
              {d.x.length === 0 || nowName.startsWith('unlink') || nowName === 'unknot'
                ? 'Nothing is knotted or linked any more: this is how the vortex knot untied itself.'
                : 'Keep reconnecting and the tangle eventually falls apart.'}
            </>
          ) : (
            <>
              A strand passage turned {prevName} into {nowName}; the number of loops stayed at {comps}.{' '}
              {nowName === 'unknot'
                ? 'The ring is unknotted. Cells rely on this: topoisomerases cut and reseal DNA to untie knots and pull apart linked rings.'
                : 'Each passage changes one crossing; the number needed to reach the unknot is the unknotting number.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Knots are named by their Jones and Alexander polynomials (KnotInfo table to 10 crossings, Livingston and Moore); an unlink is recognised when Reidemeister
          moves separate it into plain circles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
