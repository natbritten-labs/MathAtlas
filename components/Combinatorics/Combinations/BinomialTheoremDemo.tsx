'use client';

import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { binomial } from '@/lib/combinatorics/exact';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';
import { DemoCallout, INK, tint } from '../shared/kit';

const NUMBER = ['', '', 'two', 'three', 'four'];
const term = (n: number, k: number): string => {
  const c = Number(binomial(n, k));
  const pow = (v: string, e: number) => (e === 0 ? '' : e === 1 ? v : `${v}^{${e}}`);
  return `${c === 1 ? '' : c}${pow('a', n - k)}${pow('b', k)}`;
};
const shapeName = (n: number, k: number) => (n - k ? 'a × '.repeat(n - k) : '') + 'b × '.repeat(k);

interface Block {
  word: boolean[];
  size: [number, number, number];
  at: [number, number, number];
  part: number;
}

/** (a + b)ⁿ as a square, a cube, or two cubes, cut into boxes: one box for every way to choose a or b in each direction. */
export function BinomialTheoremDemo() {
  const [n, setN] = useState(3);
  const [a, setA] = useState(0.62);
  const [apart, setApart] = useState(0.45);
  const [k, setK] = useState(1);
  const b = 1 - a;

  const blocks = useMemo(() => {
    const out: Block[] = [];
    for (let m = 0; m < 1 << n; m++) {
      const word = Array.from({ length: n }, (_, i) => Boolean(m & (1 << i)));
      // The fourth direction is drawn as two separate cubes, one scaled by a and one by b.
      const whole = n === 4 ? (word[3] ? b : a) : 1;
      const side = (i: number) => (i < Math.min(n, 3) ? (word[i] ? b : a) : 0.12);
      const middle = (i: number) => (i >= Math.min(n, 3) ? 0 : (word[i] ? a + b / 2 : a / 2) - 0.5);
      const spread = (i: number) => (i >= Math.min(n, 3) ? 0 : (word[i] ? 1 : -1) * apart * 0.3);
      out.push({
        word,
        part: word.filter(Boolean).length,
        size: [side(0), side(1), side(2)],
        at: [middle(0) + spread(0), middle(1) + spread(1), middle(2) + spread(2)],
      });
      const last = out[out.length - 1];
      const scale = n === 4 ? whole ** (1 / 3) * 0.95 : 1;
      last.size = last.size.map((v) => v * scale) as Block['size'];
      last.at = last.at.map((v) => v * scale) as Block['at'];
      if (n === 4) last.at[0] += (word[3] ? 1 : -1) * 0.95;
    }
    return out;
  }, [n, a, b, apart]);

  const build = () => {
    const group = new THREE.Group();
    const S = n === 4 ? 1.75 : 2.7;
    for (const { size, at, part } of blocks) {
      const lit = part === k;
      const box = new THREE.BoxGeometry(...(size.map((v) => Math.max(0.01, v * S - 0.02)) as [number, number, number]));
      const mesh = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: tint(part), roughness: 0.55, transparent: true, opacity: lit ? 1 : 0.2, depthWrite: lit }));
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: lit ? 0xffffff : new THREE.Color(tint(part)), transparent: true, opacity: lit ? 0.9 : 0.5 }));
      for (const o of [mesh, edges]) {
        o.position.set(at[0] * S, at[1] * S, at[2] * S);
        group.add(o);
      }
    }
    return group;
  };
  const chosen = blocks.filter((x) => x.part === k);
  const each = a ** (n - k) * b ** k;
  return (
    <DemoFrame>
      <SpaceScene build={build} contentKey={`${n}|${a}|${apart}|${k}`} height={400} distance={n === 4 ? 8.2 : 9.2} label={`${n === 2 ? 'A square' : n === 3 ? 'A cube' : 'Two cubes'} cut into ${2 ** n} pieces, with ${chosen.length} of them lit`} />
      <div className="px-4 pb-4 text-center" style={{ background: INK.background, color: INK.text }}>
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-lg">
          <span><MathText>{`(a + b)^{${n}} =`}</MathText></span>
          {Array.from({ length: n + 1 }, (_, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span>+</span>}
              <button type="button" aria-pressed={k === i} onClick={() => setK(i)} className="rounded-md border px-2.5 py-1 font-serif italic" style={{ borderColor: tint(i), background: k === i ? tint(i) : 'transparent', color: k === i ? INK.background : tint(i) }}>
                <MathText>{term(n, i)}</MathText>
              </button>
            </React.Fragment>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5 font-mono text-sm">
          {blocks.map(({ word, part }, i) => (
            <span key={i} className="rounded px-1.5 py-0.5" style={{ color: part === k ? INK.background : INK.dim, background: part === k ? tint(part) : INK.panel }}>{word.map((v) => (v ? 'b' : 'a')).join('')}</span>
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Power" value={n} onValueChange={(v) => { setN(v); setK((c) => Math.min(c, v)); }} options={[{ value: 2, label: 'Square' }, { value: 3, label: 'Cube' }, { value: 4, label: 'Fourth power' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Where to cut: a, with b = 1 − a" displayValue={`a = ${a.toFixed(2)}, b = ${b.toFixed(2)}`} value={a} min={0.1} max={0.9} step={0.01} onValueChange={setA} />
          <LabeledSlider label="Pull the pieces apart" displayValue={`${Math.round(100 * apart)}%`} value={apart} min={0} max={1} step={0.01} onValueChange={setApart} />
        </div>
        <DemoCallout>
          {`${chosen.length === 1 ? 'One piece' : `${chosen.length} pieces`} of size ${shapeName(n, k).slice(0, -3)}${chosen.length > 1 ? n === 4 ? ', all with the same four sides in another order' : ', all the same shape turned different ways' : ''}. ${chosen.length === 1 ? `It stands for the only word of ${NUMBER[n]} letters with ${k ? 'nothing but b' : 'no b at all'}: C(${n}, ${k}) = 1.` : `Each stands for one word of ${NUMBER[n]} letters with ${k === 1 ? 'one b' : `${NUMBER[k]} b’s`}, and there are C(${n}, ${k}) = ${chosen.length} such words.`} ${chosen.length === 1 ? 'It fills' : 'Together they fill'} ${(100 * chosen.length * each).toFixed(1)}% of the whole.${n === 4 ? ' A fourth direction does not fit on a screen, so the two cubes are its two slices: the first one is a units thick in that direction and the second b, and each is drawn with its share of the volume.' : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
