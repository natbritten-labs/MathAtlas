'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { FILM_FPS, FILM_FRAMES, FILM_TIME, type Film, createFilm, filmArrow, halfEntropy, meanAndError, shootFrame } from '@/lib/thermo/reversal';
import { fitFrame, line, useVisible } from '../Gas/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { oddsText, useRedraw } from './shared';

/** Clips of one gas, shown either way round, and how much the picture itself says about the direction. */

const SIZES = [
  { value: 2, label: '2 discs' },
  { value: 5, label: '5' },
  { value: 20, label: '20' },
  { value: 200, label: '200' },
];
type Kind = 'special' | 'left alone';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'special', label: 'Begun in one half' },
  { value: 'left alone', label: 'Left alone for a long time' },
];
const MANY: Record<number, number> = { 2: 200, 5: 200, 20: 120, 200: 40 };
const PAUSE = 12; // frames held at the end before the film starts again

function makeFilms(n: number, kind: Kind, seed: number) {
  return { n, special: kind === 'special', seed, film: createFilm(n, kind === 'special', seed), ready: false, others: [] as number[], current: null as Film | null };
}

export function FilmPanel() {
  const [n, setN] = useState(20);
  const [kind, setKind] = useState<Kind>('special');
  const [reversed, setReversed] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [running, setRunning] = useState(true);
  const [frame, setFrame] = useState(0);
  const [busy, setBusy] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const seed = useRef(40);
  const ref = useRef<ReturnType<typeof makeFilms> | null>(null);
  ref.current ??= makeFilms(n, kind, seed.current);
  const s = ref.current;
  const clock = useRef(0);

  // Shoot this film first, then many more for the histogram.
  useChunkedLoop(
    (budget) => {
      const f = ref.current;
      if (!f) return false;
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        if (!f.ready) {
          f.ready = shootFrame(f.film);
        } else if (f.others.length < MANY[f.n]) {
          f.current ??= createFilm(f.n, f.special, 100_003 * (f.seed + 1) + f.others.length);
          if (shootFrame(f.current)) {
            f.others.push(filmArrow(f.current, false));
            f.current = null;
          }
        } else {
          redraw();
          return false;
        }
      }
      redraw();
      return true;
    },
    busy && visible,
    { budgetMs: 7, onDone: () => setBusy(false) },
  );

  const rebuild = (over: Partial<{ n: number; kind: Kind }> = {}) => {
    const next = { n, kind, ...over };
    seed.current++;
    ref.current = makeFilms(next.n, next.kind, seed.current);
    setFrame(0);
    clock.current = 0;
    setBusy(true);
    setRunning(true);
    redraw();
  };
  useAnimationLoop((dt) => {
    if (!s.ready) return;
    clock.current += dt * FILM_FPS;
    const steps = Math.floor(clock.current);
    if (steps < 1) return;
    clock.current -= steps;
    setFrame((f) => (f + steps) % (FILM_FRAMES + PAUSE));
  }, running && visible);

  const shown = Math.min(FILM_FRAMES - 1, frame);
  const index = reversed ? FILM_FRAMES - 1 - shown : shown;
  const arrow = s.ready ? filmArrow(s.film, reversed) : NaN;
  const leftNow = s.ready ? s.film.left[index] : NaN;
  const [mean, error] = meanAndError(s.others);
  const special = kind === 'special';

  const filmRef = useCanvas(
    (ctx, w, h) => {
      const { gas } = s.film;
      const f = fitFrame(gas.width, gas.height, 14, 14, w - 28, h - 28);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(f.x, f.y - gas.height * f.scale, gas.width * f.scale, gas.height * f.scale);
      line(ctx, f.x + (gas.width / 2) * f.scale, f.y, f.x + (gas.width / 2) * f.scale, f.y - gas.height * f.scale, INK.muted, 1, [3, 5]);
      const picture = s.film.frames[Math.min(index, s.film.frames.length - 1)];
      if (!s.ready || !picture) {
        label(ctx, 'shooting the film…', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const r = Math.max(2, gas.radius * f.scale);
      for (let i = 0; i < gas.n; i++) disc(ctx, f.x + picture[2 * i] * f.scale, f.y - picture[2 * i + 1] * f.scale, r, INK.measured);
      // Sprocket holes and the place in the film.
      for (let k = 0; k < Math.floor(w / 18); k++) {
        ctx.fillStyle = INK.grid;
        ctx.fillRect(5 + k * 18, 3, 8, 5);
        ctx.fillRect(5 + k * 18, h - 8, 8, 5);
      }
      if (shown === FILM_FRAMES - 1) label(ctx, 'end', w / 2, 20, INK.dim, 'center');
      if (revealed) label(ctx, reversed ? '◀ shown backwards' : '▶ shown as it was shot', f.x + 10, f.y - gas.height * f.scale + 14, INK.accent);
    },
    [tick, shown, index, revealed, n, kind],
  );

  const entropyRef = useCanvas(
    (ctx, w, h) => {
      const top = halfEntropy(n, Math.floor(n / 2));
      const plot = makePlot(w, h, [0, FILM_TIME], [-0.06 * top, 1.18 * top], { left: 50, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3], niceTicks(0, top, 4), { xLabel: 'time as shown', yLabel: 'S, in units of k', fmtY: (v) => fixed(v, top < 3 ? 1 : 0) });
      line(ctx, plot.left, plot.y(top), plot.left + plot.width, plot.y(top), INK.exact, 1.5, [6, 4]);
      if (!s.ready) return;
      const pts: [number, number][] = [];
      for (let k = 0; k <= shown; k++) pts.push([(k / (FILM_FRAMES - 1)) * FILM_TIME, halfEntropy(n, s.film.left[reversed ? FILM_FRAMES - 1 - k : k])]);
      drawCurve(ctx, plot, pts, INK.entropy, 2.5);
      const last = pts[pts.length - 1];
      disc(ctx, plot.x(last[0]), plot.y(last[1]), 4, INK.text);
    },
    [tick, shown, reversed, n, kind],
  );

  const histRef = useCanvas(
    (ctx, w, h) => {
      const reach = Math.max(1.2 * halfEntropy(n, Math.floor(n / 2)), 1);
      const bins = n === 2 ? 5 : n === 5 ? 11 : 31;
      const width = (2 * reach) / bins;
      const counts = new Float64Array(bins);
      const mirrored = new Float64Array(bins);
      for (const v of s.others) {
        counts[Math.min(bins - 1, Math.max(0, Math.floor((v + reach) / width)))]++;
        mirrored[Math.min(bins - 1, Math.max(0, Math.floor((-v + reach) / width)))]++;
      }
      const total = Math.max(1, s.others.length);
      const top = 1.15 * Math.max(0.1, ...Array.from(counts, (c) => c / total));
      const plot = makePlot(w, h, [-reach, reach], [0, top], { left: 50, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(-reach, reach, 4), niceTicks(0, top, 3), { xLabel: 'entropy change over the film, k', yLabel: 'share of films', fmtX: (v) => fixed(v, reach < 2 ? 1 : 0), fmtY: (v) => fixed(v, top < 0.3 ? 2 : 1) });
      for (let b = 0; b < bins; b++) {
        const x0 = plot.x(-reach + b * width);
        const x1 = plot.x(-reach + (b + 1) * width);
        const base = plot.top + plot.height;
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = INK.measured;
        ctx.fillRect(x0 + 1, plot.y(counts[b] / total), Math.max(1, (x1 - x0) / 2 - 1), base - plot.y(counts[b] / total));
        ctx.fillStyle = INK.other;
        ctx.fillRect((x0 + x1) / 2, plot.y(mirrored[b] / total), Math.max(1, (x1 - x0) / 2 - 1), base - plot.y(mirrored[b] / total));
        ctx.globalAlpha = 1;
      }
      if (Number.isFinite(arrow) && revealed) line(ctx, plot.x(arrow), plot.top, plot.x(arrow), plot.top + plot.height, INK.accent, 2, [4, 3]);
    },
    [tick, n, kind, revealed, reversed, s.others.length],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={filmRef} className="h-[250px] w-full sm:h-[320px]" role="img" aria-label={`A film of ${n} discs in a box. ${revealed ? (reversed ? 'It is being shown backwards.' : 'It is being shown forwards.') : ''}`} />
        <div className="grid md:grid-cols-2">
          <canvas ref={entropyRef} className="h-[210px] w-full" role="img" aria-label="Entropy of the two halves as the film is shown." />
          <canvas ref={histRef} className="h-[210px] w-full" role="img" aria-label="Entropy change over many films, as shot and reversed." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              setReversed((v) => !v);
              setFrame(0);
              setRunning(true);
            }}
          >
            Turn the film round
          </ActionButton>
          <ActionButton
            onClick={() => {
              setReversed(Math.random() < 0.5);
              setRevealed(false);
              setFrame(0);
              setRunning(true);
            }}
          >
            Shuffle the direction
          </ActionButton>
          <ToggleButton pressed={revealed} onPressedChange={setRevealed}>
            Say which way it is running
          </ToggleButton>
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => setFrame((f) => (f + 1) % FILM_FRAMES)}
            onReset={() => rebuild()}
            resetLabel="Shoot another"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={SIZES}
            value={n}
            onValueChange={(value) => {
              setN(value);
              rebuild({ n: value });
            }}
            aria-label="Number of discs"
          />
          <OptionGroup
            options={KINDS}
            value={kind}
            onValueChange={(value) => {
              setKind(value);
              rebuild({ kind: value });
            }}
            aria-label="How the gas was prepared"
          />
        </div>
        <LabeledSlider
          label="Frame"
          value={shown}
          displayValue={`${shown + 1} of ${FILM_FRAMES}`}
          min={0}
          max={FILM_FRAMES - 1}
          onValueChange={(v) => {
            setRunning(false);
            setFrame(v);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(leftNow) ? `${leftNow} | ${n - leftNow}` : '—'} label="discs in the two halves now" />
          <DemoStat value={Number.isFinite(arrow) ? `${fixed(arrow, 2)} k` : '—'} label="entropy change, start to end, as shown" tone="purple" />
          <DemoStat
            value={!special ? 'even' : Number.isFinite(arrow) ? oddsText(arrow) : '—'}
            label={special ? 'odds, e^ΔS, that it ran this way: one end was set up, the rest left to run' : 'odds that it ran this way: nothing was set up, so neither way is likelier'}
            tone="rose"
          />
          <DemoStat value={Number.isFinite(error) ? `${fixed(mean, 2)} ± ${fixed(error, 2)}` : '—'} label={`average change over ${s.others.length} films, as shot`} />
        </div>
        <DemoCallout>
          {!special
            ? n <= 5
              ? 'Left alone, the gas has no before or after. The count wanders up and down, a single film may happen to rise or fall a little, and over many films it averages to nothing. Turn it round and look again.'
              : 'Left alone, a crowd looks the same both ways. Each disc obeys Newton in both films; nothing in the picture can tell you which is which, and over many films the change averages to nothing.'
            : n === 2
              ? 'Two discs, begun in one half. The backward film, with both ending up in one half, is something two discs do quite often by themselves. Even knowing how it was set up, the odds are slight.'
              : n === 5
                ? 'Five discs begun in one half. Backwards, five discs drift into one half: unusual, and hardly a miracle. You would bet, and sometimes lose.'
                : n === 20
                  ? 'Twenty discs, and one direction looks wrong at once. Every collision in it is legal. It is only that twenty discs very seldom do that unless somebody arranges it.'
                  : 'Two hundred discs. Nobody who has seen a gas would hesitate, and the odds against the backward film are a number of some sixty digits. Yet no disc, anywhere in either film, does anything remarkable.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>entropy of the two halves</Key>
          <Key colour={INK.exact} dashed>
            its largest possible value
          </Key>
          <Key colour={INK.measured}>many films as shot</Key>
          <Key colour={INK.other}>the same films reversed</Key>
          {revealed && <Key colour={INK.accent} dashed>this film, as shown</Key>}
        </Legend>
        <DemoNote>
          The exactly reversible gas of the first demo, k = 1. S is the logarithm of the number of ways to choose which labelled discs are in which half. The odds
          suppose that one end of the film was prepared, with all arrangements of that count equally likely, and that both directions were equally likely
          beforehand; they ignore the small room that discs deny each other. For a gas left alone, with neither end prepared, the odds are exactly even whatever a single film does.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
