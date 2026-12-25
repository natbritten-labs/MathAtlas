import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { WholeTogether } from '@/components/SchanuelsConjecture/Exponentials/WholeTogether';
import { ShapeOfFreedom } from '@/components/SchanuelsConjecture/Freedom/ShapeOfFreedom';
import { PadeTower } from '@/components/SchanuelsConjecture/Hermite/PadeTower';
import { ImplicationMap } from '@/components/SchanuelsConjecture/Standing/ImplicationMap';
import { StatusBoard } from '@/components/SchanuelsConjecture/Standing/StatusBoard';
import { WhatTheCheckCovers } from '@/components/SchanuelsConjecture/Standing/WhatTheCheckCovers';
import { MAP, STOPS } from '@/lib/schanuel/status';

afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (label: string, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });
const type = (label: string, text: string) => fireEvent.change(screen.getByLabelText(label), { target: { value: text } });

describe('what the demos tell the reader', () => {
  it('names the pole of the simplest Padé fraction', () => {
    render(<PadeTower />);
    slide('Degree of top and bottom', 1);
    slide('x', 200);
    expect(page()).toContain('none: the bottom is 0');
    slide('x', 205);
    expect(page()).not.toContain('none: the bottom is 0');
  });

  it('counts free quantities from what is typed', () => {
    render(<ShapeOfFreedom />);
    expect(page()).toContain('Two are free.');
    type('b =', 'z');
    expect(page()).toContain('All three are free.');
    type('b =', '1/0');
    expect(page()).toContain('This divides by 0');
  });

  it('never claims a proof for two bases', () => {
    render(<WholeTogether />);
    expect(page()).toContain('Two bases are harder.');
    fireEvent.click(screen.getByRole('button', { name: /to be whole as well/ }));
    expect(page()).toContain('Settled in the 1960s.');
    pick('2 and 10');
    expect(page()).toContain('The third base adds nothing.');
    expect(page()).not.toContain('Settled in the 1960s.');
  });

  it('tells the board’s story in order', () => {
    render(<StatusBoard />);
    expect(page()).toContain('Lean proof, re-checked independently, not yet refereed');
    STOPS.forEach((year, k) => {
      slide('Year', k);
      if (year < 2026) {
        expect(page()).toContain(`In ${year} nobody had a proof.`);
        expect(page()).not.toContain('Lean proof, re-checked');
      }
    });
  });

  it('sends truth down the map and falsehood up', () => {
    render(<ImplicationMap />);
    expect(page()).toContain('12 other statements follow.');
    for (const s of MAP) {
      const button = screen.getAllByRole('button').find((b) => b.className.includes('absolute') && MAP.indexOf(s) === screen.getAllByRole('button').filter((x) => x.className.includes('absolute')).indexOf(b))!;
      fireEvent.click(button);
      pick('Suppose it is false');
      expect(page().includes('It can’t be false.')).toBe(s.proved);
      pick('Suppose it is true');
      expect(page()).not.toMatch(/\b1 other statements|\b1 of them have/);
    }
  });

  it('lets a wrong statement hurt only what nobody else wrote down', () => {
    render(<WhatTheCheckCovers />);
    expect(page().match(/would be in doubt/g)).toHaveLength(4);
    pick('A step on paper has a gap');
    expect(page().match(/would be in doubt/g)).toHaveLength(2);
    pick('One checking program has a bug');
    expect(page()).not.toContain('would be in doubt');
  });
});
