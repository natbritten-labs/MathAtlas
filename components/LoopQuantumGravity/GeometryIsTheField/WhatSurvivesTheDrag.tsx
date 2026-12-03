'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

type Status = 'fixed' | 'solved' | 'derived' | 'split';

interface Structure {
  name: string;
  status: Status;
  detail: string;
}

interface Theory {
  id: string;
  name: string;
  short: string;
  year: string;
  covariant: boolean;
  covariantNote: string;
  backgroundIndependent: boolean;
  structures: Structure[];
  /** What is left once every fixed structure is taken away. */
  deleted: string;
  survives: 'nothing' | 'almost-nothing' | 'everything';
}

const THEORIES: Theory[] = [
  {
    id: 'newton',
    name: 'Newtonian mechanics and gravity',
    short: 'Newton',
    year: '1687',
    covariant: false,
    covariantNote:
      'Written in inertial coordinates, and the laws change form if you leave them. Cartan rewrote the theory in 1923 so that it is generally covariant, and not one thing about the background became dynamical. That rewrite is the cleanest proof that covariance and background independence are different properties.',
    backgroundIndependent: false,
    structures: [
      {
        name: 'the manifold',
        status: 'fixed',
        detail: 'space times absolute time, with a preferred simultaneity slicing',
      },
      {
        name: 'the metric',
        status: 'fixed',
        detail:
          'Euclidean on every slice, plus absolute time as a separate structure. Neither obeys any equation.',
      },
      {
        name: 'the connection',
        status: 'fixed',
        detail:
          'the flat inertial connection, which is what makes absolute acceleration meaningful',
      },
      {
        name: 'the matter fields',
        status: 'solved',
        detail: 'trajectories from F = ma, and the potential from the Poisson equation',
      },
    ],
    deleted:
      'Nothing is left. Take away the inertial structure and F = ma no longer picks out a trajectory, because there is nothing to measure acceleration against.',
    survives: 'nothing',
  },
  {
    id: 'maxwell',
    name: 'Electromagnetism on Minkowski space',
    short: 'Maxwell',
    year: '1865',
    covariant: false,
    covariantNote:
      'Lorentz covariant, which is a much weaker statement: the equations keep their form under the isometries of the fixed metric, not under arbitrary coordinate changes.',
    backgroundIndependent: false,
    structures: [
      {
        name: 'the manifold',
        status: 'fixed',
        detail: 'flat spacetime, topology and all, given in advance',
      },
      {
        name: 'the metric',
        status: 'fixed',
        detail:
          'the Minkowski metric, handed over once and never varied. It solves no field equation and nothing can act back on it.',
      },
      {
        name: 'the connection',
        status: 'fixed',
        detail: 'Levi-Civita of that metric, with vanishing components in inertial coordinates',
      },
      {
        name: 'the matter fields',
        status: 'solved',
        detail: 'the potential from the Maxwell equations, charges from the Lorentz force',
      },
    ],
    deleted:
      'Nothing is left. The metric is what raises the index in the field strength, defines the wave operator, and says which separations are spacelike so that operators there commute.',
    survives: 'nothing',
  },
  {
    id: 'sr-curved-coords',
    name: 'Special-relativistic field theory in arbitrary coordinates',
    short: 'SR, any coordinates',
    year: 'the same theory, rewritten',
    covariant: true,
    covariantNote:
      'Fully generally covariant. Every equation is a tensor equation, valid in rotating coordinates, accelerating coordinates, any coordinates at all. Covariance has been bought entirely with notation.',
    backgroundIndependent: false,
    structures: [
      {
        name: 'the manifold',
        status: 'fixed',
        detail: 'still flat spacetime, given in advance',
      },
      {
        name: 'the metric',
        status: 'fixed',
        detail:
          'still the Minkowski metric, now with position-dependent components. Its Riemann tensor is identically zero and it obeys no equation of motion: it is an input, dressed up.',
      },
      {
        name: 'the connection',
        status: 'derived',
        detail:
          'Christoffel symbols that are now nonzero, but computed from a metric that was known before any equation was solved',
      },
      {
        name: 'the matter fields',
        status: 'solved',
        detail: 'the only things that actually obey a field equation',
      },
    ],
    deleted:
      'Nothing is left, and that is the point. The equations looked exactly like general relativity, with covariant derivatives and Christoffel symbols everywhere, and yet deleting the background destroys the theory completely.',
    survives: 'nothing',
  },
  {
    id: 'graviton',
    name: 'Gravitons on a fixed background',
    short: 'graviton expansion',
    year: 'the perturbative programme',
    covariant: true,
    covariantNote:
      'Covariant in the background-field sense, but the split into background plus ripple has to choose a background before anything can be computed.',
    backgroundIndependent: false,
    structures: [
      {
        name: 'the manifold',
        status: 'fixed',
        detail: 'chosen in advance, and its topology can never change',
      },
      {
        name: 'the metric',
        status: 'split',
        detail:
          'the full metric is background plus ripple. The ripple is quantised and solved for; the background is put in by hand and is what defines the vacuum, the particle states and the propagator.',
      },
      {
        name: 'the connection',
        status: 'derived',
        detail: 'expanded order by order around the background connection',
      },
      {
        name: 'the matter fields',
        status: 'solved',
        detail: 'quantised on the same background, with the same fixed causal structure',
      },
    ],
    deleted:
      'Almost nothing is left. Without the background there is no wave operator to invert into a propagator, no vacuum to build a Fock space on, and no meaning to the word graviton. This is the structural reason the perturbative programme of the previous lesson had to begin by choosing a stage.',
    survives: 'almost-nothing',
  },
  {
    id: 'gr',
    name: 'General relativity',
    short: 'general relativity',
    year: '1915',
    covariant: true,
    covariantNote:
      'Generally covariant, and this time the covariance has content, because there is no fixed structure left for the coordinate freedom to be measured against.',
    backgroundIndependent: true,
    structures: [
      {
        name: 'the manifold',
        status: 'fixed',
        detail:
          'the topology and the differentiable structure are still assumed, but nothing else. After the hole argument, the individual points carry no identity of their own.',
      },
      {
        name: 'the metric',
        status: 'solved',
        detail:
          'the metric is the gravitational field. It obeys the Einstein equations, it carries energy, it radiates, and there is no second geometry underneath it.',
      },
      {
        name: 'the connection',
        status: 'derived',
        detail: 'built from a metric that is itself an output, so the connection is an output too',
      },
      {
        name: 'the matter fields',
        status: 'solved',
        detail: 'solved together with the geometry, each sourcing the other',
      },
    ],
    deleted:
      'Everything is left, because there was no fixed metric to delete. What remains is a manifold, the field equations, and the demand that every observable be invariant under dragging the fields around: exactly the conclusion of the hole argument.',
    survives: 'everything',
  },
];

const STATUS_STYLE: Record<Status, { label: string; cell: string; dot: string }> = {
  fixed: {
    label: 'fixed by hand',
    cell: 'text-amber-300',
    dot: 'bg-amber-400',
  },
  solved: {
    label: 'solved for',
    cell: 'text-emerald-300',
    dot: 'bg-emerald-400',
  },
  derived: {
    label: 'determined by the others',
    cell: 'text-sky-300',
    dot: 'bg-sky-400',
  },
  split: {
    label: 'half fixed, half solved for',
    cell: 'text-orange-300',
    dot: 'bg-orange-400',
  },
};

function Flag({ on, label }: { on: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-mono ${
        on
          ? 'border-emerald-700 bg-emerald-950/50 text-emerald-300'
          : 'border-gray-700 bg-gray-950/60 text-gray-500'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${on ? 'bg-emerald-400' : 'bg-gray-600'}`} />
      {label}
    </span>
  );
}

/**
 * Covariance is not background independence.
 *
 * The two are constantly confused, and the confusion makes general relativity
 * sound like a notational achievement rather than a physical one. General
 * covariance says the equations can be written in any coordinate system. That is
 * a property of the pen. Background independence says no geometric structure is
 * handed to the theory before the equations are solved. That is a property of
 * the world the theory describes.
 *
 * The decisive case is special-relativistic field theory written in arbitrary
 * coordinates. Every equation is a tensor equation, Christoffel symbols appear
 * all over the page, and the metric is still put in by hand and still solves
 * nothing. Delete the background and the theory has nothing left to say. Do the
 * same to general relativity and nothing is lost, because there was never a
 * fixed geometry there to remove. That difference is where loop quantum gravity
 * starts, and it is why the theory refuses to expand around a chosen background.
 */
export function WhatSurvivesTheDrag({ className = '' }: { className?: string }) {
  const [selected, setSelected] = useState('sr-curved-coords');
  const [deleted, setDeleted] = useState(false);

  const theory = THEORIES.find((t) => t.id === selected)!;
  const fixedCount = theory.structures.filter(
    (s) => s.status === 'fixed' || s.status === 'split'
  ).length;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {THEORIES.map((t) => (
          <ToggleButton
            pressed={selected === t.id}
            onPressedChange={() => setSelected(t.id)}
            key={t.id}
          >
            {t.short}
          </ToggleButton>
        ))}
        <ToggleButton
          pressed={deleted}
          onPressedChange={() => setDeleted((d) => !d)}
          tone="rose"
          className="ml-auto"
        >
          {deleted ? 'put the background back' : 'delete the background'}
        </ToggleButton>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <div className="text-sm text-gray-200">{theory.name}</div>
          <div className="text-[11px] font-mono text-gray-500">{theory.year}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Flag on={theory.covariant} label="generally covariant" />
          <Flag on={theory.backgroundIndependent} label="background independent" />
        </div>
      </div>

      <div className="rounded-lg border border-gray-800 bg-gray-950/60 divide-y divide-gray-800">
        {theory.structures.map((s) => {
          const isBackground = s.status === 'fixed' || s.status === 'split';
          const dimmed = deleted && isBackground;
          const style = STATUS_STYLE[s.status];
          return (
            <div key={s.name} className="p-3">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className={`w-1.5 h-1.5 rounded-full ${style.dot} shrink-0`} />
                <span
                  className={`font-mono text-xs w-36 shrink-0 ${
                    dimmed ? 'text-gray-700 line-through' : 'text-gray-300'
                  }`}
                >
                  {s.name}
                </span>
                <span
                  className={`text-[11px] font-mono ${dimmed ? 'text-gray-700' : style.cell}`}
                >
                  {dimmed ? 'deleted' : style.label}
                </span>
              </div>
              <p
                className={`mt-1 ml-[10px] pl-2 text-[11px] leading-relaxed ${
                  dimmed ? 'text-gray-700 line-through' : 'text-gray-500'
                }`}
              >
                {s.detail}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-mono text-gray-500">
        <span>
          structures fixed before you solve anything:{' '}
          <span className={fixedCount === 0 ? 'text-emerald-300' : 'text-amber-300'}>
            {fixedCount} of {theory.structures.length}
          </span>
        </span>
        <span className="ml-auto">
          {theory.covariant && !theory.backgroundIndependent
            ? 'covariant, and still not background independent'
            : theory.backgroundIndependent
              ? 'the geometry is an unknown, not an input'
              : 'neither'}
        </span>
      </div>

      {deleted && (
        <div
          className={`mt-3 rounded-lg border p-3 text-xs leading-relaxed ${
            theory.survives === 'everything'
              ? 'border-emerald-800 bg-emerald-950/30 text-emerald-200'
              : 'border-red-900 bg-red-950/25 text-red-200'
          }`}
        >
          {theory.deleted}
        </div>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-[11px] font-mono border-collapse">
          <thead>
            <tr className="text-gray-500">
              <th className="text-left font-normal py-1.5 pr-3">theory</th>
              <th className="text-left font-normal py-1.5 px-2">generally covariant</th>
              <th className="text-left font-normal py-1.5 px-2">background independent</th>
            </tr>
          </thead>
          <tbody>
            {THEORIES.map((t) => {
              const trap = t.covariant && !t.backgroundIndependent;
              return (
                <tr
                  key={t.id}
                  onClick={() => setSelected(t.id)}
                  className={`cursor-pointer border-t border-gray-800 ${
                    selected === t.id ? 'bg-gray-800/70' : 'hover:bg-gray-800/40'
                  }`}
                >
                  <td className="py-1.5 pr-3 text-gray-300">{t.short}</td>
                  <td className={`py-1.5 px-2 ${t.covariant ? 'text-emerald-300' : 'text-gray-600'}`}>
                    {t.covariant ? 'yes' : 'no'}
                  </td>
                  <td
                    className={`py-1.5 px-2 ${
                      t.backgroundIndependent
                        ? 'text-emerald-300'
                        : trap
                          ? 'text-amber-300'
                          : 'text-gray-600'
                    }`}
                  >
                    {t.backgroundIndependent ? 'yes' : 'no'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">{theory.covariantNote}</p>
    </div>
  );
}
