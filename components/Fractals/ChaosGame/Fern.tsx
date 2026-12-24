'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FERN, applyMap, chaosGame, type Affine } from '@/lib/fractals/ifs';
import { cloudPicture } from '../shared/cloud';
import { CanvasBox, DemoCallout, INK, PIECES, count, fitBox, useCanvas } from '../shared/kit';

const FRAME = [[-2.7, 0], [2.7, 0], [2.7, 10], [-2.7, 10]] as const;
const GREEN = ['#4ade80'];

/** Barnsley's fern: four maps, twenty-four numbers, one leaf. */
export function Fern() {
  const [level, setLevel] = useState(430);
  const [show, setShow] = useState(-1);
  const [bend, setBend] = useState(0);
  const [droop, setDroop] = useState(0);
  const n = Math.round(10 ** (level / 100));
  const maps = useMemo<Affine[]>(() => FERN.map(({ map: m }, i) => {
    const t = ((i === 1 ? bend : i === 2 ? -droop : i === 3 ? droop : 0) * Math.PI) / 180;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    return { ...m, a: c * m.a - s * m.c, b: c * m.b - s * m.d, c: s * m.a + c * m.c, d: s * m.b + c * m.d };
  }), [bend, droop]);
  const game = useMemo(() => chaosGame(maps, FERN.map((f) => f.chance), n, 11), [maps, n]);

  const ref = useCanvas((ctx, w, h) => {
    let [x0, x1, y0, y1] = [-2.4, 2.7, 0, 10];
    const { points } = game;
    for (let k = 0; k < points.length; k += 2) [x0, x1, y0, y1] = [Math.min(x0, points[k]), Math.max(x1, points[k]), Math.min(y0, points[k + 1]), Math.max(y1, points[k + 1])];
    const box = fitBox({ x0, x1, y0, y1 }, w, h, 12);
    const r = ctx.canvas.width / w;
    const picture = cloudPicture(ctx.canvas.width, ctx.canvas.height, points, show < 0 ? new Uint8Array(game.last.length) : game.last, show < 0 ? GREEN : PIECES.slice(0, 4).map((c, i) => (i === show ? c : '#33413f')), (v) => box.x(v) * r, (v) => box.y(v) * r, n < 4000 ? 3 : 1);
    if (picture) ctx.drawImage(picture, 0, 0, w, h);
    if (show >= 0) {
      for (const [m, colour] of [[null, 'rgba(226, 232, 240, 0.5)'], [maps[show], PIECES[show]]] as const) {
        ctx.beginPath();
        FRAME.forEach((p) => {
          const [x, y] = m ? applyMap(m, p) : p;
          ctx.lineTo(box.x(x), box.y(y));
        });
        ctx.closePath();
        ctx.strokeStyle = colour;
        ctx.lineWidth = m ? 2 : 1;
        ctx.stroke();
      }
    }
  }, [game, show, maps]);

  const changed = bend !== 0 || droop !== 0;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-[26rem] w-full sm:h-[32rem]" role="img" aria-label="Barnsley’s fern" />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Jumps" displayValue={count(n)} value={level} min={200} max={510} onValueChange={setLevel} />
        <OptionGroup aria-label="Map to show" value={show} onValueChange={setShow} options={[{ value: -1, label: 'Whole fern' }, { value: 0, label: 'Stem' }, { value: 1, label: 'All but the bottom' }, { value: 2, label: 'Lowest leaf' }, { value: 3, label: 'Its partner' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Curl of the whole" displayValue={`${bend}°`} value={bend} min={-8} max={8} onValueChange={setBend} />
          <LabeledSlider label="Lift of the leaves" displayValue={`${droop}°`} value={droop} min={-30} max={30} onValueChange={setDroop} />
        </div>
        <ActionButton onClick={() => (setBend(0), setDroop(0))} disabled={!changed}>Back to Barnsley’s numbers</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value="24" label="numbers that hold the whole picture" />
          <DemoStat value={count(n)} label="dots drawn from them" />
        </div>
        <DemoCallout>
          {show >= 0
            ? `${['The stem', 'Everything above the lowest leaves', 'The lowest leaf on one side', 'The lowest leaf on the other'][show]} is the whole fern, ${show === 0 ? 'squashed flat to a line' : 'shrunk and moved into the coloured frame'}. The dice choose this map ${Math.round(100 * FERN[show].chance)}% of the time${show === 1 ? ', because it covers most of the picture' : ''}.`
            : changed
              ? 'A change of a few degrees in one or two numbers changes every leaf on every leaf at once.'
              : n < 3000
                ? 'The same random jumping as before, with four maps in place of three corners. A few thousand dots more and it is unmistakable.'
                : 'There is no drawing of a fern stored anywhere here. There are four maps, and this is the only picture that is made of its own four images.'}
        </DemoCallout>
        <DemoNote>Coefficients: M. F. Barnsley, Fractals Everywhere, 1988.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
