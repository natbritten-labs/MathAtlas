'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { fixed, show } from '@/lib/functions/format';
import { read, readingError, settingToDivide, settingToMultiply, ticksFor, type ScaleName } from '@/lib/functions/sliderule';
import { INK } from '../shared/palette';
import { Stage } from '../shared/ui';

type Job = 'multiply' | 'divide' | 'root' | 'free';

const ROWS: { scale: ScaleName; onSlide: boolean }[] = [
  { scale: 'A', onSlide: false },
  { scale: 'B', onSlide: true },
  { scale: 'C', onSlide: true },
  { scale: 'D', onSlide: false },
  { scale: 'L', onSlide: false },
];
const ROW = 34;
const TOP = 10;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The rule's scales between two positions, drawn `width` pixels wide. */
function Scales({ from, to, width, slide, cursor, fine, marks }: { from: number; to: number; width: number; slide: number; cursor: number; fine: boolean; marks: { scale: ScaleName; at: number }[] }) {
  const pad = 22;
  const px = (p: number) => pad + ((p - from) / (to - from)) * (width - pad - 12);
  const close = to - from < 0.5;
  return (
    <>
      <rect x={0} width={width} y={TOP} height={ROW * ROWS.length} fill="#f5efdc" />
      <rect x={px(slide) - 10} width={px(slide + 1) - px(slide) + 20} y={TOP + ROW} height={ROW * 2} fill="#fffdf4" stroke="#a89b7a" />
      {ROWS.map(({ scale, onSlide }, row) => {
        const y0 = TOP + row * ROW;
        // A hangs down to meet B and C stands up to meet D, as on a real rule.
        const down = scale === 'A' || scale === 'C';
        const edge = down ? y0 + ROW : y0;
        const dir = down ? -1 : 1;
        return (
          <g key={scale} fill="#2b2417">
            {ticksFor(scale, fine || close).map((t) => {
              const at = t.at + (onSlide ? slide : 0);
              if (at < from - 1e-9 || at > to + 1e-9) return null;
              const x = px(at);
              // Numbers on the crowded half of a scale are dropped when they would collide.
              const named = t.size === 0 && (close || width > 560 || scale === 'C' || scale === 'D' || scale === 'L' || [1, 2, 3, 5, 10, 20, 30, 50, 100].includes(t.value));
              return (
                <g key={t.value}>
                  <line x1={x} x2={x} y1={edge} y2={edge + dir * [12, 9, 5][t.size]} stroke="#2b2417" strokeWidth={t.size === 0 ? 1.2 : 0.7} />
                  {named && (
                    <text x={x} y={edge + dir * (down ? 15 : 23)} textAnchor="middle" fontSize={11}>
                      {scale === 'L' ? fixed(t.value, 1) : show(t.value)}
                    </text>
                  )}
                </g>
              );
            })}
            <text x={4} y={y0 + ROW / 2 + 4} fontSize={12} fontWeight={700} fill="#9a3412">
              {scale}
            </text>
          </g>
        );
      })}
      {marks.map(({ scale, at }) => {
        const row = ROWS.findIndex((r) => r.scale === scale);
        if (at < from || at > to) return null;
        const down = scale === 'A' || scale === 'C';
        return <circle key={`${scale}${at}`} cx={px(at)} cy={TOP + row * ROW + (down ? ROW - 4 : 4)} r={4.5} fill="none" stroke="#c2410c" strokeWidth={2} />;
      })}
      {cursor >= from && cursor <= to && <line x1={px(cursor)} x2={px(cursor)} y1={2} y2={TOP + ROW * ROWS.length + 8} stroke="#dc2626" strokeWidth={1.4} />}
    </>
  );
}

/** A working slide rule: drag the slide and the cursor, or have a sum set up for you. */
export function SlideRule() {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const width = Math.max(260, measured);
  const [job, setJob] = useState<Job>('multiply');
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [free, setFree] = useState({ slide: 0.1, cursor: 0.4 });
  const set = job === 'multiply' ? settingToMultiply(a, b) : job === 'divide' ? settingToDivide(a, b) : { slide: 0, cursor: Math.log10(a) / 2, tens: 0 };
  const { slide, cursor } = job === 'free' ? free : set;
  const tens = job === 'free' ? 0 : set.tens;
  const scale = width - 34;
  const now = useRef({ slide, cursor });
  now.current = { slide, cursor };

  const go = (next: { slide: number; cursor: number }) => {
    setFree({ slide: clamp(next.slide, -1, 1), cursor: clamp(next.cursor, 0, 1) });
    setJob('free');
  };
  const dragger = (part: 'slide' | 'cursor') => ({
    onStart: (e: React.PointerEvent<SVGElement>) => ({ x: e.clientX, from: now.current }),
    onMove: (e: React.PointerEvent<SVGElement>, start: { x: number; from: typeof free }) => go({ ...start.from, [part]: start.from[part] + (e.clientX - start.x) / scale }),
    onCancel: (start: { x: number; from: typeof free }) => go(start.from),
  });
  const slideDrag = useSinglePointerDrag<{ x: number; from: typeof free }, SVGElement>(dragger('slide'));
  const cursorDrag = useSinglePointerDrag<{ x: number; from: typeof free }, SVGElement>(dragger('cursor'));
  const keys = (part: 'slide' | 'cursor') => (e: React.KeyboardEvent) => {
    const dir = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    go({ slide, cursor, [part]: { slide, cursor }[part] + dir * (e.shiftKey ? 0.02 : 0.002) });
  };

  const onD = read('D', cursor);
  const onC = cursor - slide;
  const readC = onC >= 0 && onC <= 1 ? read('C', onC) : null;
  const end = slide >= 0 ? slide : slide + 1;
  const exact = job === 'multiply' ? a * b : job === 'divide' ? a / b : job === 'root' ? Math.sqrt(a) : NaN;
  const marks: { scale: ScaleName; at: number }[] =
    job === 'multiply'
      ? [{ scale: 'D', at: Math.log10(a) }, { scale: 'C', at: cursor }, { scale: 'D', at: cursor }]
      : job === 'divide'
        ? [{ scale: 'D', at: Math.log10(a) }, { scale: 'C', at: Math.log10(a) }, { scale: 'D', at: cursor }]
        : job === 'root'
          ? [{ scale: 'A', at: cursor }, { scale: 'D', at: cursor }]
          : [];
  const lens = 0.16;
  const from = clamp(cursor - lens / 2, 0, 1 - lens);
  const h = TOP + ROW * ROWS.length + 12;
  const step = job === 'divide' || job === 'multiply' ? 0.1 : 0.5;
  return (
    <DemoFrame>
      <Stage>
        <div ref={ref} className="w-full">
          <svg width="100%" height={h} viewBox={`0 0 ${width} ${h}`} role="group" aria-label="A slide rule" style={{ display: 'block' }}>
            <Scales from={0} to={1} width={width} slide={slide} cursor={cursor} fine={width > 560} marks={marks} />
            <rect
              {...slideDrag}
              onKeyDown={keys('slide')}
              x={0}
              width={width}
              y={TOP + ROW}
              height={ROW * 2}
              fill="transparent"
              role="slider"
              tabIndex={0}
              aria-label="The slide"
              aria-valuenow={Number(slide.toFixed(3))}
              data-handle="slide"
              className="cursor-grab outline-none focus-visible:stroke-orange-500"
              strokeWidth={2}
              style={{ touchAction: 'pan-y pinch-zoom' }}
            />
            <g
              {...cursorDrag}
              onKeyDown={keys('cursor')}
              role="slider"
              tabIndex={0}
              aria-label="The cursor"
              aria-valuenow={Number(cursor.toFixed(3))}
              data-handle="cursor"
              className="group cursor-grab outline-none"
              style={{ touchAction: 'pan-y pinch-zoom' }}
            >
              <rect x={22 + cursor * scale - 13} width={26} y={2} height={h - 4} rx={4} fill="rgba(34, 211, 238, 0.18)" stroke="#0e7490" className="group-focus-visible:stroke-orange-500" />
            </g>
          </svg>
          <p className="mb-1 mt-3 text-xs opacity-70">Under a magnifying glass at the cursor</p>
          <svg width="100%" height={h} viewBox={`0 0 ${width} ${h}`} role="img" aria-label={`Close up: the cursor reads ${show(onD, 3)} on D`} style={{ display: 'block' }}>
            <Scales from={from} to={from + lens} width={width} slide={slide} cursor={cursor} fine marks={marks} />
          </svg>
        </div>
      </Stage>
      <DemoControls>
        <OptionGroup
          aria-label="What to work out"
          options={[
            { value: 'multiply', label: 'a × b' },
            { value: 'divide', label: 'a ÷ b' },
            { value: 'root', label: '√a' },
            { value: 'free', label: 'By hand' },
          ]}
          value={job}
          onValueChange={(v) => {
            if (v === 'free') setFree({ slide, cursor });
            if (v !== 'root') setA(Math.min(a, 9.9));
            setJob(v);
          }}
        />
        {job !== 'free' && (
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <LabeledSlider label="a" value={a} min={1} max={job === 'root' ? 100 : 9.9} step={step} displayValue={show(a)} onValueChange={setA} />
            {job !== 'root' && <LabeledSlider label="b" value={b} min={1} max={9.9} step={0.1} displayValue={show(b)} onValueChange={setB} tone="cyan" />}
          </div>
        )}
        {job === 'free' && <ActionButton onClick={() => setFree({ slide: 0, cursor: 0 })}>Close the rule</ActionButton>}
        <DemoCallout>
          {job === 'multiply'
            ? `Put the ${tens ? 'right' : 'left'} end of the C scale over ${show(a)} on D. Move the cursor to ${show(b)} on C. Below it on D, read ${show(onD, 3)}${tens ? `, and since the right end was used, multiply by ten: ${show(onD * 10, 3)}` : ''}. Exactly, ${show(a)} × ${show(b)} = ${show(exact, 6)}.`
            : job === 'divide'
              ? `Put ${show(b)} on C over ${show(a)} on D. Below the ${tens ? 'right' : 'left'} end of C, read ${show(onD, 3)} on D${tens ? `, which here stands for ${show(onD / 10, 3)}` : ''}. Exactly, ${show(a)} ÷ ${show(b)} = ${show(exact, 5)}.`
              : job === 'root'
                ? `Set the cursor to ${show(a)} on A, which squeezes 1 to 100 into the length where D has 1 to 10. Below it on D is the square root, ${show(onD, 3)}.`
                : `The cursor is at ${show(onD, 3)} on D, ${show(read('A', cursor), 3)} on A and ${fixed(cursor, 3)} on L, the logarithm.${readC ? ` It is at ${show(readC, 3)} on C, so it says ${show(read('D', end) / (slide < 0 ? 10 : 1), 3)} × ${show(readC, 3)} = ${show(onD, 3)}.` : ' The slide does not reach this far.'}`}
        </DemoCallout>
        <DemoNote>
          Drag the pale slide in the middle or the blue cursor, or use the arrow keys. On a real 25 cm rule, three settings each out by 0.1 mm put the answer out by about {show(readingError(0.1, 250) * 100, 2)}%, so three figures
          is the most one could ask for.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
