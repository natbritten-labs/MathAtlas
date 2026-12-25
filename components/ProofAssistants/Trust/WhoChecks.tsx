'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { vouch } from '@/lib/proof-assistants/trust';
import { Board, Box, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

const MOST = 6;
export function WhoChecks() {
  const [m, setM] = useState(3);
  const [n, setN] = useState(3);
  const [broken, setBroken] = useState(false);
  const { can, why } = vouch(m, n, broken);
  const tone = can === true ? INK.good : can === 'worthless' ? INK.axiom : INK.bad;
  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={270} label={`A system with ${m} floors ${can === true ? 'can vouch' : 'cannot vouch'} for one with ${n}`}>
          {(w, h) => {
            const wide = Math.min(150, w * 0.32);
            const floor = (h - 62) / MOST;
            const tower = (x: number, k: number, colour: string, name: string, cracked: boolean) => (
              <g>
                {Array.from({ length: k }, (_, i) => (
                  <g key={i}>
                    <rect x={x} y={h - 30 - (i + 1) * floor + 2} width={wide} height={floor - 3} rx={3} fill={colour} opacity={0.28 + 0.1 * i} />
                    <text x={x + wide / 2} y={h - 30 - (i + 0.5) * floor + 4} textAnchor="middle" fontSize={12} fill={INK.text}>{i ? `Type ${i}` : 'Type'}</text>
                  </g>
                ))}
                {cracked && <path d={`M${x + wide * 0.55},${h - 30}l-10,${-floor * k * 0.35}l14,${-floor * k * 0.25}l-9,${-floor * k * 0.4 + 2}`} fill="none" stroke={INK.bad} strokeWidth={3} />}
                <text x={x + wide / 2} y={h - 12} textAnchor="middle" fontSize={12} fill={INK.dim}>{name}</text>
              </g>
            );
            const [a, b] = [8, w - wide - 8];
            const y = Math.max(34, h - 30 - Math.max(m, n) * floor - 6);
            return (
              <>
                {tower(a, m, INK.type, 'proves it', broken)}
                {tower(b, n, INK.known, 'is vouched for', false)}
                <path d={`M${a + wide / 2},${y}C${a + wide},${y - 26} ${b},${y - 26} ${b + wide / 2},${y}`} fill="none" stroke={tone} strokeWidth={2.5} strokeDasharray={can === true ? undefined : '6 5'} />
                <text x={w / 2} y={h / 2} textAnchor="middle" fontSize={22} fontWeight={700} fill={tone}>{can === true ? '✓' : can === 'worthless' ? '!' : '✕'}</text>
              </>
            );
          }}
        </PixelSvg>
        <Box tone={tone} title={can === true ? 'It can be proved that the second system has no contradiction' : can === 'worthless' ? 'It “proves” it, and this means nothing' : 'No such proof exists, unless the first system is broken'}><p className="text-sm">{why}</p></Box>
      </Board>
      <DemoControls>
        <LabeledSlider label="Floors in the system that proves it" value={m} min={1} max={MOST} onValueChange={setM} />
        <LabeledSlider label="Floors in the system it is about" value={n} min={1} max={MOST} onValueChange={setN} />
        <OptionGroup aria-label="State of the first system" options={[{ value: 'fine', label: 'The first has no contradiction' }, { value: 'broken', label: 'The first has one' }]} value={broken ? 'broken' : 'fine'} onValueChange={(v) => setBroken(v === 'broken')} />
        <DemoCallout tone={can === true ? 'emerald' : 'amber'}>
          {can === true ? 'You have moved the question one floor up. Now you have to trust the taller tower.'
            : can === 'worthless' ? 'This is why nobody is convinced by a system that praises itself.'
              : 'No tower is tall enough to vouch for itself. Trust in the rules has to come from outside: from understanding them, and from decades of use.'}
        </DemoCallout>
        <DemoNote>The picture is simplified. Each system here is type theory like ours, with the number of universes shown. Lean allows as many as you like, and a model of its rules was built in set theory by Mario Carneiro, with extra axioms about very large sets.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
