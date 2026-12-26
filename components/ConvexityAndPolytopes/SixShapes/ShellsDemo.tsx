'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { carry, cellShells, regular4, REGULAR4, toSpace, turnAll, type RegularId } from '@/lib/polytopes/four';
import { mean, mix } from '@/lib/polytopes/vec';
import { Callout, HUES, LabeledSlider, plural } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';

const CHOICES: RegularId[] = ['8', '24', '120', '600'];
/** The cells of a regular shape, put on in shells round a first cell. */
export function ShellsDemo() {
  const [id, setId] = useState<RegularId>('120');
  const [upTo, setUpTo] = useState(3);
  const [open, setOpen] = useState(true);
  const [alone, setAlone] = useState(false);
  const world = useMemo(() => {
    const s = regular4(id);
    const turned = turnAll(carry(s.cells[0].normal, [0, 0, 0, -1]), s.points);
    return { s, turned, shells: cellShells(s) };
  }, [id]);
  const last = world.shells.length;
  const k = Math.min(upTo, last);
  const shape = useMemo<Shape3>(() => {
    const { s, turned, shells } = world;
    const faces: NonNullable<Shape3['faces']> = [];
    shells.slice(alone ? k - 1 : 0, k).forEach((shell, i) => shell.forEach((c) => {
      const { corners, faces: sides } = s.cells[c];
      const m = mean(corners.map((v) => turned[v]));
      const shown = toSpace(m, 'stereographic');
      // The cell round the lamp would reach to infinity, so it cannot be drawn.
      if (m[3] / Math.hypot(...m) > 0.86) return;
      if (open && shown[0] > 0.02 && shown[2] > -0.02) return;
      const at = new Map(corners.map((v) => [v, toSpace(mix(m, turned[v], 0.9), 'stereographic')]));
      const n = (alone ? k - 1 : 0) + i;
      for (const f of sides) faces.push({ loop: s.faces[f].map((v) => at.get(v)!), colour: HUES[n % HUES.length] });
    }));
    return { faces };
  }, [world, k, open, alone]);
  const sizes = world.shells.map((s) => s.length);
  const so = sizes.slice(0, k).reduce((a, b) => a + b, 0);
  const total = world.s.cells.length;
  const near = world.shells.slice(0, k).flat();
  const reach = Math.min(4.5, Math.max(0.55, ...near.flatMap((c) => {
    const { corners } = world.s.cells[c];
    const m = mean(corners.map((v) => world.turned[v]));
    if (m[3] / Math.hypot(...m) > 0.86) return [];
    return corners.map((v) => Math.hypot(...toSpace(mix(m, world.turned[v], 0.9), 'stereographic')));
  })));
  return (
    <DemoFrame>
      <Scene3 label={`${plural(so, 'cell')} of the ${REGULAR4[id].name}, in shells`} height={(w) => Math.min(520, Math.max(330, w * 0.66))} reach={reach} shape={shape} />
      <DemoControls>
        <OptionGroup aria-label="Shape" value={id} onValueChange={(v) => { setId(v); setUpTo(Math.min(3, v === '8' ? 2 : 3)); }} options={CHOICES.map((c) => ({ value: c, label: REGULAR4[c].name }))} />
        <LabeledSlider label="Shells put on" value={k} min={1} max={last} displayValue={`${k} of ${last}`} onValueChange={setUpTo} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={open} onPressedChange={setOpen} aria-label="Cut a quarter out">Cut a quarter out</ToggleButton>
          <ToggleButton pressed={alone} onPressedChange={setAlone} aria-label="Only the newest shell">Only the newest shell</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={sizes[k - 1]} label="cells in the newest shell" />
          <DemoStat value={`${so} of ${total}`} label="cells so far" />
        </div>
        <Callout>
          {k === last
            ? `The last shell is a single cell again, exactly opposite the first. In this picture it is everything outside: the lamp stands inside it, so it reaches to infinity and is not drawn. Shell by shell the numbers were ${sizes.join(', ')}, the same read backwards.`
            : so * 2 > total
              ? `More than half of the cells are on. The picture blows up quickly now, but the cells themselves are all the same size: it is the shadow that grows near the lamp.`
              : k === 1
                ? `One of the ${REGULAR4[id].cell} to start with. Its neighbours are the next shell. Put them on.`
                : `Start with one of the ${REGULAR4[id].cell} and add the ${plural(sizes[k - 1], 'cell')} next farthest from it. All ${total} cells are the same size, and only the shadow makes the outer ones look bigger.`}
        </Callout>
        <DemoNote>A shadow cast from a round sphere in four dimensions on to our space. The cells are drawn a little smaller than they are, with flat sides, so that you can tell them apart. One colour for each shell.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
