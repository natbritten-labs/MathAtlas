'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { lookAlikes } from '@/lib/codes/hamming';
import { Board, Ink, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

// Bits of a region: 1 = first circle P, 2 = second circle Q, 4 = third circle R.
const CIRCLES = [{ bit: 1, name: 'P', x: 0.37, y: 0.38 }, { bit: 2, name: 'Q', x: 0.63, y: 0.38 }, { bit: 4, name: 'R', x: 0.5, y: 0.62 }];
const SPOTS: Record<number, [number, number]> = { 0: [0.12, 0.88], 1: [0.24, 0.3], 2: [0.76, 0.3], 4: [0.5, 0.82], 3: [0.5, 0.26], 5: [0.34, 0.55], 6: [0.66, 0.55], 7: [0.5, 0.46] };
const REGIONS = [0, 1, 2, 3, 4, 5, 6, 7];
const names = (region: number) => CIRCLES.filter((c) => region & c.bit).map((c) => c.name).join(' and ').replace('P and Q and R', 'P, Q and R');
const ITEMS = ['1', '2', '3', '4', 'P', 'Q', 'R'];

/** Place four message bits in three overlapping checks so that no two flips look alike. */
export function OwnCircles() {
  const [spots, setSpots] = useState<number[]>([3, 3, 6, 0]);
  const [bit, setBit] = useState(1);
  const regions = [...spots, 1, 2, 4];
  const { silent, clashes } = lookAlikes(regions);
  const done = silent.length + clashes.length === 0;
  const bad = new Set([...silent, ...clashes.flat()]);
  const place = (region: number) => setSpots((s) => s.map((r, i) => (i === bit ? region : r)));

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(380, w * 0.95)} label={`Three overlapping circles. ${spots.map((s, i) => `Bit ${i + 1} is ${s ? `in ${names(s)}` : 'outside every circle'}`).join('. ')}.`}>
          {(w, h) => {
            const s = Math.min(w, h);
            const x0 = (w - s) / 2;
            const at = ([a, b]: readonly [number, number]) => [x0 + a * s, b * s] as const;
            const regionAt = (px: number, py: number) => CIRCLES.reduce((m, c) => (Math.hypot(px - (x0 + c.x * s), py - c.y * s) < 0.245 * s ? m | c.bit : m), 0);
            return (
              <>
                <rect
                  width={w} height={h} fill="transparent" style={{ cursor: 'pointer' }}
                  onClick={(e) => {
                    const b = e.currentTarget.getBoundingClientRect();
                    if (b.width) place(regionAt(((e.clientX - b.left) / b.width) * w, ((e.clientY - b.top) / b.height) * h));
                  }}
                />
                {CIRCLES.map((c) => <circle key={c.name} cx={x0 + c.x * s} cy={c.y * s} r={0.245 * s} fill={INK.check} fillOpacity={0.08} stroke={INK.check} strokeWidth={2} pointerEvents="none" />)}
                {CIRCLES.map((c, i) => {
                  const [px, py] = at(SPOTS[c.bit]);
                  const clash = bad.has(4 + i);
                  const dx = spots.includes(c.bit) ? -16 : 0;
                  return (
                    <g key={c.name} pointerEvents="none">
                      <rect x={px + dx - 13} y={py - 13} width={26} height={26} rx={4} fill={INK.background} stroke={clash ? INK.hit : INK.check} strokeWidth={2} />
                      <text x={px + dx} y={py + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={clash ? INK.hit : INK.check}>{c.name}</text>
                    </g>
                  );
                })}
                {spots.map((r, i) => {
                  const mates = spots.flatMap((q, j) => (q === r ? [j] : []));
                  const [px, py] = at(SPOTS[r]);
                  const shift = (mates.indexOf(i) - (mates.length - 1) / 2) * 32 + (r === 1 || r === 2 || r === 4 ? 16 : 0);
                  return (
                    <g key={i} pointerEvents="none">
                      <circle cx={px + shift} cy={py} r={14} fill={bad.has(i) ? INK.hit : INK.data} stroke={i === bit ? INK.picked : 'none'} strokeWidth={3} />
                      <text x={px + shift} y={py + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="#0a0a1a">{i + 1}</text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.data, 'message bit'], [INK.check, 'circle and its check bit'], [INK.hit, 'cannot be told apart from another, or not covered'], [INK.picked, 'the bit you are placing']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Bit to place</p>
            <OptionGroup aria-label="Bit to place" value={bit} onValueChange={setBit} options={[0, 1, 2, 3].map((i) => ({ value: i, label: `Bit ${i + 1}` }))} />
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Put it in these circles (or tap the drawing)</p>
            <OptionGroup aria-label="Circles for this bit" value={spots[bit]} onValueChange={place} options={REGIONS.map((r) => ({ value: r, label: r ? names(r).replace(/ and |, /g, '') : 'none' }))} />
          </div>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="text-muted-foreground"><tr><th className="py-1 font-normal">If this bit flips</th><th className="font-normal">these circles fail</th><th className="font-normal">and we would blame</th></tr></thead>
          <tbody>
            {regions.map((r, i) => {
              const same = regions.flatMap((q, j) => (q === r ? [ITEMS[j]] : []));
              return (
                <tr key={i} className="border-t">
                  <td className="py-1">{i < 4 ? `message bit ${i + 1}` : `check ${ITEMS[i]}`}</td>
                  <td>{r ? names(r) : 'none'}</td>
                  <td className={r && same.length === 1 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}>{!r ? 'nothing: unseen' : same.length === 1 ? `${same[0]}, correctly` : same.join(' or ')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <DemoCallout tone={done ? 'emerald' : 'amber'}>
          {done
            ? 'You have built Hamming’s code. Seven bits, seven different patterns of failure, and an eighth pattern, no failure at all, for an intact word. With three checks there is no room for even one more bit.'
            : silent.length
              ? `Message bit ${silent[0] + 1} is in no circle, so nobody would notice if it flipped. Move it.`
              : `${clashes[0].map((i) => (i < 4 ? `Bit ${i + 1}` : `check ${ITEMS[i]}`)).join(' and ')} make the same circles fail. Give every bit its own combination.`}
        </DemoCallout>
        <ActionButton onClick={() => setSpots([3, 3, 6, 0])}>Start over</ActionButton>
        <DemoNote>Each circle’s check bit makes the number of ones inside that circle even. A flip breaks every circle it lies in.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
