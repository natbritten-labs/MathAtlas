'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { closedOrbits, horseshoe, parseWord, rootWord, strips, wordOrbit, type Place } from '@/lib/chaos/stretch';
import { arrow, BOLD, Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, SMALL, Stage, TextField } from '../shared/kit';

const LIMIT = 10;
const frame = (w: number, h: number) => {
  const s = Math.min(w, h) - 44;
  const left = (w - s) / 2;
  return { s, left, X: (x: number) => left + x * s, Y: (y: number) => 20 + (1 - y) * s };
};
/** Smale's horseshoe: whatever word you type, some point of the square spells it for ever. */
export function HorseshoeDemo() {
  const [text, setText] = useState('LRR');
  const [depth, setDepth] = useState(3);
  const [step, setStep] = useState(0);
  const [bars, setBars] = useState(true);
  const [mine, setMine] = useState<Place | null>(null);
  const parsed = parseWord(text, 'LR', LIMIT);
  const word = typeof parsed === 'string' ? parsed : 'LRR';
  const orbit = wordOrbit(word);
  const root = rootWord(word);
  const k = step % orbit.length;
  // The path of a point the reader has put in the square, until it falls out.
  const path: Place[] = [];
  for (let p: Place | null = mine; p && path.length < 40; p = horseshoe(p[0], p[1])) path.push(p);
  const set = strips(depth);
  const band = (ctx: CanvasRenderingContext2D, f: ReturnType<typeof frame>) => {
    ctx.fillStyle = INK.calmSoft;
    for (const [a, b] of set) {
      ctx.fillRect(f.X(a), f.Y(1), Math.max(1, (b - a) * f.s), f.s);
      ctx.fillRect(f.X(0), f.Y(b), f.s, Math.max(1, (b - a) * f.s));
    }
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The square, and the orbit that spells your word">
          <Stage
            label="Unit square with the orbit of the typed word. Tap to let go of a point of your own."
            height={(w) => clamp(w, 280, 430)}
            pointer={{
              start: (px, py, w, h) => {
                const f = frame(w, h);
                setMine([clamp((px - f.left) / f.s, 0, 1), clamp(1 - (py - 20) / f.s, 0, 1)]);
                return {};
              },
              move: (px, py, _s, w, h) => {
                const f = frame(w, h);
                setMine([clamp((px - f.left) / f.s, 0, 1), clamp(1 - (py - 20) / f.s, 0, 1)]);
              },
            }}
            onKeyDown={(e) => {
              const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
              if (!d) return;
              e.preventDefault();
              setMine((m) => [clamp((m?.[0] ?? 0.3) + 0.01 * d[0], 0, 1), clamp((m?.[1] ?? 0.3) + 0.01 * d[1], 0, 1)]);
            }}
            draw={(ctx, w, h) => {
              const f = frame(w, h);
              if (bars) band(ctx, f);
              ctx.strokeStyle = INK.axis;
              ctx.strokeRect(f.left, f.Y(1), f.s, f.s);
              for (const x of [1 / 3, 2 / 3]) line(ctx, f.X(x), f.Y(0), f.X(x), f.Y(1), INK.axis, 1, [3, 4]);
              label(ctx, 'L', f.X(1 / 6), f.Y(1) - 9, INK.text, 'center', BOLD);
              label(ctx, 'falls out', f.X(1 / 2), f.Y(1) - 9, INK.dim, 'center', SMALL);
              label(ctx, 'R', f.X(5 / 6), f.Y(1) - 9, INK.text, 'center', BOLD);
              orbit.forEach((p, i) => {
                const q = orbit[(i + 1) % orbit.length];
                arrow(ctx, f.X(p[0]), f.Y(p[1]), f.X(q[0]), f.Y(q[1]), 'rgba(232,121,249,0.45)', 1.2, 7);
              });
              orbit.forEach((p, i) => disc(ctx, f.X(p[0]), f.Y(p[1]), i === k ? 7 : 4, INK.one));
              path.forEach((p, i) => {
                if (i) line(ctx, f.X(path[i - 1][0]), f.Y(path[i - 1][1]), f.X(p[0]), f.Y(p[1]), 'rgba(253,224,71,0.5)', 1.2);
                disc(ctx, f.X(p[0]), f.Y(p[1]), i ? 3 : 5.5, INK.two);
              });
            }}
          />
        </Panel>
        <Panel title="The same square after one turn: stretched and bent">
          <Stage
            label="The image of the square under the horseshoe map"
            height={(w) => clamp(w, 280, 430)}
            draw={(ctx, w, h) => {
              const s = (Math.min(w, h) - 44) * 0.78;
              const left = (w - s) / 2 - s * 0.1;
              const X = (x: number) => left + x * s;
              const Y = (y: number) => h / 2 + s / 2 - y * s;
              // The bent bar: a strip along the bottom, a half ring outside the square, a strip along the top.
              ctx.lineWidth = s / 3;
              ctx.strokeStyle = 'rgba(56,189,248,0.32)';
              ctx.beginPath();
              ctx.moveTo(X(0), Y(1 / 6));
              ctx.lineTo(X(1), Y(1 / 6));
              ctx.arc(X(1), Y(0.5), s / 3, Math.PI / 2, -Math.PI / 2, true);
              ctx.lineTo(X(0), Y(5 / 6));
              ctx.stroke();
              ctx.lineWidth = 1.2;
              ctx.strokeStyle = INK.axis;
              ctx.strokeRect(X(0), Y(1), s, s);
              label(ctx, 'was L', X(0.5), Y(1 / 6), INK.text, 'center', SMALL);
              label(ctx, 'was R', X(0.5), Y(5 / 6), INK.text, 'center', SMALL);
              label(ctx, 'outside', X(1.33), Y(0.5), INK.dim, 'center', SMALL);
              orbit.forEach((p, i) => disc(ctx, X(p[0]), Y(p[1]), i === (k + 1) % orbit.length ? 7 : 4, INK.one));
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one} dot>the orbit of your word</Key>
          <Key colour={INK.calm}>starts that stay for {depth} turns, forwards or backwards</Key>
          <Key colour={INK.two} dot>a point of your own: tap the square</Key>
        </Legend>
        <TextField label={`Your word, up to ${LIMIT} letters L and R`} value={text} onChange={(v) => { setText(v); setStep(0); }} problem={typeof parsed === 'string' ? null : parsed.problem} mono />
        <p className="break-all font-mono text-base">
          {[...word].map((c, i) => (
            <span key={i} className={i === k ? 'font-bold text-module' : 'text-muted-foreground'}>{c}</span>
          ))}
          <span className="text-muted-foreground"> and so on, for ever</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setStep((s) => s + 1)} primary>Turn once</ActionButton>
          <ToggleButton pressed={bars} onPressedChange={setBars}>Strips</ToggleButton>
          {mine ? <ActionButton onClick={() => setMine(null)}>Remove my point</ActionButton> : null}
        </div>
        <LabeledSlider label="Turns that the strips allow for" value={depth} min={1} max={6} onValueChange={setDepth} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={closedOrbits(root.length)} label={`different closed orbits of ${root.length} turn${root.length === 1 ? '' : 's'}`} />
          <DemoStat value={`${fmt(100 * (2 / 3) ** depth, 0)}%`} label={`of starts still inside after ${depth} turn${depth === 1 ? '' : 's'}`} />
        </div>
        <Callout>
          {mine
            ? path.length >= 40
              ? 'Your point is still inside after 40 turns, which means that you have hit the edge of the square or an extraordinary spot.'
              : `Your point spells ${path.slice(0, -1).map((p) => (p[0] < 0.5 ? 'L' : 'R')).join('') || 'nothing'} and then falls into the middle, after ${path.length - 1} turn${path.length === 2 ? '' : 's'}. Almost every start gets lost like this in the end. Those that never do form a dust, and all the words live there.`
            : root.length < word.length
              ? `Your word is ${root} said ${word.length / root.length} times, so the orbit is the one for ${root}.`
              : `This orbit visits the two sides in exactly your order and then starts again. Any word has one. So the horseshoe contains the outcome of every series of coin tosses, although it is an exact rule.`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
