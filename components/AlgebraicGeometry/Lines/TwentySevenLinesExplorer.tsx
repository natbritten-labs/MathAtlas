'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { affineCoefficients, DOUBLE_SIXES, LINE_IDS, linesMeet, MONO4, PENTAGON, surfaceFromPoints, withPairs, type LineId } from '@/lib/algebraic-geometry/cubicSurface';
import { VIOLET_LOOK } from '@/lib/algebraic-geometry/shade';
import type { SurfaceShape } from '@/lib/algebraic-geometry/surface';
import { DemoCallout, Key, Legend } from '../shared/kit';
import { Plane } from '../shared/Plane';
import { SurfaceView } from '../shared/SurfaceView';
import { drawSix } from '../shared/sixPoints';
import { FAMILY, MeetingGraph, sceneLines, troubleText } from '../shared/cubicLines';

export const CUBIC_SHAPE: SurfaceShape = { degree: 3, exponents: MONO4.map(([a, b, c]) => [a, b, c]) };
/** Units of the picture for one unit of W = 1. */
export const SIZE = 1.5;
type Mode = 'all' | 'a' | 'b' | 'c' | 'six';
const START: [number, number][] = [[0.15, 0.1], [0.1, 1.95], [1.75, 0.75], [1.3, -1.55], [-1.2, -1.6], [-1.85, 0.7]];

export function TwentySevenLinesExplorer() {
  const [pts, setPts] = useState(START);
  const [mode, setMode] = useState<Mode>('all');
  const [chosen, setChosen] = useState<LineId | null>(null);
  const [six, setSix] = useState(0);
  const surface = useMemo(() => surfaceFromPoints(withPairs(pts, 0)), [pts]);
  const pair = DOUBLE_SIXES[six];
  const show = useMemo(() => (id: LineId) => mode === 'all' || (mode === 'six' ? pair.some((s) => s.includes(id)) : id[0] === mode) || id === chosen || (!!chosen && linesMeet(id, chosen)), [mode, pair, chosen]);
  const scene = useMemo(
    () => ({ shape: CUBIC_SHAPE, coefficients: affineCoefficients(surface.coefficients, SIZE), radius: 2.3, look: VIOLET_LOOK, lines: sceneLines(surface, SIZE, show, chosen) }),
    [surface, show, chosen],
  );
  const meets = chosen ? LINE_IDS.filter((l) => linesMeet(l, chosen)) : [];
  const story = (id: LineId) => (id[0] === 'a' ? `the point ${id[1]}, opened up into a line of directions` : id[0] === 'b' ? `the conic through every point except ${id[1]}` : `the straight line through points ${id[1]} and ${id[2]}`);
  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[2fr_3fr]">
        <Plane
          window={{ cx: 0, cy: 0, span: 2.75 }}
          label="A plane with six points that can be dragged."
          className="aspect-square md:aspect-auto md:h-full md:min-h-[430px]"
          grid={false}
          deps={[pts, show, chosen]}
          draw={(ctx, f) => drawSix(ctx, f, pts, show, chosen)}
          handles={pts.map(([x, y], i) => ({ id: String(i), x, y, label: `Point ${i + 1}`, tag: String(i + 1), colour: FAMILY.a.hex }))}
          onMove={(id, x, y) => setPts((p) => p.map((v, i) => (i === Number(id) ? [x, y] : v)))}
        />
        <SurfaceView scene={scene} label="The cubic surface made from the six points, with its lines." className="aspect-square md:aspect-auto md:h-[460px]" />
      </div>
      <DemoControls>
        <div className="grid gap-4 md:grid-cols-[1fr_1.1fr]">
          <MeetingGraph
            chosen={chosen}
            onChoose={setChosen}
            real={surface.real}
            highlight={mode === 'six' && !chosen ? (id) => (pair[0].includes(id) ? 'one' : pair[1].includes(id) ? 'two' : null) : undefined}
          />
          <div className="space-y-4">
            <OptionGroup<Mode>
              aria-label="Lines to show"
              options={[{ value: 'all', label: 'All 27' }, { value: 'a', label: '6 from points' }, { value: 'b', label: '6 from conics' }, { value: 'c', label: '15 from pairs' }, { value: 'six', label: 'A double-six' }]}
              value={mode}
              onValueChange={(m) => { setMode(m); setChosen(null); }}
            />
            {mode === 'six' && <LabeledSlider label="Which double-six, of 36" value={six + 1} min={1} max={36} onValueChange={(v) => { setSix(v - 1); setChosen(null); }} />}
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => setPts(PENTAGON)}>Regular pentagon and centre</ActionButton>
              <ActionButton onClick={() => setPts(START)}>Reset the points</ActionButton>
              <ActionButton disabled={!chosen} onClick={() => setChosen(null)}>Clear the choice</ActionButton>
            </div>
            <Legend>
              {(['a', 'b', 'c'] as const).map((k) => <Key key={k} colour={FAMILY[k].hex}>{FAMILY[k].name}</Key>)}
            </Legend>
            <DemoCallout>
              {surface.trouble.length ? (
                <p><strong>A special position.</strong> {surface.trouble.slice(0, 2).map(troubleText).join(' ')} Some of the 27 lines have run together.</p>
              ) : chosen ? (
                <p><strong>Line {chosen}</strong> is {story(chosen)}. It meets exactly ten others: {meets.join(', ')}.</p>
              ) : mode === 'six' ? (
                <p><strong>A double-six.</strong> {pair[0].join(', ')} miss one another, and so do {pair[1].join(', ')}. Each line of one six meets five lines of the other. In the graph the first six are filled and the second hollow.</p>
              ) : (
                <p>Drag any of the six points. The surface is recomputed from them, and its 27 straight lines with it. Choose a dot in the graph to see one line and the ten it meets.</p>
              )}
            </DemoCallout>
          </div>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
