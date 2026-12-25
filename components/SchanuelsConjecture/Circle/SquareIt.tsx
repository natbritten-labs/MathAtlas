'use client';

import React, { useState } from 'react';
import { SvgMathText } from '@/components/shared/MathText';
import { RECIPES } from '@/lib/schanuel/lindemann';
import { Board, DemoCallout, DemoControls, DemoFrame, Key, LabeledSlider, OptionGroup, PixelSvg, Stat, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const SIZES = [
  { name: 'a dinner plate', r: 0.13 },
  { name: 'a circus ring', r: 6.5 },
  { name: 'a running track', r: 60 },
  { name: 'a city', r: 1e4 },
  { name: 'the Earth', r: 6.371e6 },
  { name: 'the Moon’s orbit', r: 3.844e8 },
  { name: 'the Earth’s orbit', r: 1.496e11 },
  { name: 'Neptune’s orbit', r: 4.5e12 },
];
const LENGTHS: readonly [number, string][] = [[1e3, 'km'], [1, 'm'], [1e-3, 'mm'], [1e-6, 'thousandths of a mm'], [1e-9, 'millionths of a mm']];
const COMPARE: readonly [number, string][] = [[1e4, 'more than a city'], [1e2, 'more than a football pitch'], [1, 'more than a big step'], [1e-2, 'wider than a finger'], [1e-3, 'more than the thickness of a coin'], [1e-4, 'more than the width of a hair'], [1e-6, 'less than the width of a hair'], [1e-9, 'smaller than a bacterium'], [0, 'smaller than an atom']];
const lengthText = (m: number): string => {
  const [unit, name] = LENGTHS.find(([u]) => m >= u) ?? LENGTHS[LENGTHS.length - 1];
  const v = m / unit;
  return `${v >= 1e4 ? Math.round(v).toLocaleString('en-US') : +v.toPrecision(2)} ${name}`;
};

/** Squares that nearly match a circle, on circles of every size. */
export function SquareIt() {
  const [id, setId] = useState('kochanski');
  const [size, setSize] = useState(4);
  const recipe = RECIPES.find((r) => r.id === id)!;
  const { name, r } = SIZES[size];
  const side = r * Math.sqrt(recipe.value);
  const gap = Math.abs(side - r * Math.sqrt(Math.PI));
  const over = recipe.value > Math.PI;
  // The magnifier shows the two edges a fixed distance apart, so its power is whatever that takes.
  const power = Math.round(Math.log10((r * 0.12) / gap));
  const bar = 10 ** Math.floor(Math.log10(gap));
  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => (w < 480 ? 420 : 280)} label={`A circle the size of ${name} with a square of almost the same area. Under the magnifier the edge of the square is off by ${lengthText(gap)}.`}>
          {(w, h) => {
            const phone = w < 480;
            const R = phone ? 78 : 96;
            const [cx, cy] = phone ? [w / 2, 105] : [w * 0.27, h / 2];
            const half = (R * Math.sqrt(Math.PI)) / 2;
            const [mx, my, mr] = phone ? [w / 2, 310, 92] : [w * 0.75, h / 2, 112];
            const corner = [cx + half, cy - half * 0.25];
            const px = (0.46 * mr * gap) / (bar * Math.ceil(gap / bar));
            return (
              <g>
                <circle cx={cx} cy={cy} r={R} fill="rgba(56,189,248,0.16)" stroke={INK.algebraic} strokeWidth={2.5} />
                <rect x={cx - half} y={cy - half} width={2 * half} height={2 * half} fill="rgba(167,139,250,0.14)" stroke={INK.input} strokeWidth={2.5} />
                <line x1={corner[0]} y1={corner[1]} x2={mx - (phone ? 0 : mr)} y2={my - (phone ? mr : 0)} stroke={INK.slate} strokeWidth={1} strokeDasharray="3 4" />
                <circle cx={corner[0]} cy={corner[1]} r={5} fill="none" stroke={INK.white} strokeWidth={1.5} />
                <clipPath id="square-it-lens"><circle cx={mx} cy={my} r={mr} /></clipPath>
                <circle cx={mx} cy={my} r={mr} fill="#050510" stroke={INK.slate} strokeWidth={2} />
                <g clipPath="url(#square-it-lens)">
                  <rect x={mx - mr} y={my - mr} width={mr + (over ? px : -px) / 2} height={2 * mr} fill="rgba(167,139,250,0.24)" />
                  <line x1={mx + (over ? px : -px) / 2} x2={mx + (over ? px : -px) / 2} y1={my - mr} y2={my + mr} stroke={INK.input} strokeWidth={3} />
                  <line x1={mx - (over ? px : -px) / 2} x2={mx - (over ? px : -px) / 2} y1={my - mr} y2={my + mr} stroke={INK.good} strokeWidth={3} strokeDasharray="8 5" />
                </g>
                <line x1={mx - px / 2} x2={mx + px / 2} y1={my + 26} y2={my + 26} stroke={INK.white} strokeWidth={2} />
                <text x={mx} y={my + 46} textAnchor="middle" fontSize={13} fill={INK.white} stroke="#050510" strokeWidth={5} paintOrder="stroke">{lengthText(gap)}</text>
                <text x={mx} y={my - mr - 8} textAnchor="middle" fontSize={12} fill={INK.dim}>{power < 1 ? 'not magnified' : <SvgMathText>{`magnified about ${power < 4 ? (10 ** power).toLocaleString('en-US') : `10^${power}`} times`}</SvgMathText>}</text>
              </g>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.algebraic, 'the circle'], [INK.input, 'the square you can draw'], [INK.good, 'where its edge should be']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Recipe in place of π" value={id} onValueChange={setId} options={RECIPES.map((x) => ({ value: x.id, label: x.label }))} />
        <LabeledSlider label="A circle the size of" value={size} displayValue={name} min={0} max={SIZES.length - 1} onValueChange={setSize} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={recipe.value.toFixed(11)} label="the number used instead of π = 3.14159265359" />
          <Stat value={lengthText(gap)} label="error in the side of the square" />
        </div>
        <DemoCallout>
          {withMath(recipe.who)} On a circle the size of {name}, a square built with it would be too {over ? 'large' : 'small'}: its side is off by {lengthText(gap)}. That is {COMPARE.find(([m]) => gap >= m)![1]}. {recipe.id === '22/7' || recipe.id === 'roots' ? 'Other recipes do much better, but none is exact.' : 'It is still not zero, and no recipe of this kind can make it zero.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
