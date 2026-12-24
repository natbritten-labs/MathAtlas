'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { stampLine } from '@/lib/fractals/dimension';
import { IFS_PRESETS, attractorPoints, hausdorffDistance, hutchinsonStep, stretches } from '@/lib/fractals/ifs';
import { CanvasBox, DemoCallout, INK, pixels, rgb, useCanvas } from '../shared/kit';
import { useDrawing } from '../shared/useDrawing';

const N = 243;
const STARTS = ['square', 'letter', 'dot', 'own'] as const;
type Start = (typeof STARTS)[number];
const RULES = ['gasket', 'carpet', 'koch', 'pentagon'] as const;
const SHAPE = rgb(INK.shape);

function first(kind: Start, strokes: readonly number[][]): Uint8Array {
  const cells = new Uint8Array(N * N);
  const block = (x0: number, y0: number, x1: number, y1: number) => {
    for (let j = Math.floor(y0 * N); j < y1 * N; j++) for (let i = Math.floor(x0 * N); i < x1 * N; i++) cells[j * N + i] = 1;
  };
  if (kind === 'square') block(0.02, 0.02, 0.98, 0.98);
  else if (kind === 'dot') block(0.7, 0.62, 0.74, 0.66);
  else if (kind === 'letter') {
    block(0.2, 0.08, 0.38, 0.92);
    block(0.2, 0.74, 0.84, 0.92);
    block(0.2, 0.42, 0.68, 0.58);
  } else for (const s of strokes) for (let k = 0; k + 1 < s.length; k += 2) stampLine(cells, N, N, s[Math.max(0, k - 2)] * N, (1 - s[Math.max(1, k - 1)]) * N, s[k] * N, (1 - s[k + 1]) * N, 5);
  return cells;
}

/** Points of the occupied cells, thinned to at most a few thousand. */
function sample(cells: Uint8Array): number[] {
  const out: number[] = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (!cells[j * N + i]) continue;
    // The inside of a solid patch is thinned; its edge is kept.
    const edge = !i || !j || i === N - 1 || j === N - 1 || !cells[j * N + i - 1] || !cells[j * N + i + 1] || !cells[(j - 1) * N + i] || !cells[(j + 1) * N + i];
    if (edge || (i % 5 === 0 && j % 5 === 0)) out.push((i + 0.5) / N, (j + 0.5) / N);
  }
  return out;
}

/** The same shrinking maps applied to any starting picture lead to the same place. */
export function AnyStart() {
  const [start, setStart] = useState<Start>('letter');
  const [rule, setRule] = useState<(typeof RULES)[number]>('gasket');
  const [rounds, setRounds] = useState(2);
  const { strokes, drag, clear } = useDrawing([[0.2, 0.7, 0.35, 0.3, 0.5, 0.65, 0.65, 0.3, 0.8, 0.7]]);
  const preset = IFS_PRESETS.find((p) => p.id === rule)!;
  const ratio = Math.max(...preset.maps.map((m) => stretches(m)[0]));
  const goal = useMemo(() => attractorPoints(preset.maps, 0.012, 6000).points, [preset]);

  const steps = useMemo(() => {
    const out = [first(start, strokes)];
    for (let k = 0; k < 7; k++) out.push(hutchinsonStep(out[k], N, preset.maps));
    return out;
  }, [start, strokes, preset]);
  const empty = !steps[0].some((v) => v);
  const distance = useMemo(() => (empty ? [] : steps.slice(0, rounds + 1).slice(-2).map((s) => hausdorffDistance(sample(s), goal))), [steps, rounds, goal, empty]);
  const now = distance[distance.length - 1];
  const before = distance.length > 1 ? distance[0] : null;

  const ref = useCanvas((ctx, w, h) => {
    const cells = steps[rounds];
    const picture = pixels(N, N, (i, j, data, at) => {
      const on = cells[(N - 1 - j) * N + i];
      for (let q = 0; q < 3; q++) data[at + q] = on ? SHAPE[q] : [10, 10, 26][q];
      data[at + 3] = 255;
    });
    ctx.imageSmoothingEnabled = w > N * 2;
    if (picture) ctx.drawImage(picture, 0, 0, w, h);
  }, [steps, rounds]);

  const drawing = start === 'own' && rounds === 0;
  return (
    <DemoFrame>
      <CanvasBox className="flex justify-center py-3">
        <canvas ref={ref} className={`block aspect-square w-[min(100%,26rem)] border border-white/15 ${drawing ? 'cursor-crosshair' : ''}`} style={{ touchAction: drawing ? 'pinch-zoom' : 'auto' }} role="img" aria-label={`The picture after ${rounds} rounds`} {...(drawing ? drag : {})} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Starting picture"
          value={start}
          onValueChange={(v) => {
            setStart(v);
            if (v === 'own') setRounds(0);
          }}
          options={[{ value: 'square', label: 'Square' }, { value: 'letter', label: 'Letter F' }, { value: 'dot', label: 'Dot' }, { value: 'own', label: 'Draw your own' }]}
        />
        {start === 'own' && (
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton onClick={() => (setRounds(0), clear())}>Clear the drawing</ActionButton>
            <span className="text-xs text-muted-foreground">Draw while the number of rounds is 0.</span>
          </div>
        )}
        <OptionGroup aria-label="Maps" value={rule} onValueChange={setRule} options={RULES.map((id) => ({ value: id, label: IFS_PRESETS.find((p) => p.id === id)!.name }))} />
        <LabeledSlider label="Rounds" value={rounds} min={0} max={7} onValueChange={setRounds} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={empty ? '—' : now.toFixed(3)} label="distance to the limit, with the frame 1 wide" tone="amber" />
          <DemoStat value={ratio.toFixed(3)} label="each round must multiply it by this or less" />
        </div>
        <DemoCallout>
          {empty
            ? 'There is nothing to work with. Draw something first.'
            : rounds === 0
              ? 'The starting picture. In each round, shrunken copies of the whole picture are pasted where the maps say, and the old one is thrown away.'
              : rounds < 4
                ? `You can still tell what it started as. The distance went from ${before!.toFixed(3)} to ${now.toFixed(3)}, a factor of ${(now / before!).toFixed(2)}.`
                : start === 'dot'
                  ? 'A single dot is enough. After a few more rounds it has been copied into every corner of the pattern, and nothing shows that it was ever only a dot.'
                  : 'The starting picture is now a speck in every corner of the pattern. Change it, and the result hardly moves. When the distance is a few thousandths it has reached the size of one cell of this picture.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
