import React, { useMemo, useState } from 'react';
import type { Complex } from '@/lib/complex/arithmetic';
import { plain, readPoly, type Rat } from '@/lib/galois/exact';
import { cycles, type Perm } from '@/lib/group-theory/perm';
import { ActionButton, DemoCallout } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { BOLD, disc, fade, INK as BASE, label as rimmed, stamp, TextField } from '@/components/NumberSystems/shared/kit';

export { arrow, arrowKey, BOLD, chart, clamp, comma, disc, drawGrid, fade, fillArea, fmt, glow, Grip, Key, LabeledSlider, Legend, line, makeView, Pair, Panel, PlayButtons, polyline, roundRect, Rows, SMALL, stamp, Stage, tags, TextField, useGlide, useRunning, useSimLoop, type View } from '@/components/NumberSystems/shared/kit';

/**
 * Shared pieces for the Galois Theory demos.
 *
 * Colour code, the same in every lesson:
 *  - the roots of an equation: one colour and one letter each, ROOTS and LETTERS
 *  - numbers, fields and what the reader holds:         INK.one (cyan)
 *  - groups, turns and swaps:                           INK.two (amber)
 *  - an answer, an image, a value that is computed:     INK.out (fuchsia)
 *  - a rule that holds, a thing that stays put:         INK.good (lime)
 *  - a rule that breaks, a meeting of two roots:        INK.bad (rose)
 *  - the path of a coefficient, and pure structure:     INK.exact (white)
 *  - a third kind of thing:                             INK.third (violet)
 */
export const INK = BASE;
export const ROOTS = ['#22d3ee', '#fbbf24', '#f472b6', '#a3e635', '#a78bfa', '#fb923c', '#38bdf8', '#f8fafc', '#fb7185', '#2dd4bf', '#fde047', '#c084fc'] as const;
const LETTERS = 'ABCDEFGHIJKL';
/** A quiet grey that `fade` can thin out. */
export const MIST = '#94a3b8';
export type P2 = [number, number];
/** The single signs for third and fourth roots are too small to read in most fonts. This writes the index before a plain root sign. */
const spaced = (s: string) => s.replace(/([}²³⁴])(?=[∛∜])/g, '$1 · ').replace(/([\p{L}\d)])(?=[∛∜])/gu, '$1·');
export const indexed = (s: string) => spaced(s).replace(/∛/g, '³√').replace(/∜/g, '⁴√');
const INDEX: Record<string, number> = { '∛': 3, '∜': 4, '⁵√': 5, '⁶√': 6 };
/** The same with a raised index, for text on the page. */
export function rooted(s: string): React.ReactNode {
  if (!/[∛∜]|[⁵⁶]√/.test(s)) return <MathText>{s}</MathText>;
  return <span>{spaced(s).split(/([∛∜]|[⁵⁶]√)/).map((t, i) => (INDEX[t] ? <React.Fragment key={i}><sup>{INDEX[t]}</sup>√</React.Fragment> : <MathText key={i}>{t}</MathText>))}</span>;
}
/** Text on a canvas: with a dark rim on dark ground, and plain where the letters themselves are dark. */
export function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, colour?: string, align?: CanvasTextAlign, font?: string) {
  if (/[∛∜]/.test(text)) text = plain(indexed(text));
  if (colour === '#0a0a1a') { stamp(ctx, text, x, y, colour, font, align); return; }
  ctx.save();
  ctx.lineJoin = 'round';
  rimmed(ctx, text, x, y, colour, align, font);
  ctx.restore();
}
/** A root: a disc in its colour with its letter on it. */
export function bead(ctx: CanvasRenderingContext2D, x: number, y: number, i: number, { r = 10, text = LETTERS[i], alpha = 1 }: { r?: number; text?: string; alpha?: number } = {}) {
  disc(ctx, x, y, r, alpha < 1 ? fade(ROOTS[i % ROOTS.length], alpha) : ROOTS[i % ROOTS.length]);
  if (text) stamp(ctx, plain(text), x, y + 0.5, '#0a0a1a', r < 9 ? '600 10px ui-sans-serif, system-ui, sans-serif' : BOLD);
}
export function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, width = 2) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}
/** A root sign with its index as a small number that can still be read, or no index for a square root. */
export function radical(ctx: CanvasRenderingContext2D, n: number, x: number, y: number, colour: string) {
  label(ctx, '√', x + (n > 2 ? 3 : 0), y, colour, 'center', '600 18px ui-sans-serif, system-ui, sans-serif');
  if (n > 2) label(ctx, String(n), x - 6, y - 6, colour, 'center', '600 11px ui-sans-serif, system-ui, sans-serif');
}
export function cross(ctx: CanvasRenderingContext2D, x: number, y: number, colour: string = INK.bad, r = 6, width = 3) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x - r, y - r);
  ctx.lineTo(x + r, y + r);
  ctx.moveTo(x - r, y + r);
  ctx.lineTo(x + r, y - r);
  ctx.stroke();
  ctx.restore();
}
/** A curved arrow from one place to another, bent to its left. */
export function bend(ctx: CanvasRenderingContext2D, [x0, y0]: P2, [x1, y1]: P2, colour: string, { gap = 13, lift = 0.22, width = 2 }: { gap?: number; lift?: number; width?: number } = {}) {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const d = Math.hypot(dx, dy);
  if (d < 2 * gap + 4) return;
  const [mx, my] = [(x0 + x1) / 2 + dy * lift, (y0 + y1) / 2 - dx * lift];
  const near = (x: number, y: number): P2 => { const l = Math.hypot(mx - x, my - y); return [x + ((mx - x) / l) * gap, y + ((my - y) / l) * gap]; };
  const [a, b] = [near(x0, y0), near(x1, y1)];
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.quadraticCurveTo(mx, my, ...b);
  ctx.stroke();
  const t = Math.atan2(b[1] - my, b[0] - mx);
  ctx.beginPath();
  ctx.moveTo(b[0] + 3 * Math.cos(t), b[1] + 3 * Math.sin(t));
  for (const s of [2.6, -2.6]) ctx.lineTo(b[0] - 8 * Math.cos(t + s + Math.PI), b[1] - 8 * Math.sin(t + s + Math.PI));
  ctx.fill();
  ctx.restore();
}
/** Bends towards the reader for every root that a permutation moves. */
export function drawPerm(ctx: CanvasRenderingContext2D, at: readonly P2[], p: Perm, { gap = 13, alpha = 0.9 }: { gap?: number; alpha?: number } = {}) {
  p.forEach((j, i) => { if (i !== j) bend(ctx, at[i], at[j], fade(ROOTS[i % ROOTS.length], alpha), { gap }); });
}
/** (A B)(C D E), or a word for the permutation that moves nothing. */
export const permText = (p: Perm, names: string | readonly string[] = LETTERS): string => cycles(p).map((c) => `(${c.map((i) => names[i]).join(' ')})`).join(' ') || 'nothing moves';
export const cnum = (z: Complex, d = 2): string => {
  const re = z.re.toFixed(d).replace(/^-(0\.?0*)$/, '$1').replace('-', '−');
  const im = Math.abs(z.im).toFixed(d);
  return Number(im) === 0 ? re : `${re} ${z.im < 0 ? '−' : '+'} ${im}i`;
};
/** A text box for a polynomial. While the text cannot be read, `p` stays at the last one that could. */
export function usePoly(first: string, maxDegree = 5, check?: (p: Rat[]) => string | null) {
  const [text, setText] = useState(first);
  const [good, setGood] = useState(first);
  const read = useMemo(() => { const r = readPoly(text, maxDegree); return 'error' in r ? r : (() => { const e = check?.(r.p); return e ? { error: e } : r; })(); }, [text, maxDegree, check]);
  const error = 'error' in read ? read.error : null;
  const p = useMemo(() => (readPoly(good, maxDegree) as { p: Rat[] }).p, [good, maxDegree]);
  const set = (v: string) => { setText(v); const r = readPoly(v, maxDegree); if ('p' in r && !check?.(r.p)) setGood(v); };
  return { text, set, p, good, error, field: (name: string) => <TextField label={name} value={text} onChange={set} problem={error} mono max={70} /> };
}
/** Evenly placed on a circle, the first at the top, running clockwise. */
export const onRing = (n: number, k: number, x: number, y: number, r: number): P2 => [x + r * Math.sin((2 * Math.PI * k) / n), y - r * Math.cos((2 * Math.PI * k) / n)];

/** Scripts such as S_{5} and x^{2} typeset at any depth of plain markup. */
export function typeset(node: React.ReactNode): React.ReactNode {
  if (typeof node === 'string') return rooted(node);
  if (Array.isArray(node)) return node.map((c, i) => <React.Fragment key={i}>{typeset(c)}</React.Fragment>);
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && (node.type === React.Fragment || typeof node.type === 'string') && node.props.children !== undefined) return React.cloneElement(node, undefined, typeset(node.props.children));
  return node;
}
/** The sentence under a picture, worked out from what it shows. */
export function Callout({ children }: { children: React.ReactNode }) {
  return <div aria-live="off"><DemoCallout><span>{typeset(children)}</span></DemoCallout></div>;
}
export function Row({ name, tone, children }: { name: React.ReactNode; tone?: 'good' | 'bad'; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 px-3 py-2 sm:flex-row sm:gap-3">
      <span className="shrink-0 font-medium sm:w-44">
        {tone ? <span aria-hidden className={tone === 'good' ? 'text-lime-600 dark:text-lime-400' : 'text-rose-600 dark:text-rose-400'}>{tone === 'good' ? '✓ ' : '✗ '}</span> : null}
        {typeset(name)}
      </span>
      <span className="min-w-0 break-words text-muted-foreground">{typeset(children)}</span>
    </div>
  );
}
/** x^5 − 4x + 2 as a reader would write it. */
export const pretty = (s: string) => s.replace(/\^(\d+)/g, '^{$1}').replace(/-/g, '−');
/** Buttons that put a ready-made example into a text box. */
export function Examples({ items, onPick, names }: { items: readonly string[]; onPick: (v: string) => void; names?: readonly string[] }) {
  return <div className="flex flex-wrap gap-2">{items.map((p, i) => <ActionButton key={p} onClick={() => onPick(p)}>{rooted(names?.[i] ?? pretty(p))}</ActionButton>)}</div>;
}
/** Text with Unicode scripts, for canvases, labels and titles. */
export const plainText = plain;
export const ORDINAL = ['zeroth', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
/** A round distance between grid lines, whatever the size of the picture. */
export const gridStep = (reach: number): number => { const p = 10 ** Math.floor(Math.log10(Math.max(1e-6, reach / 2))); const m = reach / 2 / p; return p * (m >= 5 ? 5 : m >= 2 ? 2 : 1); };
