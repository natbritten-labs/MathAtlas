'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { carry, regular4, REGULAR4, REGULAR4_IDS, slice4, sliceVolume, turnAll, type RegularId } from '@/lib/polytopes/four';
import { Callout, fmt, INK, Key, LabeledSlider, Legend, PlayButtons, plural, sideColour, sideName, useRunning } from '../shared/kit';
import { Scene3 } from '../shared/Scene3';
import { project4, solidOfSlice, START4, TurnControls, turners, useTurn4, type DragMode, type Dress } from '../shared/four';

type View = 'perspective' | 'stereographic' | 'slice';
/** All six regular shapes of four dimensions, to turn in all six planes, to see through, and to cut. */
export function SixShapesDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<RegularId>('24');
  const [view, setView] = useState<View>('perspective');
  const [dress, setDress] = useState<Dress>('glass');
  const [mode, setMode] = useState<DragMode>('fourth');
  const [level, setLevel] = useState(0.2);
  const [running, setRunning] = useRunning();
  const { m, setM, by } = useTurn4(START4, running, box);
  const s = useMemo(() => regular4(id), [id]);
  const turned = useMemo(() => turnAll(m, s.points), [m, s]);
  const cut = useMemo(() => (view === 'slice' ? slice4(s, turned, level) : null), [s, turned, level, view]);
  const shape = useMemo(() => (cut ? solidOfSlice(cut) : project4(s, turned, view as 'perspective', dress)), [cut, s, turned, view, dress]);
  const info = REGULAR4[id];
  const face = (what: 'cell' | 'corner') => {
    const from = what === 'cell' ? s.cells[0].normal : s.points[0];
    setRunning(false);
    setM(carry(from, [0, 0, 0, 1]));
  };
  const kinds = cut ? [...new Set(cut.polygons.map((p) => p.points.length))].sort((a, b) => a - b) : [];
  const [V, E, F, C] = [s.points.length, s.edges.length, s.faces.length, s.cells.length];
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3
          label={`${info.name}, ${cut ? 'one slice of it' : 'its shadow in our space'}`}
          height={(w) => Math.min(620, Math.max(360, w * 0.72))}
          reach={view === 'slice' ? 1.05 : view === 'stereographic' ? (dress === 'solid' ? 1.9 : 2.9) : 1.1}
          shape={shape}
          {...turners(mode, by)}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Shape" value={id} onValueChange={setId} options={REGULAR4_IDS.map((k) => ({ value: k, label: REGULAR4[k].name }))} />
        <OptionGroup aria-label="View" value={view} onValueChange={setView} options={[{ value: 'perspective', label: 'Shadow in perspective' }, { value: 'stereographic', label: 'Shadow, blown up round' }, { value: 'slice', label: 'One slice' }]} />
        {view === 'slice' ? (
          <LabeledSlider label="Where the slice is, along the fourth direction" value={level} min={-1} max={1} step={0.01} displayValue={fmt(level)} onValueChange={setLevel} />
        ) : (
          <OptionGroup aria-label="Dress" value={dress} onValueChange={setDress} options={[{ value: 'wire', label: 'Edges only' }, { value: 'glass', label: 'Glass faces' }, { value: 'solid', label: 'Solid cells, near side' }]} />
        )}
        <TurnControls mode={mode} onMode={setMode} by={(p, a) => { setRunning(false); by(p, a); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => face('cell')}>Cell in front</ActionButton>
          <ActionButton onClick={() => face('corner')}>Corner in front</ActionButton>
        </PlayButtons>
        <Legend>
          {cut ? (kinds.length ? kinds.map((k) => <Key key={k} colour={sideColour(k)}>{sideName(k)}</Key>) : <span>nothing at this level</span>) : (
            <>
              <Key colour={INK.shape}>near, in the fourth direction</Key>
              <Key colour={INK.partner}>far</Key>
            </>
          )}
        </Legend>
        <div className="grid grid-cols-4 gap-2">
          <DemoStat value={V} label="corners" />
          <DemoStat value={E} label="edges" />
          <DemoStat value={F} label="flat faces" />
          <DemoStat value={C} label={`cells: ${info.cell}`} />
        </div>
        <Callout>
          {cut
            ? cut.polygons.length
              ? `This solid is the part of the ${info.name} that lies in one copy of our space. It crosses ${plural(cut.polygons.length, 'cell')}, and each gives it one side. Its volume is ${fmt(sliceVolume(cut), 3)}. Move the slice and it grows, changes and shrinks, as if a visitor were passing through.`
              : `At this level the slice misses the ${info.name} altogether. Move it towards 0, the middle.`
            : view === 'stereographic'
              ? `This is a shadow, not a slice. The ${info.name} is first blown up on to a round sphere in four dimensions, and a lamp on that sphere throws it into our space. Straight edges become arcs of circles, and what lies near the lamp looks huge. ${info.perEdge} cells meet round every edge.`
              : `This is a shadow, not a slice. The ${info.name} is seen in perspective by an eye out in the fourth direction, so the small parts are the far ones. ${dress === 'solid' ? 'Only the cells that face the eye are drawn, as you only ever see the near faces of a cube.' : `V − E + F − C is ${V} − ${E} + ${F} − ${C} = ${V - E + F - C}.`}`}
        </Callout>
        <DemoNote>With the picture in focus, the keys 1 to 6 turn in the six planes, and Shift turns back. {view === 'stereographic' ? 'Parts very close to the lamp would run off to infinity and are left out, and so are the largest panes of glass.' : 'All corners are at distance 1 from the middle.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
