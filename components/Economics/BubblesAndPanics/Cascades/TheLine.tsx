'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { FONT, TINY, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { mulberry32 } from '@/lib/economics/supply-and-demand/markets';
import { cascadeOf, createLine, nextPerson, publicBelief, releasePublicSignal, type Choice, type Line } from '@/lib/economics/bubbles-and-panics/cascades';
import { STATE } from '../shared/colors';

/**
 * A line of twenty people guessing which of two urns is in front of them:
 * one mostly cyan balls, one mostly pink. Each privately draws a ball (the
 * card above their head, which only we can peek at) and announces a guess
 * that everyone after them hears. The bar at the top is the public belief:
 * what someone who has heard every announcement so far, but drawn nothing,
 * would believe. Once it passes the marks at q and 1 − q, one private ball
 * can no longer outweigh it, everyone copies, and the bar freezes: a
 * cascade. Releasing public information drops a report into the line that
 * can push the belief back into the zone where people listen to their own
 * signals again.
 */

const HEIGHT = 330;
const LENGTH = 20;
/** seconds per person while playing */
const STEP = 0.85;

interface Release {
  /** number of people before the report */
  at: number;
  says: Choice;
}

function truthFor(seed: number): Choice {
  return mulberry32(seed * 31 + 7)() < 0.5 ? 'A' : 'B';
}

function newLine(q: number, seed: number) {
  return createLine({ q, truth: truthFor(seed), seed });
}

/** The next seed after `from` whose first eight people lock into the wrong cascade. */
function wrongHerdSeed(q: number, from: number) {
  for (let s = from + 1; s < from + 2000; s++) {
    const line = newLine(q, s);
    for (let k = 0; k < 8; k++) nextPerson(line);
    const c = cascadeOf(line.evidence);
    if (c && c !== line.truth) return s;
  }
  return from + 1;
}

export function TheLine() {
  const [q, setQ] = useState(0.65);
  const [accuracy, setAccuracy] = useState(0.85);
  const [seed, setSeed] = useState(4);
  const [peek, setPeek] = useState(true);
  const [showTruth, setShowTruth] = useState(false);
  const [playing, setPlaying] = useState(false);
  const lineRef = useRef<Line>(newLine(0.65, 4));
  const releasesRef = useRef<Release[]>([]);
  const beliefRef = useRef(0.5);
  /** time since the latest person decided, for the pop animation */
  const popRef = useRef(1);
  const clockRef = useRef(0);
  const [version, setVersion] = useState(0);
  /** the needle or the latest figure is still moving */
  const [settling, setSettling] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const bump = () => {
    setVersion((v) => v + 1);
    setSettling(true);
  };

  function reset(nextSeed: number, nextQ = q) {
    lineRef.current = newLine(nextQ, nextSeed);
    releasesRef.current = [];
    popRef.current = 1;
    setSeed(nextSeed);
    setShowTruth(false);
    bump();
  }

  function step() {
    const line = lineRef.current;
    if (line.people.length >= LENGTH) return false;
    nextPerson(line);
    popRef.current = 0;
    bump();
    return true;
  }

  const line = lineRef.current;
  const belief = publicBelief(line.evidence, line.q);

  useAnimationFrame((dt) => {
    popRef.current = Math.min(1, popRef.current + dt * 2.5);
    beliefRef.current += (belief - beliefRef.current) * (1 - Math.exp(-dt * 6));
    if (!playing && popRef.current >= 1 && Math.abs(belief - beliefRef.current) < 1e-3) {
      beliefRef.current = belief;
      setSettling(false);
    }
    if (playing) {
      clockRef.current += dt;
      if (clockRef.current >= STEP) {
        clockRef.current = 0;
        if (!step()) setPlaying(false);
      }
    }
    redraw();
  }, visible && (playing || settling));

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const L = lineRef.current;
      // public belief bar
      const bx = 34;
      const bw = width - 68;
      const by = 34;
      const bh = 18;
      const b = beliefRef.current;
      const lo = 1 - L.q;
      const hi = L.q;
      ctx.fillStyle = 'rgba(244, 114, 182, 0.16)';
      ctx.fillRect(bx, by, bw * lo, bh);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.fillRect(bx + bw * hi, by, bw * (1 - hi), bh);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.fillRect(bx + bw * lo, by, bw * (hi - lo), bh);
      for (const v of [lo, hi]) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(bx + bw * v, by - 4);
        ctx.lineTo(bx + bw * v, by + bh + 4);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawScreenText(ctx, 'cascade', bx + 4, by + bh / 2, { color: STATE.B, baseline: 'middle', font: TINY });
      drawScreenText(ctx, 'cascade', bx + bw - 4, by + bh / 2, { color: STATE.A, baseline: 'middle', align: 'right', font: TINY });
      drawScreenText(ctx, 'people follow their own ball', bx + bw / 2, by + bh / 2, { color: ECON.muted, baseline: 'middle', align: 'center', font: TINY });
      drawScreenText(ctx, 'pink', bx - 6, by + bh / 2, { color: STATE.B, baseline: 'middle', align: 'right', font: TINY });
      drawScreenText(ctx, 'cyan', bx + bw + 6, by + bh / 2, { color: STATE.A, baseline: 'middle', font: TINY });
      const nx = bx + bw * b;
      const locked = cascadeOf(L.evidence);
      ctx.save();
      ctx.shadowColor = locked ? STATE[locked] : '#ffffff';
      ctx.shadowBlur = locked ? 16 : 6;
      ctx.fillStyle = locked ? STATE[locked] : '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(nx - 3, by - 6, 6, bh + 12, 3);
      ctx.fill();
      ctx.restore();
      drawScreenText(ctx, `Public belief that the urn is mostly cyan: ${Math.round(b * 100)}%`, bx, 10, { color: ECON.text, font: FONT });
      drawScreenText(ctx, showTruth ? `Truth: mostly ${L.truth === 'A' ? 'cyan' : 'pink'}` : 'Truth: hidden', bx + bw, 10, {
        color: showTruth ? STATE[L.truth] : ECON.muted,
        align: 'right',
        font: FONT,
      });
      // the line of people, with any public reports slotted in
      const perRow = width >= 640 ? LENGTH : LENGTH / 2;
      const rows = LENGTH / perRow;
      const rowH = (height - 110) / rows;
      const slotW = (width - 40) / perRow;
      const pos = (i: number): [number, number] => [20 + ((i % perRow) + 0.5) * slotW, 96 + Math.floor(i / perRow) * rowH + rowH * 0.42];
      const s = Math.min(1, slotW / 34, rowH / 90);
      for (let i = 0; i < LENGTH; i++) {
        const [x, y] = pos(i);
        const person = L.people[i];
        const latest = i === L.people.length - 1;
        const pop = latest ? popRef.current : 1;
        if (!person) {
          figure(ctx, x, y, s, 'rgba(148, 163, 184, 0.18)');
          if (i === L.people.length) drawScreenText(ctx, 'next', x, y + 30 * s, { color: ECON.muted, align: 'center', font: TINY });
          continue;
        }
        // private ball above the head
        const sig = STATE[person.signal];
        ctx.fillStyle = peek ? sig : 'rgba(148, 163, 184, 0.3)';
        ctx.beginPath();
        ctx.arc(x, y - 30 * s, 5.5 * s, 0, Math.PI * 2);
        ctx.fill();
        if (!peek) drawScreenText(ctx, '?', x, y - 30 * s, { color: ECON.background, align: 'center', baseline: 'middle', font: TINY });
        // the announced choice
        const col = STATE[person.choice];
        ctx.save();
        if (latest) {
          ctx.shadowColor = col;
          ctx.shadowBlur = 18 * (1 - pop) + 6;
        }
        figure(ctx, x, y, s * (1 + 0.25 * Math.sin(Math.PI * pop)), col, person.informative ? 1 : 0.6);
        ctx.restore();
        if (peek && person.choice !== person.signal) {
          // a copier: went against their own ball
          ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.arc(x, y - 4 * s, 15 * s, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        drawScreenText(ctx, String(i + 1), x, y + 26 * s, { color: ECON.muted, align: 'center', font: TINY });
      }
      for (const r of releasesRef.current) {
        const i = Math.min(LENGTH - 1, r.at);
        const [x, y] = pos(i);
        const rx = r.at % perRow === 0 ? x - slotW / 2 + 2 : x - slotW / 2;
        ctx.save();
        ctx.shadowColor = ECON.price;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = ECON.price;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rx, y - 40 * s);
        ctx.lineTo(rx, y + 18 * s);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = STATE[r.says];
        ctx.beginPath();
        ctx.arc(rx, y - 44 * s, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      drawScreenText(ctx, '● private ball (only we can see it)   ◌ went against own ball   ┃ public report', 20, height - 16, { color: ECON.muted, font: TINY });
    },
    [peek, showTruth, version]
  );

  const n = line.people.length;
  const locked = cascadeOf(line.evidence);
  const copiers = line.people.filter((p) => p.choice !== p.signal).length;
  const lastRelease = releasesRef.current[releasesRef.current.length - 1];
  const last = line.people[n - 1];
  const colour = (c: Choice) => (c === 'A' ? 'cyan' : 'pink');

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`${n} of ${LENGTH} people have guessed: ${line.people.map((p) => colour(p.choice)).join(', ') || 'none yet'}. Public belief in cyan ${Math.round(
            belief * 100
          )}%.${locked ? ` A cascade on ${colour(locked)} has started.` : ''}`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${n} / ${LENGTH}`} label="people so far" />
          <DemoStat value={`${Math.round(belief * 100)}%`} label="public belief in cyan" tone="cyan" />
          <DemoStat value={locked ? `on ${colour(locked)}` : 'none'} label="cascade" alarming={!!locked && showTruth && locked !== line.truth} tone="rose" />
          <DemoStat value={copiers} label="went against their own ball" tone="amber" />
        </div>
        <DemoCallout>
          {n === 0 ? (
            <>
              Each ball matches the urn with probability {Math.round(q * 100)}%. Press Play and watch the first few people:
              their guesses simply reveal their balls, and the public belief moves with each one.
            </>
          ) : lastRelease && lastRelease.at === n && !locked ? (
            <>
              A public report saying “{colour(lastRelease.says)}” has pulled the belief back into the middle. The next people
              trust their own balls again, so their guesses carry information once more.
            </>
          ) : locked ? (
            <>
              Two more guesses on one side than the other, and the belief is past the mark: even someone whose ball says{' '}
              {colour(locked === 'A' ? 'B' : 'A')} is better off guessing {colour(locked)}. From here every guess is a copy,
              the bar stops moving, and the line learns nothing more.{' '}
              {showTruth ? (locked === line.truth ? 'This time the herd is right.' : 'And this herd is wrong.') : 'Is the herd right? Reveal the truth.'} Release
              public information to see how fragile it is.
            </>
          ) : last ? (
            <>
              Person {n} drew {colour(last.signal)} and guessed {colour(last.choice)}. While the belief stays between the marks,
              everyone follows their own ball, so each guess is new evidence.
            </>
          ) : null}
        </DemoCallout>
        <Playback
          playing={playing}
          onPlayingChange={(on) => {
            if (on && n >= LENGTH) reset(seed + 1);
            clockRef.current = STEP;
            setPlaying(on);
          }}
          onStep={() => step()}
          stepLabel="Next person"
          onReset={() => {
            setPlaying(false);
            reset(seed + 1);
          }}
          resetLabel="New line"
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            tone="amber"
            primary
            disabled={n >= LENGTH}
            onClick={() => {
              const says = releasePublicSignal(lineRef.current, accuracy);
              releasesRef.current.push({ at: n, says });
              bump();
            }}
          >
            Release public information
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              reset(wrongHerdSeed(q, seed));
            }}
          >
            Find a wrong herd
          </ActionButton>
          <ToggleButton pressed={peek} onPressedChange={setPeek}>
            Peek at private balls
          </ToggleButton>
          <ToggleButton pressed={showTruth} onPressedChange={setShowTruth}>
            Reveal the truth
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Chance each private ball matches the urn (q)"
            value={q}
            displayValue={`${Math.round(q * 100)}%`}
            min={0.55}
            max={0.9}
            step={0.05}
            onValueChange={(v) => {
              setQ(v);
              setPlaying(false);
              reset(seed, v);
            }}
          />
          <LabeledSlider
            label="Accuracy of the public report"
            value={accuracy}
            displayValue={`${Math.round(accuracy * 100)}%`}
            min={0.6}
            max={0.95}
            step={0.05}
            tone="amber"
            onValueChange={setAccuracy}
          />
        </div>
        <DemoNote>
          Everyone uses Bayes’ rule on what they have heard plus their own ball. Someone exactly torn follows their own ball. A
          report with accuracy a counts as ln(a ÷ (1 − a)) ÷ ln(q ÷ (1 − q)) private balls; at the default settings, about 2.8.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** A standing figure, head and body, scaled by s. */
function figure(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - 14 * s, 5.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - 6 * s, y - 7 * s, 12 * s, 22 * s, 5 * s);
  ctx.fill();
  ctx.globalAlpha = 1;
}
