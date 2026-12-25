'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { karatsubaTree, leaves, readDigits, type KaratsubaNode } from '@/lib/fast-multiplication/numbers';
import { Axes, Board, Caption, Key, PixelSvg, TextField, linear, pathThrough, superscript, whole } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Follow a path of child indices from the root. */
const nodeAt = (root: KaratsubaNode, path: readonly number[]) => path.reduce((n, i) => n.children[i] ?? n, root);
const NAMES = ['high × high', 'low × low', 'sum × sum'];

/** Karatsuba's three products, applied again inside each of them, all the way down to single digits. */
export function KaratsubaTree() {
  const [left, setLeft] = useState('31415926');
  const [right, setRight] = useState('27182818');
  const [path, setPath] = useState<number[]>([]);
  const a = readDigits(left, 16);
  const b = readDigits(right, 16);
  const ok = 'digits' in a && 'digits' in b;
  const root = useMemo(() => (ok ? karatsubaTree(BigInt(a.digits), BigInt(b.digits)) : karatsubaTree(BigInt(0), BigInt(0))), [ok, a, b]);
  const node = nodeAt(root, path);
  const n = root.digits;
  const products = leaves(root);
  const levels: KaratsubaNode[][] = [];
  for (let row = [root]; row.length && levels.length < 5; row = row.flatMap((x) => x.children)) levels.push(row);

  return (
    <DemoFrame>
      <Board>
        <Caption>Every product splits into three smaller ones. Each row is one level; dots are products still to be split, and the bottom row is single digits. Press a product below to open it.</Caption>
        <PixelSvg height={Math.max(90, levels.length * 30 + 10)} label={`Tree of products: ${products} single-digit products at the bottom`}>
          {(w) =>
            levels.map((row, k) => {
              const y = 14 + k * 30;
              const r = Math.max(1.2, Math.min(6, (w - 20) / row.length / 2.6));
              return (
                <g key={k}>
                  {row.map((_, i) => {
                    const x = 10 + ((i + 0.5) / row.length) * (w - 20);
                    return <circle key={i} cx={x} cy={y} r={r} fill={k === levels.length - 1 && !row[i].children.length ? INK.product : INK.add} />;
                  })}
                  <text x={w - 10} y={Math.max(11, y - 8)} fontSize={11} textAnchor="end" fill={INK.dim}>{whole(row.length)}</text>
                </g>
              );
            })
          }
        </PixelSvg>
        <div className="rounded p-2" style={{ background: INK.panel }}>
          <p className="font-mono text-sm">
            <span style={{ color: INK.a }}>{node.x.toString()}</span> × <span style={{ color: INK.b }}>{node.y.toString()}</span> = <span style={{ color: INK.c }}>{node.product.toString()}</span>
          </p>
          {node.children.length ? (
            <>
              <p className="mt-1 text-xs" style={{ color: INK.dim }}>Cut after {node.cut} digits from the right. Three products instead of four:</p>
              <div className="mt-1 grid gap-1 sm:grid-cols-3">
                {node.children.map((c, i) => (
                  <button key={i} type="button" onClick={() => setPath([...path, i])} className="rounded px-2 py-1 text-left font-mono text-xs focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ border: `1px solid ${INK.faint}` }} aria-label={`${NAMES[i]}: ${c.x} times ${c.y}. Press to open.`}>
                    <span style={{ color: INK.dim }}>{NAMES[i]}</span>
                    <br />
                    {c.x.toString()} × {c.y.toString()}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs" style={{ color: INK.dim }}>The middle part of the answer is sum × sum − high × high − low × low, so it costs only additions.</p>
            </>
          ) : (
            <p className="mt-1 text-xs" style={{ color: INK.dim }}>A single-digit product: the bottom of the tree.</p>
          )}
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            {path.length > 0 && (
              <>
                <button type="button" className="rounded px-2 py-1 underline" onClick={() => setPath(path.slice(0, -1))}>Up one level</button>
                <button type="button" className="rounded px-2 py-1 underline" onClick={() => setPath([])}>Back to the top</button>
              </>
            )}
          </div>
        </div>
        <Growth />
        <Key items={[[INK.product, 'single-digit products'], [INK.add, 'products still being split'], [INK.wrong, <>school method: n<sup>2</sup></>], [INK.c, <>Karatsuba: about n<sup>1.585</sup></>]]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="First number (up to 16 digits)" value={left} onChange={(t) => { setLeft(t); setPath([]); }} error={'error' in a ? a.error : null} />
          <TextField label="Second number (up to 16 digits)" value={right} onChange={(t) => { setRight(t); setPath([]); }} error={'error' in b ? b.error : null} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(products)} label="single-digit products, Karatsuba" tone="violet" />
          <DemoStat value={whole(n * n)} label={`single-digit products, school method (${n} × ${n})`} />
        </div>
        <DemoCallout>
          {products < n * n
            ? `${whole(products)} products instead of ${whole(n * n)}. Each level multiplies the count by 3 where the school method multiplies it by 4, so the gap widens with every doubling of the length.`
            : `With ${n} digit${n === 1 ? '' : 's'} there is nothing to save yet. Type longer numbers: at 8 digits the tree needs 27 products instead of 64.`}
        </DemoCallout>
        <DemoNote>A sum such as 56 + 78 = 134 carries a digit past the cut. The leading 1 only adds shifted copies of the other factor, so the tree treats it as additions and keeps three branches.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** n² against n^log₂3 for lengths up to a million digits. */
function Growth() {
  const max = 20;
  return (
    <PixelSvg height={170} label="Digit products for numbers of each length: school method against Karatsuba">
      {(w, h) => {
        const box = { left: 44, right: w - 12, top: 26, bottom: h - 34 };
        const x = linear(0, max, box.left, box.right);
        const y = linear(0, 13, box.bottom, box.top);
        const pts = (f: (k: number) => number) => pathThrough(Array.from({ length: max + 1 }, (_, k) => [x(k), y(Math.log10(f(k)))] as const));
        return (
          <>
            <Axes box={box} x={x} y={y} xTicks={[0, 5, 10, 15, 20]} yTicks={[0, 3, 6, 9, 12]} formatX={(k) => (k ? `2${superscript(k)}` : '1')} formatY={(v) => (v ? `10${superscript(v)}` : '1')} xLabel="digits" yLabel="digit products" />
            <path d={pts((k) => 4 ** k)} fill="none" stroke={INK.wrong} strokeWidth={2} />
            <path d={pts((k) => 3 ** k)} fill="none" stroke={INK.c} strokeWidth={2} />
          </>
        );
      }}
    </PixelSvg>
  );
}
