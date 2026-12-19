'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { FORBES_1857 } from '@/lib/functions/data/forbes';
import { fitLine } from '@/lib/functions/fit';
import { lineText, show } from '@/lib/functions/format';
import { lineThrough, squaredMisses } from '@/lib/functions/lines';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot } from '../shared/Plot';
import { Stage } from '../shared/ui';

const [LEFT, RIGHT] = [195, 212];
const BEST = fitLine(FORBES_1857);
const LEAST = squaredMisses(BEST, FORBES_1857);

/** Lay a line through Forbes's boiling-point readings by hand, and compare it with the best one. */
export function LineByHand() {
  const [ends, setEnds] = useState<[number, number]>([23, 28]);
  const [squares, setSquares] = useState(true);
  const line = lineThrough([LEFT, ends[0]], [RIGHT, ends[1]])!;
  const miss = squaredMisses(line, FORBES_1857);
  const score = miss / LEAST;
  const above = FORBES_1857.filter(([x, y]) => y > BEST.m * x + BEST.c).length;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[193, 214]} y={[19, 32]} xLabel="boiling point of water, °F" yLabel="air pressure, inches of mercury" label="Seventeen readings of boiling point and air pressure with a line laid through them">
          {(s) => (
            <>
              {squares && (
                <g clipPath={s.clip}>
                  {FORBES_1857.map(([x, y], i) => {
                    const side = Math.abs(s.y(line.m * x + line.c) - s.y(y));
                    const top = Math.min(s.y(y), s.y(line.m * x + line.c));
                    return <rect key={i} x={s.x(x)} y={top} width={side} height={side} fill={INK.bad} opacity={0.28} stroke={INK.bad} />;
                  })}
                </g>
              )}
              <Curve f={(x) => line.m * x + line.c} s={s} />
              <Dots points={FORBES_1857} s={s} />
              <Handle s={s} x={LEFT} y={ends[0]} lock="y" stepY={0.05} onMove={(_, y) => setEnds([y, ends[1]])} label="Left end of the line" />
              <Handle s={s} x={RIGHT} y={ends[1]} lock="y" stepY={0.05} onMove={(_, y) => setEnds([ends[0], y])} label="Right end of the line" />
            </>
          )}
        </Plot>
      </Stage>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={show(miss, 3)} label="Total area of your squares" alarming={score > 2} tone="emerald" />
          <DemoStat value={show(LEAST, 3)} label="Smallest any line can manage" />
          <DemoStat value={show(line.m, 3)} label="Inches of mercury per degree" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setEnds([BEST.m * LEFT + BEST.c, BEST.m * RIGHT + BEST.c])}>
            Best line
          </ActionButton>
          <ActionButton onClick={() => setEnds([23, 28])}>Start again</ActionButton>
          <ToggleButton pressed={squares} onPressedChange={setSquares}>
            Show the squares
          </ToggleButton>
        </div>
        <DemoCallout tone={score < 1.15 ? 'emerald' : undefined}>
          {score < 1.0001
            ? `This is the least-squares line, pressure = ${lineText(BEST.m, BEST.c, ' × temperature', 4)}. It looks excellent, yet ${above} of the 17 points lie above it, mostly near the ends, and the rest below. That slight bend is real: pressure rises faster than a straight line, and no amount of fiddling with the line can follow it.`
            : score < 1.15
              ? `Very close: your squares cover only ${show(100 * (score - 1), 2)}% more than the smallest possible area.`
              : `Each pink square has the point’s miss as its side. Yours add up to ${show(score, 3)} times the smallest total. Drag the yellow ends to shrink them.`}
        </DemoCallout>
        <DemoNote>Data: James D. Forbes, Transactions of the Royal Society of Edinburgh 21 (1857), readings from the Alps and Scotland, as given in the R package MASS.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
