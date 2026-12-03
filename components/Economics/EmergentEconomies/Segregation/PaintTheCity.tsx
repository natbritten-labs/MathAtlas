'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  EMPTY,
  GROUP_A,
  GROUP_B,
  checkerboardCity,
  createCity,
  discontented,
  measureCity,
  schellingStep,
  type City,
  type MoveRule,
} from '@/lib/economics/emergent-economies/schelling';
import { makeRng } from '@/lib/economics/emergent-economies/stats';
import { Playback } from '../shared/Playback';
import { pct, useOnScreen, usePaint, useThrottle } from '../shared/sim';
import { drawCity, ofEight, updateGlow } from './cityView';

/**
 * Paint your own city. Start from the perfectly integrated checkerboard,
 * where everyone has exactly half like neighbours, knock out a few lots and
 * watch it unravel. Give the two groups different thresholds to see how
 * one group's stronger preference shapes the whole map, or paint residents
 * in by hand and let them sort themselves out.
 */

const SIZE = 24;
const HEIGHT = 440;
type Tool = 'a' | 'b' | 'empty';
const TOOL_VALUE: Record<Tool, number> = { a: GROUP_A, b: GROUP_B, empty: EMPTY };

export function PaintTheCity() {
  const [tool, setTool] = useState<Tool>('empty');
  const [ta, setTa] = useState(0.5);
  const [tb, setTb] = useState(0.5);
  const [rule, setRule] = useState<MoveRule>('random');
  const [playing, setPlaying] = useState(false);
  const cityRef = useRef<City>(checkerboardCity(SIZE, 0));
  const glowRef = useRef(new Float32Array(SIZE * SIZE));
  const gridRef = useRef({ x: 0, y: 0, side: 1 });
  const seedRef = useRef(100);
  const [version, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const throttle = useThrottle();
  const thresholds = [ta, tb] as const;

  const bump = () => setVersion((v) => v + 1);

  function load(city: City) {
    cityRef.current = city;
    glowRef.current.fill(0);
    bump();
  }

  useAnimationFrame((dt) => {
    const arrivals = schellingStep(cityRef.current, { thresholds, rule }, 4);
    updateGlow(glowRef.current, dt, arrivals);
    redraw();
    throttle(dt, bump);
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const side = Math.min(width - 20, height - 20);
      const x = (width - side) / 2;
      gridRef.current = { x, y: 10, side };
      drawCity(ctx, cityRef.current, x, 10, side, thresholds, glowRef.current);
    },
    [ta, tb, version]
  );

  const paint = usePaint((px, py) => {
    const { x, y, side } = gridRef.current;
    const cx = Math.floor(((px - x) / side) * SIZE);
    const cy = Math.floor(((py - y) / side) * SIZE);
    if (cx < 0 || cy < 0 || cx >= SIZE || cy >= SIZE) return;
    const i = cy * SIZE + cx;
    const v = TOOL_VALUE[tool];
    if (cityRef.current.cells[i] === v) return;
    cityRef.current.cells[i] = v;
    glowRef.current[i] = v === EMPTY ? 0 : 0.8;
    redraw();
    bump();
  });

  const city = cityRef.current;
  const m = measureCity(city, thresholds);
  const unhappy = discontented(city, thresholds);
  let unhappyA = 0;
  let unhappyB = 0;
  let empties = 0;
  for (const i of unhappy) if (city.cells[i] === GROUP_A) unhappyA++; else unhappyB++;
  for (const c of city.cells) if (c === EMPTY) empties++;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair"
          style={{ height: HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`A ${SIZE} by ${SIZE} city you can paint. ${unhappyA} cyan and ${unhappyB} coral residents are discontented; ${empties} lots are empty.`}
          {...paint}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={unhappyA} label="discontented cyan residents" tone="cyan" />
          <DemoStat value={unhappyB} label="discontented coral residents" tone="rose" />
          <DemoStat value={pct(m.similarity)} label="like neighbours, on average" />
        </div>
        <DemoCallout>
          {empties === 0 ? (
            <>
              With no empty lots nobody can move, whatever they feel. On the checkerboard every resident has exactly 4 like
              neighbours out of 8. Choose the eraser and knock out a few lots, then press Play.
            </>
          ) : unhappy.length === 0 ? (
            <>Everyone is content with their neighbours, at least for now. Paint, erase, or raise a threshold to disturb the peace.</>
          ) : (
            <>
              {unhappy.length} residents are discontented (hollow tiles). Each one that moves changes the count for up to eight
              neighbours, which is how a few empty lots can unravel an integrated pattern.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Paint with</span>
          <OptionGroup
            aria-label="Painting tool"
            options={[
              { value: 'a' as const, label: 'cyan residents', tone: 'cyan' },
              { value: 'b' as const, label: 'coral residents', tone: 'rose' },
              { value: 'empty' as const, label: 'eraser (empty lot)' },
            ]}
            value={tool}
            onValueChange={setTool}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Cyan residents want at least" value={Math.round(ta * 100)} displayValue={`${pct(ta)} (${ofEight(ta)})`} min={0} max={90} step={1} tone="cyan" onValueChange={(v) => setTa(v / 100)} />
          <LabeledSlider label="Coral residents want at least" value={Math.round(tb * 100)} displayValue={`${pct(tb)} (${ofEight(tb)})`} min={0} max={90} step={1} tone="rose" onValueChange={(v) => setTb(v / 100)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Start from</span>
          <ActionButton onClick={() => load(checkerboardCity(SIZE, 0))}>Integrated checkerboard</ActionButton>
          <ActionButton
            onClick={() => {
              const rng = makeRng(seedRef.current++);
              const c = cityRef.current;
              for (let k = 0; k < 12; k++) c.cells[rng.int(c.cells.length)] = EMPTY;
              bump();
            }}
          >
            Empty 12 random lots
          </ActionButton>
          <ActionButton onClick={() => load(createCity(SIZE, { vacancy: 0.12, seed: seedRef.current++ }))}>Random mix</ActionButton>
          <ActionButton onClick={() => load(createCity(SIZE, { vacancy: 1, seed: 1 }))}>Empty city</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Movers go to</span>
          <OptionGroup
            aria-label="Where discontented residents move"
            options={[
              { value: 'random' as const, label: 'any empty lot' },
              { value: 'content' as const, label: 'a lot where they’d be content' },
            ]}
            value={rule}
            onValueChange={setRule}
          />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={() => {
            const arrivals = schellingStep(cityRef.current, { thresholds, rule });
            updateGlow(glowRef.current, 0.2, arrivals);
            bump();
          }}
          stepLabel="One round"
          onReset={() => {
            setPlaying(false);
            load(checkerboardCity(SIZE, 0));
          }}
        />
        <DemoNote>
          Drag on the grid to paint (keyboard users can use the starting patterns above). Try the two groups with different
          thresholds: when only one group is choosy, the other never moves, so the sorting is weaker and slower and some of the
          choosy group are left searching. Twelve empty lots are enough to unravel the checkerboard into large districts at 50%.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
