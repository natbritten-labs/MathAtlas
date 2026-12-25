'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { gcd } from '@/lib/number-theory/divisibility';
import { children, pathTo, type Triple } from '@/lib/number-theory/triples';
import { Board, Caption, Panels, Reading, Readings, Stage, TextField, count, dot, text } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

const ROOT: Triple = [3, 4, 5];
const RINGS = 4;
/** Side lengths past this would no longer be exact. */
const MOST = 1e14;
const down = (path: readonly number[]): Triple => path.reduce<Triple>((t, i) => children(t)[i], ROOT);
const showTriple = (t: Triple) => t.map(count).join(', ');
const NAMES = ['first', 'second', 'third'];
const COLOUR = [0, 1, 2].map(piece);

function read(typed: string): { path: number[] } | { why: string } {
  const t = (typed.match(/\d+/g) ?? []).map(Number);
  if (t.length !== 3 || t.some((v) => v < 1 || v > 1e6)) return { why: 'type three whole numbers up to a million, with spaces between them' };
  const [a, b, c] = [...t].sort((x, y) => x - y);
  if (a * a + b * b !== c * c) return { why: 'these are not the sides of a right triangle' };
  const g = gcd(a, b);
  const path = pathTo([a / g, b / g, c / g]);
  return path ? { path } : { why: 'not found' };
}

/** Berggren's tree: three children for every triple, and every primitive triple exactly once. */
export function TreeOfTriples() {
  const [path, setPath] = useState<number[]>([1]);
  const [typed, setTyped] = useState('20 21 29');
  const here = down(path);
  const answer = useMemo(() => read(typed), [typed]);
  const go = (next: number[]) => { if (down(next)[2] < MOST) { setPath(next); setTyped(down(next).join(' ')); } };
  const rings = useMemo(() => {
    const out: { t: Triple; path: number[] }[][] = [[{ t: here, path: [] }]];
    for (let d = 1; d <= RINGS; d++) out.push(out[d - 1].flatMap(({ t, path: w }) => children(t).map((c, i) => ({ t: c, path: [...w, i] }))));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `here` is a new array for the same path
  }, [path]);
  const [a, b, c] = here;
  const same = path.length > 1 && path.every((v) => v === path[0]) ? path[0] : null;
  const [m, n] = [Math.sqrt((c + a) / 2), Math.sqrt((c - a) / 2)];
  const layout = (w: number, h: number) => { const R = Math.min(w, h) / 2 - 4; const hub = R * 0.27; const shown = R < 190 ? RINGS - 1 : RINGS; return { shown, hub, ring: (R - hub) / shown }; };
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>The chosen triple in the middle, its three children round it, then theirs. Touch one to move it to the middle. Touch the middle to go back.</Caption>
            <Stage
              height="clamp(300px, 44vw, 440px)"
              label={`Tree of triples with ${showTriple(here)} in the middle. Left, up and right arrows choose a child; down goes back.`}
              deps={[rings]}
              cursor="pointer"
              onDrag={(e, first) => {
                if (!first) return;
                const { hub, ring, shown } = layout(e.w, e.h);
                const [x, y] = [e.x - e.w / 2, e.y - e.h / 2];
                const r = Math.hypot(x, y);
                if (r < hub) { if (path.length) go(path.slice(0, -1)); return; }
                const d = Math.floor((r - hub) / ring) + 1;
                if (d > shown) return;
                const turn = (((Math.atan2(y, x) / (2 * Math.PI) + 0.25) % 1) + 1) % 1;
                go([...path, ...rings[d][Math.min(3 ** d - 1, Math.floor(turn * 3 ** d))].path]);
              }}
              onNudge={(r, u) => { if (u < 0) { if (path.length) go(path.slice(0, -1)); } else go([...path, u > 0 ? 1 : r < 0 ? 0 : 2]); }}
              draw={(ctx, w, h) => {
                const { hub, ring, shown } = layout(w, h);
                const [cx, cy] = [w / 2, h / 2];
                for (let d = 1; d <= shown; d++) rings[d].forEach(({ t, path: way }, i) => {
                  const share = 1 / 3 ** d;
                  const [from, to] = [(i * share - 0.25) * 2 * Math.PI, ((i + 1) * share - 0.25) * 2 * Math.PI];
                  const [r0, r1] = [hub + (d - 1) * ring, hub + d * ring];
                  ctx.beginPath();
                  ctx.arc(cx, cy, r1 - 1, from, to);
                  ctx.arc(cx, cy, r0, to, from, true);
                  ctx.closePath();
                  ctx.fillStyle = alpha(COLOUR[way[way.length - 1]], 0.62 - 0.08 * d);
                  ctx.fill();
                  ctx.strokeStyle = INK.background;
                  ctx.lineWidth = d < 4 ? 2 : 0.8;
                  ctx.stroke();
                  const mid = (from + to) / 2;
                  const at = (r0 + r1) / 2;
                  const lines = t.map(String);
                  const longest = Math.max(...lines.map((s) => s.length));
                  const size = 11;
                  // Upright in the first two rings where it fits; along the radius further out.
                  if (d <= 2) {
                    const chord = 2 * at * Math.sin((to - from) / 2);
                    if (longest * size * 0.62 < Math.min(chord, ring * 1.5) - 4 && ring > 34) lines.forEach((s, k) => text(ctx, s, cx + at * Math.cos(mid), cy + at * Math.sin(mid) + (k - 1) * 12, { size, mono: true }));
                  } else if ((to - from) * at > 13 && String(t[2]).length * size * 0.62 < ring - 4) {
                    ctx.save();
                    ctx.translate(cx + at * Math.cos(mid), cy + at * Math.sin(mid));
                    ctx.rotate(Math.cos(mid) < 0 ? mid + Math.PI : mid);
                    text(ctx, String(t[2]), 0, 0, { size, mono: true });
                    ctx.restore();
                  }
                });
                dot(ctx, cx, cy, hub - 2, INK.prime);
                const size = Math.min(17, (hub * 1.6) / Math.max(...here.map((v) => count(v).length)) / 0.62);
                if (size > 6) here.forEach((v, k) => text(ctx, count(v), cx, cy + (k - 1) * size * 1.15, { size, mono: true, colour: INK.background }));
              }}
            />
          </div>
          <div>
            <Caption>Its triangle, to scale, with the circle that just fits inside</Caption>
            <Stage
              height="clamp(210px, 40vw, 380px)"
              label={`A right triangle with sides ${showTriple(here)}.`}
              deps={[path]}
              draw={(ctx, w, h) => {
                const [long, short] = [Math.max(a, b), Math.min(a, b)];
                const s = Math.min((w - 90) / long, (h - 60) / short);
                const [x0, y0] = [(w - long * s) / 2 + 12, (h + short * s) / 2 - 4];
                ctx.beginPath();
                ctx.moveTo(x0, y0); ctx.lineTo(x0 + long * s, y0); ctx.lineTo(x0, y0 - short * s); ctx.closePath();
                ctx.fillStyle = alpha(INK.other, 0.18);
                ctx.fill();
                ctx.strokeStyle = INK.other;
                ctx.lineWidth = 2;
                ctx.stroke();
                const r = ((a + b - c) / 2) * s;
                dot(ctx, x0 + r, y0 - r, r, alpha(INK.good, 0.35), INK.good);
                if (r > 16) text(ctx, count((a + b - c) / 2), x0 + r, y0 - r, { size: 13, mono: true });
                text(ctx, count(long), x0 + (long * s) / 2, y0 + 16, { size: 13, mono: true });
                text(ctx, count(short), x0 - 8, y0 - (short * s) / 2, { size: 13, mono: true, align: 'right' });
                text(ctx, count(c), x0 + (long * s) / 2 + 8, y0 - (short * s) / 2 - 12, { size: 13, mono: true, align: 'left', colour: INK.prime });
              }}
            />
          </div>
        </Panels>
        <Readings>
          <Reading name="Triple" colour={INK.prime}>{showTriple(here)}</Reading>
          <Reading name="Steps down from 3, 4, 5">{path.length}</Reading>
          <Reading name="From the fraction m/n">{`${count(Math.round(m))}/${count(Math.round(n))}`}</Reading>
          <Reading name="Radius of the inner circle" colour={INK.good}>{count((a + b - c) / 2)}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {NAMES.map((name, i) => <ActionButton key={name} onClick={() => go([...path, i])} disabled={children(here)[i][2] >= MOST}><span className="mr-1.5 inline-block size-2.5 rounded-full" style={{ background: COLOUR[i] }} />{name[0].toUpperCase() + name.slice(1)} child</ActionButton>)}
          <ActionButton onClick={() => go(path.slice(0, -1))} disabled={!path.length}>Back to the parent</ActionButton>
        </div>
        <TextField label="Find a triangle: three sides, with spaces between them" value={typed} onChange={(s) => { setTyped(s); const r = read(s); if ('path' in r) setPath(r.path); }} error={'why' in answer ? answer.why : null} />
        <DemoCallout tone={same === null ? undefined : 'emerald'}>
          {same === 0
            ? `Always the first child: the long leg and the longest side stay 1 apart, ${count(b)} and ${count(c)}.`
            : same === 1
              ? `Always the second child: the two legs stay 1 apart, ${count(Math.min(a, b))} and ${count(Math.max(a, b))}. The triangle comes ever closer to half a square, and ${count(c)} / ${count(Math.min(a, b))} to √2.`
              : same === 2
                ? `Always the third child: one leg and the longest side stay 2 apart, ${count(a)} and ${count(c)}.`
                : path.length === 0
                  ? 'This is the root of the tree. Everything else hangs from it.'
                  : `To reach it from 3, 4, 5, take the ${path.slice(0, 8).map((i) => NAMES[i]).join(', then the ')} child${path.length > 8 ? ', and so on' : ''}. No other route leads here.`}
        </DemoCallout>
        <DemoNote>A triple is primitive when its sides have no common factor. A typed triangle is first reduced to a primitive one. Berggren described the tree in 1934. Outer rings show only the longest side.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
