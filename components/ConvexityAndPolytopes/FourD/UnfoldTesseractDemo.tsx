'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { CUBE_FACES, foldTesseract } from '@/lib/polytopes/four';
import { edgesOf } from '@/lib/polytopes/solids';
import { mean, mix } from '@/lib/polytopes/vec';
import { Callout, HUES, Key, LabeledSlider, Legend, useGlide } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';

const SHADE = [HUES[2], HUES[0], HUES[0], HUES[1], HUES[1], HUES[3], HUES[3], HUES[4]];
const EDGES = edgesOf(CUBE_FACES);
/** Eight cubes in a cross fold up into the surface of a tesseract. */
export function UnfoldTesseractDemo() {
  const fold = useGlide(0.3, 3);
  const [dress, setDress] = useState<'glass' | 'solid'>('glass');
  const shape = useMemo<Shape3>(() => {
    const out: Shape3 = { faces: [], rods: [] };
    foldTesseract(fold.now).forEach(({ cube, points }) => {
      const m = mean(points);
      const at = points.map((p) => {
        const q = dress === 'solid' ? mix(m, p, 0.9) : p;
        const k = 1 / (1 + 0.62 * q[3]);
        return [q[0] * k, q[2] * k, q[1] * k];
      });
      for (const f of CUBE_FACES) out.faces!.push({ loop: f.map((i) => at[i]), colour: SHADE[cube], alpha: dress === 'solid' ? 1 : 0.2 });
      for (const [a, b] of EDGES) out.rods!.push({ from: at[a], to: at[b], colour: dress === 'solid' ? '#0f172a' : SHADE[cube], r: 0.012 });
    });
    return out;
  }, [fold.now, dress]);
  const t = fold.now;
  return (
    <DemoFrame>
      <Scene3 label="Eight cubes, folding into a tesseract" height={(w) => Math.min(560, Math.max(380, w * 0.75))} reach={2.6 - 1.45 * Math.min(1, t * 1.15)} shape={shape} />
      <DemoControls>
        <LabeledSlider label="Folded up" value={t} min={0} max={1} step={0.01} displayValue={`${Math.round(t * 90)}° at every hinge`} onValueChange={fold.set} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => fold.go(t > 0.5 ? 0 : 1)}>{t > 0.5 ? 'Unfold it' : 'Fold it up'}</ActionButton>
          <OptionGroup aria-label="Dress" value={dress} onValueChange={setDress} options={[{ value: 'glass', label: 'Glass' }, { value: 'solid', label: 'Solid' }]} />
        </div>
        <Legend>
          <Key colour={SHADE[0]}>the cube that stays in our space</Key>
          <Key colour={SHADE[7]}>the last cube, which becomes the one opposite</Key>
        </Legend>
        <Callout>
          {t < 0.01
            ? 'All eight cubes lie in our space, where you could build them from cardboard. Six paper squares lie flat like this before you fold them into a box.'
            : t > 0.99
              ? 'Closed. Every square is now shared by two cubes and there is no outside left to our eight cubes: they are the skin of a tesseract. The violet cube is the small one in the middle of the shadow only because it is farther away.'
              : 'The cubes are not being squashed. Each one turns about the square that holds it, away from our space, and only its shadow shrinks as it moves off. Nothing tears and no cube changes shape.'}
        </Callout>
        <DemoNote>A shadow in perspective: whatever is farther in the fourth direction is drawn smaller. Salvador Dalí painted this cross of eight cubes in 1954.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
