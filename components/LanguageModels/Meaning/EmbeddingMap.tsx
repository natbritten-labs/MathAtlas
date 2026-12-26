'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { nearest, principal, row } from '@/lib/language-models/vectors';
import { STATS, Board, Caption, Key, ModelGate, TextField, plain, useWidth } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import type { Tokenizer } from '@/lib/language-models/tokenizer';

type Kind = 'word' | 'piece' | 'mark' | 'digit';
const KIND_COLOUR: Record<Kind, string> = { word: INK.token, piece: INK.stream, mark: INK.attention, digit: INK.right };

function kindOf(text: string): Kind {
  if (/^ [A-Za-z]+$/.test(text)) return 'word';
  if (/^[A-Za-z]+$/.test(text)) return 'piece';
  if (/\d/.test(text)) return 'digit';
  return 'mark';
}

/** Find a token for what the reader typed: the word with a leading space first, then without. */
export function findToken(tok: Tokenizer, typed: string): number | undefined {
  const w = typed.trim();
  if (!w) return undefined;
  return tok.find(' ' + w) ?? tok.find(w) ?? tok.find(' ' + w.toLowerCase()) ?? tok.find(w.toLowerCase());
}

/**
 * Every token's learned vector (160 numbers each), flattened onto the two directions along which the vectors vary
 * most. Nearness is measured in all 160 dimensions, so the flat map is only a shadow of it.
 */
export function EmbeddingMap() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const width = lm.info?.config.width ?? 160;
  const { result } = useJob<{ wte: Float32Array }>(lm, { kind: 'tables' }, 'tables', 0);
  const pca = useMemo(() => (result ? principal(result.wte, width, 2) : null), [result, width]);
  const [query, setQuery] = useState('king');
  const [picked, setPicked] = useState<number | null>(null);
  const typed = tok ? findToken(tok, query) : undefined;
  const sel = picked ?? typed ?? null;
  const near = useMemo(() => (result && sel !== null ? nearest(result.wte, width, row(result.wte, width, sel), 9, new Set([sel])) : []), [result, sel, width]);
  const [box, w] = useWidth<HTMLDivElement>(600);
  const h = Math.round(Math.min(440, Math.max(300, w * 0.75)));
  const cv = useRef<HTMLCanvasElement>(null);
  const layout = useMemo(() => {
    if (!pca) return null;
    const [xs, ys] = pca.coords;
    const span = (a: Float64Array) => {
      const s = Array.from(a).sort((p, q) => p - q);
      return [s[Math.floor(s.length * 0.01)], s[Math.floor(s.length * 0.99)]];
    };
    return { xs, ys, x: span(xs), y: span(ys) };
  }, [pca]);
  const toScreen = (i: number): [number, number] => {
    if (!layout) return [0, 0];
    const px = 16 + ((layout.xs[i] - layout.x[0]) / (layout.x[1] - layout.x[0])) * (w - 32);
    const py = 16 + ((layout.ys[i] - layout.y[0]) / (layout.y[1] - layout.y[0])) * (h - 32);
    return [px, py];
  };
  useEffect(() => {
    const c = cv.current;
    if (!c || !layout || !tok) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = INK.background;
    g.fillRect(0, 0, w, h);
    const nearSet = new Set(near.map((n) => n.id));
    for (let i = 0; i < tok.size; i++) {
      const [x, y] = toScreen(i);
      g.globalAlpha = sel === null || nearSet.has(i) || i === sel ? 0.9 : 0.35;
      g.fillStyle = KIND_COLOUR[kindOf(tok.text(i))];
      g.beginPath();
      g.arc(x, y, 2.2, 0, 2 * Math.PI);
      g.fill();
    }
    g.globalAlpha = 1;
    g.font = '12px ui-monospace, monospace';
    const label = (i: number, colour: string, r: number) => {
      const [x, y] = toScreen(i);
      g.strokeStyle = colour;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.stroke();
      const t = plain(tok.text(i)).trim();
      g.fillStyle = INK.background;
      const tw = g.measureText(t).width;
      const lx = Math.min(w - tw - 4, x + 7);
      g.globalAlpha = 0.75;
      g.fillRect(lx - 2, y - 15, tw + 4, 14);
      g.globalAlpha = 1;
      g.fillStyle = colour;
      g.fillText(t, lx, y - 4);
    };
    near.forEach((n) => label(n.id, INK.text, 4));
    if (sel !== null) label(sel, INK.picked, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, tok, w, h, near, sel]);
  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!tok || !layout) return;
    const b = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - b.left;
    const py = e.clientY - b.top;
    let best = -1;
    let bd = Infinity;
    for (let i = 0; i < tok.size; i++) {
      const [x, y] = toScreen(i);
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    if (best >= 0 && bd < 400) {
      setPicked(best);
      setQuery(plain(tok.text(best)).trim());
    }
  };
  const share = pca ? (pca.variances[0] + pca.variances[1]) / pca.total : 0;
  const selText = sel !== null && tok ? plain(tok.text(sel)).trim() : '';

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>All {tok?.size.toLocaleString('en-US') ?? '1,024'} tokens. Tap a dot, or type a word below; its nine nearest neighbours in the full 160 dimensions are ringed.</Caption>
          <div ref={box}>
            <canvas ref={cv} role="img" aria-label={`Map of every token vector. Selected: ${selText || 'none'}. Nearest: ${near.map((n) => plain(tok?.text(n.id) ?? '').trim()).join(', ')}.`} style={{ width: '100%', height: h, display: 'block', touchAction: 'manipulation' }} onPointerDown={pick} />
          </div>
          <Key items={[[INK.token, 'a word with its space'], [INK.stream, 'a piece of a word'], [INK.attention, 'punctuation, spaces'], [INK.right, 'digits'], [INK.picked, 'your token']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Find a word" value={query} onChange={(t) => { setQuery(t); setPicked(null); }} maxLength={24} mono={false} />
        <div className={STATS}>
          <DemoStat value={selText || '–'} label="token" tone="amber" />
          <DemoStat value={near[0] && tok ? plain(tok.text(near[0].id)).trim() : '–'} label="its nearest neighbour" tone="violet" />
          <DemoStat value={pca ? `${Math.round(100 * share)}%` : '–'} label="of the spread this flat map shows" />
        </div>
        <DemoCallout>
          {!tok || !result
            ? 'Loading the token vectors…'
            : sel === null
              ? !query.trim() ? 'Type a word to find its neighbours.' : `“${query.trim()}” is not a single token in this vocabulary, so it has no vector of its own. Try a common word: king, mother, ran, green, said.`
              : `Nearest to “${selText}”: ${near.slice(0, 6).map((n) => `${plain(tok.text(n.id)).trim()} (${n.similarity.toFixed(2)})`).join(', ')}. Nobody told the model these belong together; tokens used in similar places in the books ended up pointing in similar directions.`}
        </DemoCallout>
        <DemoNote>
          Numbers in brackets are cosine similarity: 1 for the same direction, 0 for unrelated. The flat map uses the two principal directions of the vectors and shows only {pca ? `${Math.round(100 * share)}%` : 'a small part'} of how they
          differ, so dots close on the map can be far apart in the full space.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
