'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { alarms, decodeSurface, logicalFlip, surfaceCode } from '@/lib/codes/surface';
import { Board, Key, PixelSvg, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const NOISE_COLOUR = INK.hit;

/** A surface code under bit flips, with a decoder that sees only the alarms. */
export function SurfacePatch() {
  const [d, setD] = useState(5);
  const [flips, setFlips] = useState<ReadonlySet<number>>(new Set([6, 11, 18]));
  const [rate, setRate] = useState(8);
  const [seed, setSeed] = useState(1);
  const [reveal, setReveal] = useState(true);
  const [repair, setRepair] = useState(true);
  const code = surfaceCode(d);
  const alarmed = useMemo(() => alarms(code, flips), [code, flips]);
  const decoded = useMemo(() => decodeSurface(code, alarmed), [alarmed, code]);
  const failed = logicalFlip(code, flips, decoded.correction);
  const exact = flips.size === decoded.correction.size && [...flips].every((q) => decoded.correction.has(q));
  const [pick, setPick] = useState(12);
  const toggle = (q: number) => setFlips((s) => { const n = new Set(s); if (!n.delete(q)) n.add(q); return n; });
  const random = () => {
    const rng = makeRng(seed * 31 + d);
    setSeed(seed + 1);
    setFlips(new Set(Array.from({ length: d * d }, (_, q) => q).filter(() => rng() < rate / 100)));
  };
  const chain = () => setFlips(new Set(Array.from({ length: d }, (_, r) => r * d + (d >> 1))));

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(440, w)} label={`Surface code with ${d * d} data qubits, ${flips.size} flipped, ${alarmed.length} alarms.`}>
          {(w, h) => {
            const pitch = Math.min(w, h) / (d + 0.6);
            const x0 = (w - (d - 1) * pitch) / 2;
            const y0 = (h - (d - 1) * pitch) / 2;
            const at = (q: number) => [x0 + (q % d) * pitch, y0 + Math.floor(q / d) * pitch] as const;
            const tile = (c: { row: number; col: number; qubits: number[] }) => {
              const cx = x0 + (c.col + 0.5) * pitch;
              const cy = y0 + (c.row + 0.5) * pitch;
              if (c.qubits.length === 4) return { path: `M${cx - pitch / 2},${cy - pitch / 2}h${pitch}v${pitch}h${-pitch}Z`, cx, cy };
              // Half-size checks on the rim are drawn as a bulge over their two qubits.
              const [a, b] = c.qubits.map(at);
              const ox = (a[0] + b[0]) / 2;
              const oy = (a[1] + b[1]) / 2;
              return { path: `M${a[0]},${a[1]}Q${ox + (cx - ox) * 1.5},${oy + (cy - oy) * 1.5} ${b[0]},${b[1]}Z`, cx: ox + (cx - ox) * 0.45, cy: oy + (cy - oy) * 0.45 };
            };
            const r = Math.min(15, pitch * 0.27);
            return (
              <>
                {code.others.map((c, i) => <path key={i} d={tile(c).path} fill="rgba(148,163,184,0.10)" />)}
                {code.checks.map((c, i) => {
                  const t = tile(c);
                  const on = alarmed.includes(i);
                  return (
                    <g key={i}>
                      <path d={t.path} fill={on ? INK.check : 'rgba(251,191,36,0.16)'} opacity={on ? 0.85 : 1} />
                      {on && <text x={t.cx} y={t.cy + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK.background}>!</text>}
                    </g>
                  );
                })}
                {Array.from({ length: d * d }, (_, q) => {
                  const [x, y] = at(q);
                  return (
                    <g key={q} onClick={() => { setPick(q); toggle(q); }} style={{ cursor: 'pointer' }}>
                      <circle cx={x} cy={y} r={pitch * 0.45} fill="transparent" />
                      <circle cx={x} cy={y} r={r} fill={reveal && flips.has(q) ? NOISE_COLOUR : INK.data} />
                      {q === Math.min(pick, d * d - 1) && <circle cx={x} cy={y} r={3} fill={INK.picked} />}
                      {repair && decoded.correction.has(q) && <circle cx={x} cy={y} r={r + 4} fill="none" stroke={INK.fixed} strokeWidth={3} />}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.data, 'data qubit'], ...(reveal ? [[INK.hit, 'flipped, which no one can see'] as const] : []), [INK.check, 'bright with “!”: a check that found odd parity'], [INK.fixed, 'ring: qubit the decoder flips back'], [INK.picked, 'dot: the qubit you last chose']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Size of the patch" value={d} onValueChange={(v) => { setD(v); setFlips(new Set()); }} options={[3, 5, 7, 9].map((v) => ({ value: v, label: `${v} × ${v}` }))} />
        <LabeledSlider label="Chance that each qubit flips" value={rate} displayValue={`${rate}%`} min={1} max={25} onValueChange={setRate} />
        <LabeledSlider label="Qubit to flip, counting along the rows" value={Math.min(pick, d * d - 1) + 1} min={1} max={d * d} onValueChange={(v) => setPick(v - 1)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => toggle(Math.min(pick, d * d - 1))}>Flip this qubit</ActionButton>
          <ActionButton primary onClick={random}>Random errors</ActionButton>
          <ActionButton onClick={chain}>A line from top to bottom</ActionButton>
          <ActionButton onClick={() => setFlips(new Set())}>Clear</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={reveal} onPressedChange={setReveal}>Show the errors</ToggleButton>
          <ToggleButton pressed={repair} onPressedChange={setRepair}>Show the repair</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={flips.size} label="qubits flipped" tone="rose" />
          <DemoStat value={`${alarmed.length} of ${code.checks.length}`} label="checks alarmed" tone="amber" />
          <DemoStat value={decoded.correction.size} label="qubits flipped back" tone="emerald" />
        </div>
        <DemoCallout tone={flips.size === 0 ? undefined : failed ? 'rose' : 'emerald'}>
          {flips.size === 0
            ? 'Press qubits to flip them, or ask for random errors.'
            : alarmed.length === 0
              ? failed
                ? 'A line of flips runs from the top edge to the bottom edge and sets off no alarm at all. The protected qubit has been flipped and nothing shows it. The larger the patch, the longer such a line must be.'
                : 'No check objects. These flips form closed loops, or end twice on the same edge, and they leave the protected qubit unharmed.'
              : failed
                ? 'The repair silences every alarm, but the flips and the repair together make a line from the top edge to the bottom one. The protected qubit has been flipped. The decoder does not know.'
                : exact
                  ? 'The decoder saw only the alarms, which mark the ends of chains of flips. It found exactly the right qubits.'
                  : 'The repair is not the same as the errors, and it does not need to be. Together they form closed loops or join an edge to itself, which has no effect on the protected qubit.'}
        </DemoCallout>
        <DemoNote>The grey tiles are the checks for sign flips, which work in the same way from side to side. The decoder pairs up alarms with each other or with an edge using as few flips as possible (minimum-weight matching). {plural(d * d, 'data qubit')} and {d * d - 1} helpers that do the measuring protect one qubit.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
