'use client';

import { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { parseWord, wordExponent } from '@/lib/chaos/stretch';
import { Callout, clamp, disc, fmt, INK, KeepPoint, Key, label, Legend, line, paste, picture, SMALL, Stage, TextField } from '../shared/kit';

interface View { x: number; y: number; span: number }
const WHOLE: View = { x: 2, y: 2, span: 2 };
const SAVED: { word: string; name: string; view: View }[] = [
  { word: 'BBBBBBAAAAAA', name: 'BBBBBBAAAAAA', view: { x: 2.65, y: 3.2, span: 0.8 } },
  { word: 'AB', name: 'AB', view: { x: 2.8, y: 2.8, span: 1.2 } },
  { word: 'AABAB', name: 'AABAB', view: { x: 2.4, y: 2.4, span: 1.6 } },
];
const FINEST = 0.0005;
const SIDES = [60, 120, 240, 480];
/** Order runs from white (strongest) through teal to black, chaos from black to fuchsia. */
function tint(e: number): [number, number, number] {
  if (e > 0) {
    const t = Math.min(1, e / 0.7) ** 0.6;
    return [25 + 215 * t, 12 + 100 * t, 45 + 205 * t];
  }
  const t = Math.min(1, -e / 2.2) ** 0.55;
  return t < 0.75 ? [8 + 40 * t, 14 + 225 * t, 26 + 215 * t] : [38 + 860 * (t - 0.75), 183 + 270 * (t - 0.75), 187 + 260 * (t - 0.75)];
}
/** The logistic rule with a dial that follows a word: every word has a picture of its own. */
export function WordFractalDemo() {
  const [text, setText] = useState(SAVED[0].word);
  const [view, setView] = useState<View>(SAVED[0].view);
  const [at, setAt] = useState<[number, number]>([3.05, 3.72]);
  const [image, setImage] = useState<{ canvas: HTMLCanvasElement | null; side: number; view: View } | null>(null);
  const parsed = parseWord(text);
  const word = typeof parsed === 'string' ? parsed : null;
  const kept = useRef(SAVED[0].word);
  if (word) kept.current = word;
  const shown = kept.current;
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    // Coarse first, then finer, a few rows at a time so that the page stays awake.
    const go = (k: number) => {
      const n = SIDES[k];
      const values = new Float32Array(n * n);
      let j = 0;
      const slice = () => {
        if (!live) return;
        const until = Date.now() + 14;
        while (j < n && Date.now() < until) {
          for (let i = 0; i < n; i++) values[j * n + i] = wordExponent(shown, view.x + ((i + 0.5) / n) * view.span, view.y + (1 - (j + 0.5) / n) * view.span, 160, 60);
          j++;
        }
        if (j < n) return void (timer = setTimeout(slice, 0));
        const canvas = picture(n, n, (d) => {
          for (let q = 0; q < n * n; q++) {
            const c = tint(values[q]);
            d.set([c[0], c[1], c[2], 255], 4 * q);
          }
        });
        setImage({ canvas, side: n, view });
        if (k + 1 < SIDES.length) timer = setTimeout(() => go(k + 1), 0);
      };
      slice();
    };
    timer = setTimeout(() => go(0), 40);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [shown, view]);
  const e = wordExponent(shown, at[0], at[1], 6000, 1000);
  const move = (x: number, y: number) => setAt([clamp(x, view.x, view.x + view.span), clamp(y, view.y, view.y + view.span)]);
  const zoom = (k: number) => {
    const span = clamp(view.span * k, FINEST, 2);
    setView({ x: clamp(at[0] - span / 2, 2, 4 - span), y: clamp(at[1] - span / 2, 2, 4 - span), span });
  };
  const digits = view.span > 0.5 ? 2 : view.span > 0.02 ? 3 : 5;
  const busy = !image || image.view !== view || image.side < SIDES[SIDES.length - 1];
  return (
    <DemoFrame>
      <Stage
        label={`Exponent for the word ${shown}, with dial A across and dial B up`}
        height={(w) => Math.min(w, 620)}
        pointer={{
          start: (px, py, w, h) => {
            const s = Math.min(w, h);
            move(view.x + ((px - (w - s) / 2) / s) * view.span, view.y + (1 - py / s) * view.span);
            return {};
          },
          move: (px, py, _s, w, h) => {
            const s = Math.min(w, h);
            move(view.x + ((px - (w - s) / 2) / s) * view.span, view.y + (1 - py / s) * view.span);
          },
        }}
        onKeyDown={(ev) => {
          const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[ev.key];
          if (!d) return;
          ev.preventDefault();
          move(at[0] + (d[0] * view.span) / 60, at[1] + (d[1] * view.span) / 60);
        }}
        draw={(ctx, w, h) => {
          const s = Math.min(w, h);
          const o = (w - s) / 2;
          if (image) {
            // While a new picture is on its way, the old one stands in, cut to the new view.
            const k = image.view.span / view.span;
            ctx.save();
            ctx.beginPath();
            ctx.rect(o, 0, s, s);
            ctx.clip();
            paste(ctx, image.canvas, o + ((image.view.x - view.x) / view.span) * s, s - ((image.view.y + image.view.span - view.y) / view.span) * s, s * k, s * k, true);
            ctx.restore();
          }
          const X = o + ((at[0] - view.x) / view.span) * s;
          const Y = s - ((at[1] - view.y) / view.span) * s;
          line(ctx, X, 0, X, s, 'rgba(255,255,255,0.35)');
          line(ctx, o, Y, o + s, Y, 'rgba(255,255,255,0.35)');
          disc(ctx, X, Y, 6, INK.background);
          disc(ctx, X, Y, 4.2, INK.two);
          ctx.fillStyle = 'rgba(10,10,26,0.72)';
          ctx.fillRect(o, s - 20, 128, 20);
          ctx.fillRect(o, 0, 128, 20);
          label(ctx, `A from ${fmt(view.x, digits)} →`, o + 6, s - 10, INK.text, 'left', SMALL);
          label(ctx, `B up to ${fmt(view.y + view.span, digits)} ↑`, o + 6, 10, INK.text, 'left', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour="#30c8dc" dot>order: errors die out</Key>
          <Key colour="#e879f9" dot>chaos: errors grow</Key>
          <Key colour={INK.two} dot>your dials</Key>
        </Legend>
        <TextField label="Your word, up to 12 letters A and B" value={text} onChange={setText} problem={typeof parsed === 'string' ? null : parsed.problem} mono />
        <div className="flex flex-wrap gap-2">
          {SAVED.map((s) => (
            <ActionButton key={s.word} onClick={() => { setText(s.word); setView(s.view); setAt([s.view.x + s.view.span / 2, s.view.y + s.view.span / 2]); }}>{s.name}</ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => zoom(0.4)} disabled={view.span <= FINEST} primary>Zoom in on the dot</ActionButton>
          <ActionButton onClick={() => zoom(2.5)} disabled={view.span >= 2}>Zoom out</ActionButton>
          <ActionButton onClick={() => setView(WHOLE)} disabled={view.span >= 2}>Show it all</ActionButton>
        </div>
        <KeepPoint name="dials" x={at[0] - 3} y={at[1] - 3} max={1.5} onRestore={(x, y) => setAt([clamp(x + 3, 2, 4), clamp(y + 3, 2, 4)])} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(at[0], digits + 1)}, ${fmt(at[1], digits + 1)}`} label="dials A and B" />
          <DemoStat value={e <= -9.9 ? 'below −10' : fmt(e, 3)} label="exponent there, per step" />
        </div>
        <Callout>
          {e > 0.005
            ? `With these dials an error is multiplied by about ${fmt(Math.exp(e), 2)} at every step, so the numbers are chaotic, and they double an error in about ${fmt(Math.LN2 / e, 1)} steps.`
            : e < -0.005
              ? `With these dials an error shrinks to ${fmt(Math.exp(e), 2)} of itself at every step. The numbers are drawn into a pattern that repeats.`
              : 'The exponent is too close to zero to call. You are on the shore between order and chaos.'}
          {busy ? ' The picture is still being sharpened.' : ''}
        </Callout>
        <DemoNote>Each point runs x → r x(1 − x), with r taking the values A and B in the order of your word, for 220 steps. The number at the dot uses 7,000. Zooming stops at {String(FINEST)} across. Drawn first by Mario Markus and Benno Hess in 1989.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
