'use client';

import React, { useMemo, useRef, useState } from 'react';
import { liveIn, newBoard, stepBoard } from '@/lib/cellular-automata/board';
import { mulberry } from '@/lib/cellular-automata/random';
import { NAMED_RULES, parseRule, ruleText, sameRule } from '@/lib/cellular-automata/rules';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, Legend, OptionGroup, PlayButtons, Swatch, ToggleButton, rgb, share, useStepper, useStill, useTick, useWide } from '../shared/Kit';

const COLOURS = [GROUND, rgb(INK.other), rgb(INK.live)];
type Start = 'soup' | 'sparse' | 'patch' | 'clear';

export function RuleWorkshop() {
  const wide = useWide();
  const [w, h] = wide ? [176, 92] : [84, 84];
  const [rule, setRule] = useState(() => parseRule('B3/S23')!);
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [tick, redraw] = useTick();
  const seed = useRef(1);
  const fill = (start: Start) => {
    const b = newBoard(w, h);
    const random = mulberry(seed.current++);
    if (start !== 'clear') {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const near = Math.abs(x - w / 2) < 5 && Math.abs(y - h / 2) < 5;
        if (random() < (start === 'soup' ? 0.45 : start === 'sparse' ? 0.07 : near ? 0.5 : 0)) b.cells[y * w + x] = 2;
      }
    }
    return b;
  };
  const first = useMemo(() => fill('soup'), [w, h]); // eslint-disable-line react-hooks/exhaustive-deps
  const board = useRef(first);
  if (board.current.width !== w) board.current = first;
  const b = board.current;
  const recent = useRef<number[]>([]);
  const step = () => {
    stepBoard(board.current, rule);
    recent.current = [...recent.current.slice(-19), (board.current.born + board.current.died) / (w * h)];
  };
  useStepper(18, running, box, step, redraw, 3);
  const restart = (s: Start) => {
    board.current = fill(s);
    recent.current = [];
    redraw();
  };
  const known = NAMED_RULES.find((r) => sameRule(parseRule(r.rule)!, rule));
  const full = liveIn(b) / (w * h);
  const busy = recent.current.length ? recent.current.reduce((x, y) => x + y, 0) / recent.current.length : null;
  const flip = (list: 'birth' | 'survive', n: number) => {
    setRule({ ...rule, [list]: rule[list] ^ (1 << n) });
    recent.current = [];
  };
  const list = (mask: number) => {
    const all = [...Array(9).keys()].filter((n) => (mask >> n) & 1);
    return all.length === 0 ? 'never' : all.length === 1 ? `with ${all[0]}` : `with ${all.slice(0, -1).join(', ')} or ${all[all.length - 1]}`;
  };
  return (
    <DemoFrame>
      <CellBoard
        width={w}
        height={h}
        read={() => board.current.cells}
        colours={COLOURS}
        redraw={tick}
        label="A board of cells that follows the rule below. Draw on it to add cells."
        boxRef={box}
        onPaint={(x, y) => {
          board.current.cells[y * w + x] = 2;
          redraw();
        }}
      />
      <DemoControls>
        <Legend>
          <Swatch colour={INK.other}>born in this step</Swatch>
          <Swatch colour={INK.live}>older</Swatch>
          <span>Step {b.generation.toLocaleString('en-US')}. Opposite edges are joined.</span>
        </Legend>
        <OptionGroup aria-label="Rule" value={known?.id ?? 'own'} onValueChange={(id) => { const r = NAMED_RULES.find((q) => q.id === id); if (r) { setRule(parseRule(r.rule)!); recent.current = []; } }} options={[...NAMED_RULES.map((r) => ({ value: r.id, label: r.name })), ...(known ? [] : [{ value: 'own', label: 'Yours' }])]} />
        {(['birth', 'survive'] as const).map((kind) => (
          <div key={kind}>
            <div className="mb-1 text-xs text-muted-foreground">{kind === 'birth' ? 'A dead cell is born with this many live neighbours' : 'A live cell stays alive with this many'}</div>
            <div className="flex flex-wrap gap-1">
              {[...Array(9).keys()].map((n) => (
                <ToggleButton key={n} pressed={!!((rule[kind] >> n) & 1)} onPressedChange={() => flip(kind, n)} aria-label={`${kind === 'birth' ? 'Born' : 'Stays alive'} with ${n}`}>{n}</ToggleButton>
              ))}
            </div>
          </div>
        ))}
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { step(); redraw(); }}>One step</ActionButton>
          <ActionButton onClick={() => restart('soup')}>Full soup</ActionButton>
          <ActionButton onClick={() => restart('sparse')}>Thin soup</ActionButton>
          <ActionButton onClick={() => restart('patch')}>Small patch</ActionButton>
          <ActionButton onClick={() => restart('clear')}>Empty</ActionButton>
        </PlayButtons>
        <DemoCallout>
          <strong>{ruleText(rule)}.</strong> A dead cell is born {list(rule.birth)}{rule.birth ? ' live neighbours' : ''}. A live cell stays alive {list(rule.survive)}. {known ? `${known.note} ` : ''}
          {full === 0 ? 'The board is empty now.' : busy === null ? `Now ${share(full)} of the board is alive.` : busy === 0 ? `Nothing has changed for a while, with ${share(full)} of the board alive.` : `Now ${share(full)} of the board is alive, and about ${busy < 0.001 ? 'one cell in a thousand or fewer' : share(busy, busy < 0.1 ? 1 : 0)} changes at each step.`}
        </DemoCallout>
        <DemoNote>There are 2<sup>18</sup> = 262,144 rules of this kind. Draw on the board with a finger, a mouse, or the arrow keys and Space.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
