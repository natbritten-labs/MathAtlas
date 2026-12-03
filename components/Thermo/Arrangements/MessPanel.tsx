'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { makeRng } from '@/lib/mechanics/numerics';
import { countText, logFreeMess, logRowMess, randomMess, rowCounts } from '@/lib/thermo/counting';
import { INK, MONO, label, useCanvas } from '../shared/canvas';

/** Two boards that look equally disorderly, drawn from collections of very different sizes; and a tidy one as likely as either. */

const SIDE = 20;

export function MessPanel() {
  const [perRow, setPerRow] = useState(3);
  const [draw, setDraw] = useState(1);
  const [tidy, setTidy] = useState(false);
  const [show, setShow] = useState(false);
  const marks = perRow * SIDE;

  const boards = useMemo(() => {
    const free = tidy ? Uint8Array.from({ length: SIDE * SIDE }, (_, i) => (i < perRow * SIDE ? 1 : 0)) : randomMess(SIDE, perRow * SIDE, false, makeRng(2 * draw));
    return [free, randomMess(SIDE, perRow * SIDE, true, makeRng(2 * draw + 1))];
  }, [perRow, draw, tidy]);
  const logFree = logFreeMess(SIDE, marks) * Math.LOG10E;
  const logRows = logRowMess(SIDE, marks) * Math.LOG10E;

  const ref = useCanvas(
    (ctx, w, h) => {
      const margin = show ? 40 : 0;
      const size = Math.min((w - 36) / 2 - margin, h - 44);
      const block = size + margin;
      boards.forEach((cells, b) => {
        const x0 = (w / 2 - block) / 2 + (b * w) / 2;
        const y0 = 32;
        const cell = size / SIDE;
        ctx.fillStyle = INK.panel;
        ctx.fillRect(x0, y0, size, size);
        ctx.fillStyle = b === 0 ? INK.entropy : INK.other;
        for (let i = 0; i < SIDE * SIDE; i++) {
          if (cells[i] === 1) ctx.fillRect(x0 + (i % SIDE) * cell + 0.5, y0 + Math.floor(i / SIDE) * cell + 0.5, cell - 1, cell - 1);
        }
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.strokeRect(x0, y0, size, size);
        if (show) {
          rowCounts(cells, SIDE).forEach((count, row) => {
            const y = y0 + row * cell;
            ctx.fillStyle = b === 0 ? INK.entropy : INK.other;
            ctx.fillRect(x0 + size + 4, y + 1, 2.2 * count, cell - 2);
            if (cell >= 11) label(ctx, String(count), x0 + size + 8 + 2.2 * count, y + cell / 2, INK.text, 'left', MONO);
          });
        }
        label(ctx, b === 0 ? 'anywhere' : 'by a rule', x0 + size / 2, 16, b === 0 ? INK.entropy : INK.other, 'center');
      });
    },
    [boards, show],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[200px] w-full sm:h-[360px]" role="img" aria-label={`Two boards of ${SIDE} by ${SIDE} cells with ${marks} marks each.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              setTidy(false);
              setDraw((d) => d + 1);
            }}
          >
            Draw two more
          </ActionButton>
          <ToggleButton pressed={show} onPressedChange={setShow}>
            Show the marks in each row
          </ToggleButton>
          <ToggleButton pressed={tidy} onPressedChange={setTidy}>
            Make the first one tidy
          </ToggleButton>
        </div>
        <LabeledSlider label="Marks on each board" value={perRow} displayValue={marks} min={1} max={10} onValueChange={setPerRow} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={countText(logFree)} label={`boards with ${marks} marks anywhere`} tone="violet" />
          <DemoStat value={countText(logRows)} label={`boards with exactly ${perRow} in each row`} tone="emerald" />
          <DemoStat value={`1 in ${countText(logFree - logRows)}`} label="of the first kind happen to obey the rule of the second" />
        </div>
        <DemoCallout>
          {tidy ? (
            <>
              The tidy board is one of the same <MathText>{countText(logFree)}</MathText> as the untidy ones, and exactly as likely as whichever you saw before it. You would be
              astonished to draw it because you have a name for it, and few boards share the name.
            </>
          ) : (
            <>
              Both look like a mess. But the second was drawn from far fewer boards{show ? `: it has exactly ${perRow} in every row` : ': press “Show the marks in each row” to see the rule'}. How
              untidy a thing looks is a matter for the eye; how many arrangements it could have been in is a number, and entropy is its logarithm.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each board is drawn evenly from its collection. A count belongs to a collection (all the arrangements that some description allows), not to one
          picture. So does entropy.
        </DemoNote>
      </DemoControls>
    </>
  );
}
