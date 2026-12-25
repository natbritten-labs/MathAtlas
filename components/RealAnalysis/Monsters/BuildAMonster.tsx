'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { roughValue, type RoughSum } from '@/lib/real-analysis/microscope';
import { INK, Key, Legend, Stage, Stat, DemoCallout, axes, box, caption, clamp, clipTo, line, makeFrame, plain, sci, ticks, trace } from '../shared/kit';

const MOST_B = 9;

/** Waves of height a^k and frequency b^k piled up. Which a and b make a monster? */
export function BuildAMonster() {
  const [a, setA] = useState(0.62);
  const [b, setB] = useState(3);
  const [wave, setWave] = useState<RoughSum['wave']>('cosine');
  const [terms, setTerms] = useState(4);
  const m = useMemo<RoughSum>(() => ({ a, b, wave }), [a, b, wave]);
  const ab = a * b;
  const monster = ab >= 1;
  const full = useMemo(() => Array.from({ length: 2401 }, (_, i): [number, number] => [i / 1200, roughValue(m, i / 1200)]), [m]);
  const part = useMemo(() => Array.from({ length: 2401 }, (_, i): [number, number] => [i / 1200, roughValue(m, i / 1200, terms)]), [m, terms]);
  const limit = (wave === 'cosine' ? 1 : 0.5) / (1 - a);
  const range: [number, number] = wave === 'cosine' ? [-limit * 1.05, limit * 1.05] : [-0.04 * limit, limit * 1.05];
  const steep = Array.from({ length: terms }, (_, k) => ab ** k).reduce((s, v) => s + v, 0) * (wave === 'cosine' ? Math.PI : 1);
  const size = 2 + Math.log(a) / Math.log(b);
  const tail = (a ** terms * (wave === 'cosine' ? 1 : 0.5)) / (1 - a);
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[minmax(0,1fr)_240px]">
        <Stage
          height={(w) => (w > 500 ? 400 : 270)}
          label={`Sum of waves with a = ${a} and b = ${b}`}
          frame={(w, h) => makeFrame(w, h, [0, 2], range, { left: 40, right: 12, top: 26, bottom: 26 })}
          deps={[full, part]}
          draw={(ctx, f) => {
            axes(ctx, f, [0, 0.5, 1, 1.5, 2], ticks(range[0], range[1], 5));
            trace(ctx, f, full, monster ? INK.curve : INK.other, 1.6, [], 8);
            trace(ctx, f, part, INK.point, 1.4);
            caption(ctx, 'height', 8, 11);
          }}
        />
        <Stage
          height={(w) => (w > 260 ? 230 : 400)}
          className="border-t border-white/10 sm:border-l sm:border-t-0"
          label={`Map of all choices of a and b; you are at ${a}, ${b}`}
          frame={(w, h) => makeFrame(w, h, [1.5, MOST_B + 0.5], [0, 1], { left: 34, right: 14, top: 26, bottom: 28 })}
          deps={[a, b, wave]}
          handles={[{
            id: 'ab', label: 'the choice of a and b', x: b, y: a, colour: INK.point, step: 0.01, text: `a = ${a}, b = ${b}`,
            set: (x, y) => {
              // an arrow key asks for a hundredth: take that as one whole step of b
              const step = Math.abs(x - b) > 1e-9 && Math.abs(x - b) < 0.11 && Math.abs(y - a) < 1e-9 ? b + Math.sign(x - b) : Math.round(x);
              setB(clamp(step, 2, MOST_B));
              setA(Math.round(clamp(y, 0.1, 0.92) * 100) / 100);
            },
          }]}
          draw={(ctx, f) => {
            clipTo(ctx, f, () => {
              box(ctx, f.left, f.top, f.width, f.height, 'rgba(56, 189, 248, 0.14)');
              ctx.beginPath();
              ctx.moveTo(f.x(1.5), f.y(1));
              for (let x = 1.5; x <= MOST_B + 0.5; x += 0.05) ctx.lineTo(f.x(x), f.y(1 / x));
              ctx.lineTo(f.x(MOST_B + 0.5), f.y(1));
              ctx.fillStyle = 'rgba(52, 211, 153, 0.24)';
              ctx.fill();
            });
            axes(ctx, f, [2, 3, 4, 5, 6, 7, 8, 9], [0, 0.5, 1]);
            trace(ctx, f, Array.from({ length: 81 }, (_, i): [number, number] => [1.5 + i / 10, 1 / (1.5 + i / 10)]), INK.exact, 1.8);
            line(ctx, f.x(b), f.top, f.x(b), f.top + f.height, INK.grid);
            caption(ctx, 'monsters', f.x(6.2), f.y(0.62), INK.text, 'center');
            caption(ctx, wave === 'cosine' ? 'smooth' : 'tame', f.x(2.5), f.y(0.13), INK.text, 'center');
            caption(ctx, 'a, how high the next wave is', 8, 11);
            caption(ctx, 'b', f.w - 8, f.h - 10, INK.dim, 'right');
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={monster ? INK.curve : INK.other}>all the waves together</Key>
          <Key colour={INK.point}>the first {terms}</Key>
          <Key colour={INK.exact}>ab = 1</Key>
        </Legend>
        <OptionGroup aria-label="Shape of the waves" options={[{ value: 'cosine', label: 'Cosine waves' }, { value: 'tent', label: 'Zigzags' }]} value={wave} onValueChange={setWave} />
        <LabeledSlider label="Waves in the amber curve" value={terms} min={1} max={14} onValueChange={setTerms} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat value={`${plain(a)}, ${b}`} label="a and b" tone="amber" />
          <Stat value={plain(Number(ab.toFixed(2)))} label="ab: how much steeper each wave is than the last" alarming={monster} />
          <Stat value={sci(tail)} label="the most that the missing waves can add" />
          <Stat value={monster ? size.toFixed(3) : '1'} label="dimension of the graph, by counting boxes" />
        </div>
        <DemoCallout>
          {monster
            ? `Each wave is ${plain(a)} times as high as the last, so their total is finite and the curve is continuous. But each is ${plain(Number(ab.toFixed(2)))} times as steep${ab > 1 ? '' : ', no less than the one before'}. The slopes of ${terms} ${terms === 1 ? 'wave' : 'waves'} can add up to ${sci(steep)}, and more waves only make that worse. In the end no point of the curve has a derivative.`
            : wave === 'cosine'
              ? 'The waves get flatter as well as lower. Then the slopes can be added up too, and the curve has a derivative everywhere. Drag the amber point across the line ab = 1.'
              : 'The zigzags get flatter as well as lower. No line from one point of the curve to another is steeper than a fixed bound. There are corners, but at most points there is a derivative. Drag the amber point across the line ab = 1.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
