import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AroundTheTriple } from '@/components/ColoringPlane/Leap/AroundTheTriple';
import { HuntForATriple } from '@/components/ColoringPlane/Leap/HuntForATriple';
import { CountTheColors } from '@/components/ColoringPlane/Seven/CountTheColors';
import { SizeTheHexagons } from '@/components/ColoringPlane/Seven/SizeTheHexagons';
import { GrowTheHeptagrams } from '@/components/ColoringPlane/Shrink/GrowTheHeptagrams';
import { MoreDimensions } from '@/components/ColoringPlane/Spaces/MoreDimensions';
import { StatusBoard } from '@/components/ColoringPlane/Status/StatusBoard';
import { SwingTheDiamond } from '@/components/ColoringPlane/Three/SwingTheDiamond';

afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (label: string, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });
const until = async (words: string) => {
  for (let i = 0; i < 400 && !page().includes(words); i++) await act(() => new Promise((r) => setTimeout(r, 50)));
  expect(page()).toContain(words);
};

describe('what the demos tell the reader', () => {
  it('draws the line for the hexagons at 2/√7 and 1', () => {
    render(<SizeTheHexagons />);
    for (let k = 50; k <= 120; k++) {
      slide('Hexagon size, corner to corner', k / 100);
      const words = k > 100 ? 'Too big.' : k === 100 ? 'Right at the limit.' : k / 100 < 2 / Math.sqrt(7) ? 'Too small.' : 'This works.';
      expect(page(), String(k)).toContain(words);
    }
    press('Smallest that works');
    expect(page()).toContain('Right at the limit.');
  });

  it('finds no recipe below seven colors, for any kind of tile', () => {
    render(<CountTheColors />);
    for (const kind of ['Hexagons', 'Squares', 'Bricks']) {
      pick(kind);
      for (let c = 1; c <= 6; c++) {
        slide('Number of colors', c);
        expect(page(), `${kind} ${c}`).toContain('fails at every size');
      }
    }
  });

  it('breaks the rule at one unit and not at another angle', () => {
    render(<SwingTheDiamond />);
    expect(page()).not.toContain('Three colors have failed');
    press('Put the tips exactly one unit apart');
    expect(page()).toContain('Three colors have failed');
    slide('Angle between the diamonds', 40);
    expect(page()).not.toContain('Three colors have failed');
  });

  it('keeps singular and plural straight while the graph grows', () => {
    render(<GrowTheHeptagrams />);
    for (let i = 0; i < 12; i++) {
      expect(page()).not.toMatch(/\b1 points\b/);
      const more = screen.queryByRole('button', { name: 'Grow once more' }) as HTMLButtonElement | null;
      if (!more || more.disabled) break;
      fireEvent.click(more);
    }
  });

  it('gets de Grey’s two answers from the solver, without a worker', async () => {
    render(<HuntForATriple />);
    pick(/^K/);
    press(/no triple/);
    await until('Here is one');
    pick(/^L/);
    press(/no triple/);
    await until('There is none.');
    cleanup();
    render(<AroundTheTriple />);
    for (const kind of ['Two triples', 'One triple']) {
      pick(kind);
      press(/Put it in M/);
      await until('Impossible.');
    }
    pick('Pairs, opposite');
    press(/Put it in M/);
    await until('Finished, and every edge checked');
  }, 60_000);

  it('gives the claim about five colors its full label', () => {
    render(<StatusBoard />);
    expect(page()).toContain('Lean proof, re-checked independently, not yet refereed');
    press(/Five colors are not enough/);
    expect(page()).toContain('MathVet');
    expect(page()).toContain('24 December 2026');
  });

  it('separates the refereed bounds in higher dimensions from the new ones', () => {
    render(<MoreDimensions />);
    for (let d = 1; d <= 10; d++) {
      slide('Dimension', d);
      expect(page()).toContain('not yet refereed');
    }
  });
});
