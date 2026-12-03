'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import {
  checkKeyIdentity,
  crossPosition,
  formatWord,
  inverseLetter,
  multiply,
  parseWord,
  pieceCounts,
  pieceOf,
  reducedCount,
  reducedWords,
  type Letter,
} from '@/lib/set-theory/choice';
import { INK, SERIES, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Demo 3, "The engine of Banach–Tarski". The Cayley graph of the free group on a and b, drawn as a
 * fractal cross (a right, a⁻¹ left, b up, b⁻¹ down, each step just under half the last), with every
 * reduced word coloured by its first letter: the pieces W(a), W(a⁻¹), W(b), W(b⁻¹) and the identity.
 * "Shift W(a⁻¹) by a" moves each word w of W(a⁻¹) to a·w: the left arm slides right and grows until,
 * together with W(a), it covers the whole tree. Likewise for b. Two whole copies from four pieces.
 */

const RATIO = 0.48;
const EXTENT = 1 / (1 - RATIO);
const SPEED = 0.7; // of the animation, per second

type View = 'pieces' | 'a' | 'b';
type Piece = Letter | 'e';

const COLOUR: Record<Piece, string> = { e: INK.text, a: SERIES[0], A: SERIES[1], b: SERIES[2], B: SERIES[3] };
const PIECE_NAME: Record<Piece, string> = { e: '{e}', a: 'W(a)', A: 'W(a⁻¹)', b: 'W(b)', B: 'W(b⁻¹)' };
const ease = (t: number) => t * t * (3 - 2 * t);

export function FreeGroupTree() {
  const [depth, setDepth] = useState(5);
  const [view, setView] = useState<View>('pieces');
  const [shift, setShift] = useState<Letter | null>(null);
  const [t, setT] = useState(0);
  const [text, setText] = useState('a⁻¹ b a');
  const shiftRef = useRef<Letter | null>(null);
  const tRef = useRef(0);

  const desired: Letter | null = view === 'pieces' ? null : view;
  const goal = desired ? 1 : 0;
  const animating = shift !== desired || t !== goal;

  useAnimationLoop((dt) => {
    const h = Math.min(dt, 0.05) * SPEED;
    if (shiftRef.current !== desired) {
      tRef.current = Math.max(0, tRef.current - 1.6 * h);
      if (tRef.current === 0) {
        shiftRef.current = desired;
        setShift(desired);
      }
    } else if (tRef.current < goal) tRef.current = Math.min(goal, tRef.current + h);
    else if (tRef.current > goal) tRef.current = Math.max(goal, tRef.current - 1.6 * h);
    setT(tRef.current);
  }, animating);

  const words = useMemo(() => reducedWords(depth), [depth]);
  const geometry = useMemo(
    () =>
      words.map((w) => ({
        w,
        piece: pieceOf(w),
        from: crossPosition(w, RATIO),
        // Where the word goes when its piece is shifted: x·w for w in W(x⁻¹) drops the first letter.
        to: crossPosition(w.slice(1), RATIO),
      })),
    [words],
  );
  const counts = useMemo(() => pieceCounts(depth), [depth]);
  const keyA = useMemo(() => checkKeyIdentity('a', depth - 1), [depth]);
  const keyB = useMemo(() => checkKeyIdentity('b', depth - 1), [depth]);

  const parsed = parseWord(text);
  const selected = parsed;

  const s = ease(t);
  const moving = shift ? inverseLetter(shift) : null;
  const place = (g: (typeof geometry)[number]): [number, number] =>
    g.piece === moving ? [g.from[0] + (g.to[0] - g.from[0]) * s, g.from[1] + (g.to[1] - g.from[1]) * s] : g.from;
  const alphaOf = (g: (typeof geometry)[number]): number => {
    if (!shift) return 1;
    if (g.piece === moving) return 1;
    if (g.piece === shift) return g.w.length === depth ? 1 - 0.8 * s : 1; // the outer layer of W(x) is beyond the covered depth
    return 1 - s;
  };
  const levelOf = (g: (typeof geometry)[number]): number => (g.piece === moving ? g.w.length - s : g.w.length);

  const geomRef = useRef<{ cx: number; cy: number; k: number }>({ cx: 0, cy: 0, k: 1 });

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const k = (Math.min(width, height) / 2 - 14) / EXTENT;
      const cx = width / 2;
      const cy = height / 2;
      geomRef.current = { cx, cy, k };
      const X = (p: [number, number]) => cx + p[0] * k;
      const Y = (p: [number, number]) => cy - p[1] * k;
      const index = new Map(geometry.map((g, i) => [g.w, i]));

      ctx.lineCap = 'round';
      // Edges: each word to its parent (drop the last letter), drawn from the outside in.
      for (let i = geometry.length - 1; i > 0; i--) {
        const g = geometry[i];
        const alpha = alphaOf(g);
        if (alpha < 0.02) continue;
        const parent = geometry[index.get(g.w.slice(0, -1))!];
        const p = place(g);
        const q = place(parent);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = COLOUR[g.piece];
        ctx.lineWidth = Math.max(0.6, 3.4 * Math.pow(RATIO, Math.max(0, levelOf(g) - 1)) * (k / 110));
        ctx.beginPath();
        ctx.moveTo(X(q), Y(q));
        ctx.lineTo(X(p), Y(p));
        ctx.stroke();
      }
      // Nodes for the shortest words.
      for (const g of geometry) {
        const lv = levelOf(g);
        if (lv > 2.5) continue;
        const alpha = g.piece === 'e' ? 1 - s * (shift ? 1 : 0) : alphaOf(g);
        if (alpha < 0.02) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = COLOUR[g.piece];
        ctx.beginPath();
        ctx.arc(X(place(g)), Y(place(g)), Math.max(2, 5 - 1.2 * lv), 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // The selected word, and where it goes.
      if (selected !== null && selected.length <= depth) {
        const g = geometry[index.get(selected)!];
        const p = place(g);
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(X(p), Y(p), 8, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, formatWord(selected), X(p) + 11, Y(p) - 9, INK.text);
      }
      label(ctx, `reduced words of length ≤ ${depth}`, 8, 16, INK.muted);
    },
    [geometry, t, shift, depth, selected],
  );

  const onTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cx, cy, k } = geomRef.current;
    let best: string | null = null;
    let bestD = 18;
    for (const g of geometry) {
      if (alphaOf(g) < 0.3) continue;
      const p = place(g);
      const d = Math.hypot(cx + p[0] * k - px, cy - p[1] * k - py);
      if (d < bestD) {
        bestD = d;
        best = g.w;
      }
    }
    if (best !== null) setText(formatWord(best));
  };

  const total = words.length;
  const callout = (() => {
    if (view === 'pieces')
      return `Every reduced word starts with a, a⁻¹, b or b⁻¹, or is empty, so the ${total} words drawn fall into five disjoint pieces. Now shift a piece.`;
    const x = view;
    const key = x === 'a' ? keyA : keyB;
    return `Multiplying by ${x} on the left cancels the leading ${x}⁻¹ of every word in W(${x}⁻¹), so its words of length up to ${depth} land exactly on the ${key.shifted.length} words of length up to ${depth - 1} that do not start with ${x}. With W(${x}) they give all ${key.total} words of length up to ${depth - 1}, each once: W(${x}) ∪ ${x}·W(${x}⁻¹) = F. ${
      x === 'a' ? 'Two of the four pieces make a whole copy of F; the other two make another.' : 'And W(a) with a·W(a⁻¹) made one too: four pieces, two whole copies.'
    }`;
  })();

  const pieceOfSelected = selected === null ? null : pieceOf(selected);

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose what to show"
          options={[
            { value: 'pieces', label: 'The four pieces' },
            { value: 'a', label: 'Shift W(a⁻¹) by a' },
            { value: 'b', label: 'Shift W(b⁻¹) by b' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </div>
      <canvas
        ref={canvasRef}
        className="block h-[340px] w-full cursor-pointer sm:h-[440px]"
        onClick={onTap}
        role="img"
        aria-label={`The free group on a and b drawn as a fractal cross to depth ${depth}, coloured by first letter${
          shift ? `, with W(${shift}⁻¹) shifted by ${shift}` : ''
        }. Tap a point to read its word.`}
      />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Words drawn up to length" value={depth} min={2} max={6} onValueChange={setDepth} />
          <label className="block text-xs text-muted-foreground">
            <span className="mb-1 block">A word (type a, b, a⁻¹ as a&apos; or A, or tap the picture)</span>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="A word in a and b; write a inverse as a' or A"
              className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
            />
          </label>
        </div>
        <div className="rounded-lg border px-3 py-2 text-sm">
          {selected === null ? (
            <span style={{ color: INK.bad }}>Not a word: use only a, b and inverses (a&apos;, a⁻¹ or A).</span>
          ) : (
            <span>
              w = <MathText>{formatWord(selected)}</MathText>, in{' '}
              <span style={{ color: COLOUR[pieceOfSelected!] }}>{PIECE_NAME[pieceOfSelected!]}</span>
              {selected.length > depth && <span className="text-muted-foreground"> (longer than the words drawn)</span>}
              {(['a', 'b'] as Letter[]).map((x) => {
                const img = multiply(x, selected);
                return (
                  <span key={x}>
                    ; {x}·w = <MathText>{formatWord(img)}</MathText>, in <span style={{ color: COLOUR[pieceOf(img)] }}>{PIECE_NAME[pieceOf(img)]}</span>
                  </span>
                );
              })}
            </span>
          )}
        </div>
        <DemoCallout tone={view === 'pieces' ? undefined : 'emerald'}>{callout}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={total} label={`reduced words of length ≤ ${depth}`} />
          <DemoStat value={reducedCount(depth)} label={`of length exactly ${depth}: 4·3^${depth - 1}`} />
          <DemoStat value={keyA.ok ? `all ${keyA.total}` : 'fails'} label={`W(a) ∪ a·W(a⁻¹), length ≤ ${depth - 1}`} tone={keyA.ok ? 'emerald' : undefined} alarming={!keyA.ok} />
          <DemoStat value={keyB.ok ? `all ${keyB.total}` : 'fails'} label={`W(b) ∪ b·W(b⁻¹), length ≤ ${depth - 1}`} tone={keyB.ok ? 'emerald' : undefined} alarming={!keyB.ok} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[340px] text-right font-mono text-xs tabular-nums">
            <caption className="mb-1 text-left font-sans text-xs text-muted-foreground">Words of each length in each piece, counted from the list of words drawn</caption>
            <thead>
              <tr className="text-muted-foreground">
                <th className="px-1 text-left font-normal">length</th>
                {(['e', 'a', 'A', 'b', 'B'] as Piece[]).map((p) => (
                  <th key={p} className="px-1 font-normal" style={{ color: COLOUR[p] }}>
                    {PIECE_NAME[p]}
                  </th>
                ))}
                <th className="px-1 font-normal">all</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: depth + 1 }, (_, L) => (
                <tr key={L}>
                  <td className="px-1 text-left">{L}</td>
                  {(['e', 'a', 'A', 'b', 'B'] as Piece[]).map((p) => (
                    <td key={p} className="px-1">
                      {counts[p][L]}
                    </td>
                  ))}
                  <td className="px-1">{(['e', 'a', 'A', 'b', 'B'] as Piece[]).reduce((sum, p) => sum + counts[p][L], 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Legend>
          {(['a', 'A', 'b', 'B'] as Piece[]).map((p) => (
            <Key key={p} colour={COLOUR[p]}>
              {PIECE_NAME[p]}: words starting with {p === 'a' ? 'a' : p === 'A' ? 'a⁻¹' : p === 'b' ? 'b' : 'b⁻¹'}
            </Key>
          ))}
          <Key colour={COLOUR.e}>the identity e, at the centre</Key>
        </Legend>
        <DemoNote>
          A reduced word never has a letter next to its inverse. Each word sits at the end of its path from the centre: a steps right, a⁻¹ left, b up, b⁻¹ down,
          each step just under half as long as the one before. Shifting by a shortens every word of W(a⁻¹) by one letter, so the shifted piece covers words one
          letter shorter than those drawn, and the outermost ring of W(a) fades.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
