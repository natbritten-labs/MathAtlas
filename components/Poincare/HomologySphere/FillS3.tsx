'use client';

import React, { useMemo, useRef, useState } from 'react';
import { oneTwentyCell } from '@/lib/poincare/dodecahedral';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { OneTwentyScene, shellColour } from './OneTwentyScene';

/**
 * 120 dodecahedra fill S³: the 120-cell, built shell by shell outwards from the cell around 1, in
 * stereographic projection. Each cell is the region nearest one of the 120 quaternions of the binary
 * icosahedral group, and the cell around g is g times the cell around 1.
 */

const HEIGHT = 400;
const SECONDS_PER_SHELL = 1.1;

const num = (x: number) => (Math.abs(x) < 5e-4 ? '0' : x.toFixed(3).replace('-', '−'));

export function FillS3() {
  const c = oneTwentyCell();
  const [shells, setShells] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);

  const maxShell = c.shellSizes.length - 1;
  const visible = useMemo(
    () =>
      c.cells
        .map((cell, i) => ({ i, shell: cell.shell }))
        .filter((x) => x.shell <= shells)
        .sort((a, b) => a.shell - b.shell || a.i - b.i)
        .map((x) => x.i),
    [c, shells],
  );
  const shown = visible.length;

  const changeShells = (s: number) => {
    setShells(s);
    // Forget a picked cell that is no longer shown.
    if (selected !== null && c.cells[selected].shell > s) setSelected(null);
  };

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current >= SECONDS_PER_SHELL) {
      clock.current = 0;
      const next = Math.min(maxShell, shells + 1);
      setShells(next);
      if (next >= maxShell) setRunning(false);
    }
  }, running);

  const play = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (shells >= maxShell) changeShells(0);
    clock.current = 0;
    setRunning(true);
  };
  const cycle = (dir: 1 | -1) => {
    if (!visible.length) return;
    const at = selected === null ? -1 : visible.indexOf(selected);
    const next = at < 0 ? (dir > 0 ? 0 : visible.length - 1) : (at + dir + visible.length) % visible.length;
    setSelected(visible[next]);
  };

  const cell = selected === null ? null : c.cells[selected];
  const degrees = (a: number) => `${Math.round((a * 180) / Math.PI)}°`;
  const sizes = c.shellSizes.slice(0, shells + 1).join(' + ');

  let message: string;
  if (cell) {
    const g = `(${cell.centre.map(num).join(', ')})`;
    message =
      cell.shell === 0
        ? 'The cell around 1: every point of S³ closer to 1 than to any other of the 120 quaternions. It is a dodecahedron, slightly swollen because S³ is curved, with 120° between neighbouring faces.'
        : `The cell around g = ${g} is g times the cell around 1, ${degrees(cell.angle)} away in S³. As a group element g has order ${cell.order ?? '—'}: multiplying by g ${cell.order ?? '—'} times returns to 1, carrying the cell around 1 through ${cell.order ?? '—'} cells and back.${cell.shell === maxShell ? ' Its centre, −1, is the point the projection sends to infinity, so this cell is everything outside the others.' : ''}`;
  } else if (shells === maxShell) {
    message = 'All 120 cells: they fill S³ exactly, three round every edge and four at every corner. The last cell, around −1, is turned inside out by the projection: it is all the space outside.';
  } else {
    message = `Shells 0 to ${shells}: ${sizes} = ${shown} cells, each touching its neighbours face to face. Press Play, or drag the slider, to add the next shell further out in S³.`;
  }

  return (
    <DemoFrame>
      <div className="relative">
        <OneTwentyScene shells={shells} selected={selected} onPick={setSelected} height={HEIGHT} />
        <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">Drag to turn, scroll or pinch to zoom, tap a dot</div>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Shells shown, by distance from 1"
          value={shells}
          displayValue={`0–${shells} (${shown} of 120 cells)`}
          min={0}
          max={maxShell}
          step={1}
          onValueChange={(v) => {
            setRunning(false);
            changeShells(v);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={play} primary={!running}>
            {running ? 'Pause' : shells >= maxShell ? 'Play from the centre' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => cycle(-1)}>Previous cell</ActionButton>
          <ActionButton onClick={() => cycle(1)}>Next cell</ActionButton>
          {selected !== null && <ActionButton onClick={() => setSelected(null)}>Clear</ActionButton>}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${shown} of 120`} label={`cells shown (${sizes})`} />
          <DemoStat value={cell ? `(${cell.centre.map(num).join(', ')})` : '—'} label="picked cell’s centre g (w, x, y, z)" />
          <DemoStat value={cell ? (cell.order ?? '—') : '—'} label="order of g in the group" />
          <DemoStat value={cell ? `${degrees(cell.angle)}, shell ${cell.shell}` : '—'} label="distance from 1 in S³" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <Legend>
          {c.shellAngles.map((a, s) => (
            <Key key={s} colour={shellColour(s)}>
              {degrees(a)} ({c.shellSizes[s]})
            </Key>
          ))}
        </Legend>
        <DemoNote>
          Colours mark shells by distance in S³ from 1, with the number of cells in each. Points of S³ are unit quaternions (w, x, y, z), projected stereographically from
          −1, which keeps faces round but stretches cells more the further out they are. The cell centres are the 120 elements of the binary icosahedral group; each
          cell’s nearest neighbours are 36° away, and the order is computed by multiplying g by itself.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
