'use client';

import React, { useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  BEST_3SAT_BASE,
  log10Best3Sat,
  log10ExhaustiveSearch,
  log10GroverSearch,
  log10NumberFieldSieve,
  log10Shor,
  log10TrialDivision,
} from '@/lib/pnp/quantum';
import { GROWTH, INK, label, useCanvas } from '../shared/canvas';
import { SECONDS, durationFromLog10, fromLog10, grouped } from './shared';

/**
 * Left: where BQP sits among the classical classes, with what is proved drawn
 * solid and what is only believed said to be so. Right: a calculator that
 * turns the scaling formulas into times at a chosen machine speed.
 */

// ---------------------------------------------------------------------------
// The map
// ---------------------------------------------------------------------------

type RegionId = 'P' | 'BPP' | 'BQP' | 'NP' | 'coNP' | 'PSPACE' | 'factoring' | 'npc' | 'beyond';
type Standing = 'Theorem' | 'Belief' | 'Open' | 'Theorem about oracles';

interface Region {
  id: RegionId;
  name: string;
  standing: Standing;
  text: string;
}

const REGIONS: Region[] = [
  {
    id: 'BQP',
    name: 'BQP',
    standing: 'Open',
    text: 'Problems a quantum computer solves in polynomial time, with error at most 1/3 (Bernstein and Vazirani, 1993). Proved: BPP ⊆ BQP ⊆ PSPACE. Not proved: that BQP is any larger than P. How BQP sits against NP is unknown in both directions, which is why its outline is dashed: NP is not known to be inside BQP, and BQP is not known to be inside NP.',
  },
  {
    id: 'npc',
    name: 'NP-complete problems',
    standing: 'Belief',
    text: 'Satisfiability, colouring, the travelling salesman problem and the rest. They are drawn outside BQP because most researchers believe they are, not because anyone has proved it. What is proved: a quantum computer that treats the problem as a black box cannot beat a square-root speed-up (Bennett, Bernstein, Brassard and Vazirani, 1997). If one NP-complete problem were in BQP, all of NP would be.',
  },
  {
    id: 'factoring',
    name: 'Factoring',
    standing: 'Theorem',
    text: 'As a yes-or-no question: does N have a factor below k? It is in NP and in co-NP, because the list of prime factors certifies either answer, and it is in BQP by Shor’s algorithm (1994). It is not known to be in P. It is not believed to be NP-complete: a complete problem inside NP ∩ co-NP would force NP = co-NP.',
  },
  {
    id: 'beyond',
    name: 'A problem beyond the hierarchy',
    standing: 'Theorem about oracles',
    text: 'In 2018 Ran Raz and Avishay Tal built an oracle relative to which BQP is not contained in the polynomial hierarchy, a tower of classes that has NP and co-NP on its first floor. In that world a quantum computer quickly solves a problem that lies far beyond NP. It is a statement about black boxes: evidence that BQP and NP are different kinds of power, not a proof about real problems.',
  },
  {
    id: 'P',
    name: 'P',
    standing: 'Theorem',
    text: 'Problems a classical computer solves in polynomial time. P ⊆ BPP ⊆ BQP: a quantum computer can do everything a classical one can, at essentially the same speed.',
  },
  {
    id: 'BPP',
    name: 'BPP',
    standing: 'Theorem',
    text: 'Polynomial time with coin flips and bounded error. BPP ⊆ BQP, since a quantum computer can produce random bits (Bernstein and Vazirani, 1993). Most researchers believe BPP = P. Whether BPP lies inside NP is not known, so it is drawn poking out of NP.',
  },
  {
    id: 'NP',
    name: 'NP',
    standing: 'Open',
    text: 'Problems whose yes-answers have short certificates that can be checked in polynomial time. P ⊆ NP ⊆ PSPACE is proved. Whether NP ⊆ BQP is open, and most researchers believe the answer is no.',
  },
  {
    id: 'coNP',
    name: 'co-NP',
    standing: 'Open',
    text: 'Problems whose no-answers have short checkable certificates. It is believed, not proved, to differ from NP. Its relation to BQP is as unknown as that of NP.',
  },
  {
    id: 'PSPACE',
    name: 'PSPACE',
    standing: 'Theorem',
    text: 'Everything solvable with a polynomial amount of memory. BQP ⊆ PSPACE: a classical machine can add up the amplitudes of a quantum computation one path at a time, very slowly but in little space. So a quantum computer solves no problem that a classical computer cannot solve. The only question is speed.',
  },
];

const PIVOT: [number, number] = [182, 258];
const at = (distance: number, degrees: number): [number, number] => [
  PIVOT[0] + distance * Math.cos((degrees * Math.PI) / 180),
  PIVOT[1] - distance * Math.sin((degrees * Math.PI) / 180),
];

function Lobe({
  degrees,
  offset = 92,
  rx = 118,
  ry = 64,
  ...props
}: { degrees: number; offset?: number; rx?: number; ry?: number } & React.SVGProps<SVGEllipseElement>) {
  const [cx, cy] = at(offset, degrees);
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${-degrees} ${cx} ${cy})`} {...props} />;
}

const STANDING_TONE: Record<Standing, 'emerald' | 'amber' | 'indigo'> = {
  Theorem: 'emerald',
  Belief: 'amber',
  Open: 'indigo',
  'Theorem about oracles': 'emerald',
};

function ClassMap({ selected, onSelect }: { selected: RegionId; onSelect: (id: RegionId) => void }) {
  const stroke = (id: RegionId) => (selected === id ? 3 : 1.5);
  const pick = (id: RegionId) => ({ onClick: () => onSelect(id), style: { cursor: 'pointer' } });
  const [fx, fy] = at(50, 100);
  const [cx, cy] = at(178, 80);
  const [bx, by] = at(170, 140);
  const text = { fontSize: 13, fontWeight: 600, pointerEvents: 'none' as const };
  const small = { fontSize: 11, pointerEvents: 'none' as const };
  return (
    <svg
      viewBox="0 24 372 288"
      className="block h-auto w-full"
      style={{ background: INK.background, maxHeight: 420 }}
      role="img"
      aria-label="A map of complexity classes. P sits inside BPP, which sits inside BQP, and everything sits inside PSPACE. NP and co-NP overlap BQP; the outline of BQP is dashed because its relation to NP is unknown. Factoring lies in BQP, NP and co-NP at once. The NP-complete problems are drawn outside BQP, which is a belief and not a theorem."
    >
      <rect x={4} y={30} width={364} height={276} rx={14} fill="rgba(148, 163, 184, 0.05)" stroke={INK.axis} strokeWidth={stroke('PSPACE')} {...pick('PSPACE')} />
      <Lobe degrees={80} fill="rgba(251, 113, 133, 0.10)" stroke={INK.hard} strokeWidth={stroke('NP')} {...pick('NP')} />
      <Lobe degrees={35} fill="rgba(251, 113, 133, 0.05)" stroke={INK.no} strokeWidth={stroke('coNP')} {...pick('coNP')} />
      <Lobe degrees={140} fill="rgba(129, 140, 248, 0.14)" stroke={INK.accent} strokeDasharray="6 5" strokeWidth={stroke('BQP')} {...pick('BQP')} />
      <Lobe degrees={140} offset={12} rx={36} ry={28} fill="rgba(163, 230, 53, 0.10)" stroke={INK.coin} strokeWidth={stroke('BPP')} {...pick('BPP')} />
      <circle cx={PIVOT[0]} cy={PIVOT[1]} r={22} fill={INK.easySoft} stroke={INK.easy} strokeWidth={stroke('P')} {...pick('P')} />

      <text x={16} y={50} fill={INK.dim} {...text}>
        PSPACE
      </text>
      <text x={at(150, 150)[0]} y={at(150, 150)[1]} fill={INK.accent} textAnchor="middle" {...text}>
        BQP
      </text>
      <text x={at(150, 72)[0]} y={at(150, 72)[1]} fill={INK.hard} textAnchor="middle" {...text}>
        NP
      </text>
      <text x={at(162, 30)[0]} y={at(162, 30)[1]} fill={INK.hard} textAnchor="middle" {...text}>
        co-NP
      </text>
      <text x={PIVOT[0]} y={PIVOT[1] + 5} fill={INK.easy} textAnchor="middle" {...text}>
        P
      </text>
      <text x={at(37, 140)[0]} y={at(37, 140)[1] + 4} fill={INK.coin} textAnchor="middle" {...small}>
        BPP
      </text>

      {(
        [
          ['factoring', fx, fy, INK.witness, 'factoring', 9, 4, 'start'],
          ['npc', cx, cy, INK.hard, 'NP-complete', 10, 4, 'start'],
          ['beyond', bx, by, INK.accent, 'beyond NP (oracle)', -2, -12, 'middle'],
        ] as const
      ).map(([id, x, y, colour, name, dx, dy, anchor]) => (
        <g key={id} {...pick(id)}>
          <circle cx={x} cy={y} r={15} fill="transparent" />
          <circle cx={x} cy={y} r={selected === id ? 7 : 5} fill={colour} stroke={INK.background} strokeWidth={1.5} />
          <text x={x + dx} y={y + dy} fill={INK.text} textAnchor={anchor} {...small}>
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// The calculator
// ---------------------------------------------------------------------------

type Task = 'rsa' | 'key' | 'sat';

const TASKS = [
  { value: 'rsa' as const, label: 'Break RSA' },
  { value: 'key' as const, label: 'Find a secret key' },
  { value: 'sat' as const, label: 'Solve 3-SAT' },
];
const RSA_SIZES = [512, 1024, 2048, 4096].map((bits) => ({ value: bits, label: `${grouped(bits)} bits` }));
const KEY_SIZES = [128, 256].map((bits) => ({ value: bits, label: `${bits} bits` }));

interface Method {
  name: string;
  detail: string;
  colour: string;
  tone: 'rose' | 'amber' | 'indigo' | 'cyan';
  /** log₁₀ of the number of operations, or null when the method does not apply. */
  log10Ops: number | null;
}

function methodsFor(task: Task, rsaBits: number, keyBits: number, variables: number): Method[] {
  const shor = 'Shor’s algorithm';
  if (task === 'rsa') {
    return [
      { name: 'Classical brute force', detail: 'trial division up to √N', colour: INK.hard, tone: 'rose', log10Ops: log10TrialDivision(rsaBits) },
      { name: 'Best known classical method', detail: 'the number field sieve', colour: GROWTH.subExponential, tone: 'amber', log10Ops: log10NumberFieldSieve(rsaBits) },
      { name: 'Grover-style quantum search', detail: 'square root of the brute-force count', colour: INK.accent, tone: 'indigo', log10Ops: log10GroverSearch(rsaBits / 2) },
      { name: shor, detail: 'about (log₂ N)³ quantum operations', colour: GROWTH.polynomial, tone: 'cyan', log10Ops: log10Shor(rsaBits) },
    ];
  }
  if (task === 'key') {
    return [
      { name: 'Classical brute force', detail: 'try every key', colour: INK.hard, tone: 'rose', log10Ops: log10ExhaustiveSearch(keyBits) },
      { name: 'Best known classical method', detail: 'for a well-designed cipher, nothing much better than trying every key', colour: GROWTH.subExponential, tone: 'amber', log10Ops: log10ExhaustiveSearch(keyBits) },
      { name: 'Grover-style quantum search', detail: 'about the square root of the number of keys', colour: INK.accent, tone: 'indigo', log10Ops: log10GroverSearch(keyBits) },
      { name: shor, detail: 'does not apply: there is no period to find', colour: GROWTH.polynomial, tone: 'cyan', log10Ops: null },
    ];
  }
  return [
    { name: 'Classical brute force', detail: 'try all 2ⁿ assignments', colour: INK.hard, tone: 'rose', log10Ops: log10ExhaustiveSearch(variables) },
    { name: 'Best known classical method', detail: `about ${BEST_3SAT_BASE}ⁿ steps`, colour: GROWTH.subExponential, tone: 'amber', log10Ops: log10Best3Sat(variables) },
    { name: 'Grover-style quantum search', detail: 'square root of 2ⁿ, which is about 1.414ⁿ', colour: INK.accent, tone: 'indigo', log10Ops: log10GroverSearch(variables) },
    { name: shor, detail: 'does not apply: there is no period to find', colour: GROWTH.polynomial, tone: 'cyan', log10Ops: null },
  ];
}

const AXIS_MIN = -9;
const AXIS_MAX = 40;
const LOG_UNIVERSE = Math.log10(SECONDS.universe);
const LANDMARKS: [number, string][] = [
  [0, '1 s'],
  [Math.log10(SECONDS.hour), '1 h'],
  [Math.log10(SECONDS.year), '1 yr'],
  [LOG_UNIVERSE, 'age of the universe'],
];

export function WhatQuantumChanges() {
  const [selected, setSelected] = useState<RegionId>('BQP');
  const [task, setTask] = useState<Task>('rsa');
  const [rsaBits, setRsaBits] = useState(2048);
  const [keyBits, setKeyBits] = useState(128);
  const [variables, setVariables] = useState(300);
  const [speed, setSpeed] = useState(9);

  const region = REGIONS.find((r) => r.id === selected) ?? REGIONS[0];
  const methods = methodsFor(task, rsaBits, keyBits, variables);
  const seconds = methods.map((m) => (m.log10Ops === null ? null : m.log10Ops - speed));
  const applicable = seconds.filter((s): s is number => s !== null);
  const allBeyond = applicable.every((s) => s > LOG_UNIVERSE);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const left = 14;
      const right = 16;
      const plotW = Math.max(1, width - left - right);
      const x = (v: number) => left + ((Math.max(AXIS_MIN, Math.min(AXIS_MAX, v)) - AXIS_MIN) / (AXIS_MAX - AXIS_MIN)) * plotW;
      const top = 10;
      const bottom = height - 34;
      const row = (bottom - top) / methods.length;

      for (const [value, name] of LANDMARKS) {
        const universe = value === LOG_UNIVERSE;
        ctx.strokeStyle = universe ? INK.text : INK.open;
        ctx.setLineDash(universe ? [] : [3, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x(value), top);
        ctx.lineTo(x(value), bottom + 4);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, name, x(value) + (universe ? 4 : 0), bottom + 16, universe ? INK.text : INK.dim, universe ? 'left' : 'center');
      }

      methods.forEach((method, i) => {
        const y = top + i * row;
        const value = seconds[i];
        const text = value === null ? `${method.name}: does not apply` : `${method.name}: ${durationFromLog10(value)}`;
        label(ctx, text, left, y + 12, value === null ? INK.muted : INK.text);
        if (value === null) return;
        const end = x(value);
        const barTop = y + 24;
        const barHeight = Math.max(8, Math.min(16, row - 34));
        ctx.fillStyle = method.colour;
        ctx.fillRect(left, barTop, Math.max(3, end - left), barHeight);
        if (value > AXIS_MAX) {
          ctx.beginPath();
          ctx.moveTo(end, barTop - 4);
          ctx.lineTo(end + 12, barTop + barHeight / 2);
          ctx.lineTo(end, barTop + barHeight + 4);
          ctx.closePath();
          ctx.fill();
        }
      });
    },
    [methods.map((m) => m.log10Ops).join(','), speed, task],
  );

  const [brute, bestClassical, grover, shor] = seconds;
  let story: React.ReactNode;
  if (task === 'rsa') {
    story = (
      <>
        At {fromLog10(speed)} operations a second, the best classical method known needs{' '}
        {durationFromLog10(bestClassical ?? 0)} to factor a {grouped(rsaBits)}-bit modulus, and Shor’s algorithm needs{' '}
        {durationFromLog10(shor ?? 0)}. This is the one place on the page where a quantum computer changes “never” into
        “soon”. A Grover-style search for a factor would still take {durationFromLog10(grover ?? 0)}: the gain comes
        from the periodic structure of the problem, not from being quantum as such.
      </>
    );
  } else if (task === 'key') {
    story = (
      <>
        Grover’s search turns 2<sup>{keyBits}</sup> trial keys into about 2<sup>{keyBits / 2}</sup> steps:{' '}
        {durationFromLog10(grover ?? 0)} at this speed, against {durationFromLog10(brute ?? 0)} classically.{' '}
        {keyBits === 128
          ? 'That is a real weakening, and the remedy is cheap: switch to 256-bit keys, and the quantum search faces 2¹²⁸ steps again.'
          : 'With 256-bit keys the quantum search is back to 2¹²⁸ steps, as hopeless as the classical search of a 128-bit key. Doubling the key length cancels the square root.'}
      </>
    );
  } else {
    story = (
      <>
        With n = {variables} variables,{' '}
        {allBeyond
          ? 'every bar, the quantum one included, is beyond the age of the universe.'
          : `the fastest method here needs ${durationFromLog10(Math.min(...applicable))}; slide n up and every bar passes the age of the universe.`}{' '}
        {(grover ?? 0) > (bestClassical ?? 0)
          ? 'Notice that the quantum search of all assignments is slower than the best classical algorithm, which uses the structure of the formula instead of searching blindly. '
          : ''}
        A square-root speed-up of an exponential is still an exponential: it doubles the size of problem you can reach,
        and stops there.
      </>
    );
  }

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 lg:grid-cols-2" style={{ background: INK.background }}>
        <ClassMap selected={selected} onSelect={setSelected} />
        <canvas
          ref={canvasRef}
          className="block w-full self-center"
          style={{ height: 300 }}
          role="img"
          aria-label={`Time for each method on a log scale. ${methods
            .map((m, i) => `${m.name}: ${seconds[i] === null ? 'does not apply' : durationFromLog10(seconds[i] ?? 0)}`)
            .join('. ')}.`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <OptionGroup
              aria-label="Part of the map to explain"
              options={REGIONS.map((r) => ({ value: r.id, label: r.name }))}
              value={selected}
              onValueChange={setSelected}
            />
            <DemoCallout tone={STANDING_TONE[region.standing]}>
              <strong>
                {region.name} — {region.standing.toLowerCase()}.
              </strong>{' '}
              {region.text}
            </DemoCallout>
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <OptionGroup aria-label="Task" options={TASKS} value={task} onValueChange={setTask} />
              {task === 'rsa' && <OptionGroup aria-label="Size of the RSA modulus" options={RSA_SIZES} value={rsaBits} onValueChange={setRsaBits} />}
              {task === 'key' && <OptionGroup aria-label="Length of the key" options={KEY_SIZES} value={keyBits} onValueChange={setKeyBits} />}
            </div>
            {task === 'sat' && (
              <LabeledSlider label="Variables in the formula, n" value={variables} displayValue={`n = ${variables}`} min={20} max={500} step={10} onValueChange={setVariables} />
            )}
            <LabeledSlider
              label="Machine speed, operations per second"
              value={speed}
              displayValue={fromLog10(speed)}
              min={3}
              max={15}
              onValueChange={setSpeed}
            />
            <DemoCallout tone={task === 'sat' && allBeyond ? 'rose' : 'indigo'}>{story}</DemoCallout>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {methods.map((method, i) => (
            <DemoStat
              key={method.name}
              value={method.log10Ops === null ? 'n/a' : fromLog10(method.log10Ops)}
              label={`operations — ${method.name.toLowerCase()}: ${method.detail}`}
              tone={method.tone}
              className={seconds[i] === null ? 'opacity-60' : undefined}
            />
          ))}
        </div>
        <DemoNote>
          Map: tap a region or a dot. Nesting is drawn only where a containment is proved; the dashed indigo outline is
          BQP, whose position against NP nobody knows; dots are particular problems, placed where they are known or
          believed to lie. Calculator: rose is classical brute force, amber the best classical method known, indigo a
          Grover-style quantum search, sky Shor’s algorithm. It counts abstract operations from the scaling formulas and
          gives the quantum computer the same speed as the classical one with no error-correction overhead. Real quantum
          operations are far slower and costlier, so the quantum bars are optimistic. The time axis stops at 10
          <sup>40</sup> seconds; an arrowhead means the bar runs off it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
