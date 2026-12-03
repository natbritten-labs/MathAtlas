'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote } from '@/components/shared/DemoControls';
import { BARRIERS, TECHNIQUES, type BarrierStatus, type TechniqueId } from '@/lib/pnp/barriers';
import { INK } from '../shared/canvas';

/**
 * Part 2 of the third demo: five families of proof technique against the
 * three barriers. Selecting a technique lights its row and explains each cell.
 */

const STATUS: Record<BarrierStatus, { text: string; colour: string; soft: string; dashed: boolean }> = {
  blocked: { text: 'blocked', colour: INK.hard, soft: INK.hardSoft, dashed: false },
  passes: { text: 'gets past', colour: INK.yes, soft: INK.yesSoft, dashed: false },
  unknown: { text: 'not known', colour: INK.open, soft: 'transparent', dashed: true },
};

export function BarrierMap() {
  const [selected, setSelected] = useState<TechniqueId>('diagonalisation');
  const technique = TECHNIQUES.find((t) => t.id === selected)!;
  const evadesAll = BARRIERS.every((b) => technique.cells[b.id].status === 'passes');

  return (
    <>
      <div className="border-t p-4" style={{ background: INK.background, color: INK.text }}>
        <div className="mb-3 text-xs" style={{ color: INK.dim }}>
          Techniques against barriers. Select a technique to light its row.
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] border-separate text-left text-xs" style={{ borderSpacing: '4px' }}>
            <thead>
              <tr>
                <th scope="col" className="px-2 py-1 font-medium" style={{ color: INK.dim }}>
                  Technique
                </th>
                {BARRIERS.map((barrier) => (
                  <th key={barrier.id} scope="col" className="px-2 py-1 font-medium" style={{ color: INK.text }}>
                    {barrier.name}
                    <span className="block font-normal" style={{ color: INK.muted }}>
                      {barrier.authors}, {barrier.year}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TECHNIQUES.map((t) => {
                const active = t.id === selected;
                return (
                  <tr key={t.id} style={{ opacity: active ? 1 : 0.5 }}>
                    <th scope="row" className="p-0 font-normal">
                      <button
                        type="button"
                        onClick={() => setSelected(t.id)}
                        aria-pressed={active}
                        className="w-full rounded-md border px-2 py-2 text-left font-medium"
                        style={{
                          borderColor: active ? INK.accent : INK.grid,
                          background: active ? INK.accentSoft : INK.panel,
                          color: INK.text,
                        }}
                      >
                        {t.name}
                      </button>
                    </th>
                    {BARRIERS.map((barrier) => {
                      const status = STATUS[t.cells[barrier.id].status];
                      return (
                        <td
                          key={barrier.id}
                          onClick={() => setSelected(t.id)}
                          className="cursor-pointer rounded-md px-2 py-2 text-center font-semibold"
                          style={{
                            border: `1.5px ${status.dashed ? 'dashed' : 'solid'} ${status.colour}`,
                            background: active ? status.soft : 'transparent',
                            color: status.colour,
                          }}
                        >
                          {status.text}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 space-y-3 rounded-md border p-3 text-sm" style={{ borderColor: INK.accent, background: INK.panel }}>
          <div>
            <div className="font-semibold">{technique.name}</div>
            <div style={{ color: INK.dim }}>{technique.idea}</div>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.witness }}>
              What it achieved
            </span>
            <div>
              {technique.achieved}{' '}
              <span className="text-xs" style={{ color: INK.muted }}>
                ({technique.credit})
              </span>
            </div>
          </div>
          <ul className="space-y-2">
            {BARRIERS.map((barrier) => {
              const cell = technique.cells[barrier.id];
              const status = STATUS[cell.status];
              return (
                <li key={barrier.id} className="text-xs leading-relaxed">
                  <span className="font-semibold" style={{ color: status.colour }}>
                    {barrier.name}: {status.text}.
                  </span>{' '}
                  {cell.note}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <DemoControls>
        <DemoCallout tone={evadesAll ? 'emerald' : 'indigo'}>
          {evadesAll ? (
            <>
              This is the one row with no rose in it. It evades all three barriers by combining ingredients: a diagonal
              argument, and an algorithm that reads the circuit it is given. Its result is still far from P versus NP:
              the class it defeats, ACC⁰, is a small one.
            </>
          ) : (
            <>
              Each column is a theorem about proofs: {BARRIERS.map((b) => `${b.name.toLowerCase()} (${b.year})`).join(', ')}
              . A technique that is blocked in a column cannot, on its own, separate P from NP. Compare the rows: no
              single classical technique is clear of all three.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Rose: the barrier applies to this technique. Emerald: the barrier does not stop this technique. Dashed: not known, or the barrier does not speak to this kind of argument. The
          barriers are theorems about methods of proof, not about the answer. Natural proofs is conditional: it
          assumes that pseudorandom functions computable by polynomial-size circuits exist. The other two are
          unconditional. The cell entries are a summary of a technical literature and simplify it.
        </DemoNote>
      </DemoControls>
    </>
  );
}
