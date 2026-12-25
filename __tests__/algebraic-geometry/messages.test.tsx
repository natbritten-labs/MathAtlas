import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { FiniteFieldElliptic } from '@/components/AlgebraicGeometry/Addition/FiniteFieldElliptic';
import { IntersectionCounter } from '@/components/AlgebraicGeometry/Bezout/IntersectionCounter';
import { KnotAtThePoint } from '@/components/AlgebraicGeometry/Blowups/KnotAtThePoint';
import { SingularityBench } from '@/components/AlgebraicGeometry/Blowups/SingularityBench';
import { PascalHexagon } from '@/components/AlgebraicGeometry/Conics/PascalHexagon';
import { AlgebraicCurveGallery } from '@/components/AlgebraicGeometry/Curves/AlgebraicCurveGallery';
import { IntoPieces } from '@/components/AlgebraicGeometry/Dictionary/IntoPieces';
import { TheoremProver } from '@/components/AlgebraicGeometry/Eliminate/TheoremProver';
import { CountTheHoles } from '@/components/AlgebraicGeometry/Genus/CountTheHoles';
import { LineHunter } from '@/components/AlgebraicGeometry/Lines/LineHunter';
import { RealLineCounter } from '@/components/AlgebraicGeometry/Lines/RealLineCounter';
import { PencilOfCubics } from '@/components/AlgebraicGeometry/Moduli/PencilOfCubics';
import { RoundTheMissingPoint } from '@/components/AlgebraicGeometry/Moduli/RoundTheMissingPoint';
import { CertificateOfNothing } from '@/components/AlgebraicGeometry/Nothing/CertificateOfNothing';
import { MapColouring } from '@/components/AlgebraicGeometry/Nothing/MapColouring';
import { FatPoints } from '@/components/AlgebraicGeometry/Onwards/FatPoints';
import { MapsWithNoInverse } from '@/components/AlgebraicGeometry/Onwards/MapsWithNoInverse';
import { SimplifyASurface } from '@/components/AlgebraicGeometry/Onwards/SimplifyASurface';
import { GenusBudget } from '@/components/AlgebraicGeometry/Parametric/GenusBudget';
import { HorizonCamera } from '@/components/AlgebraicGeometry/Projective/HorizonCamera';
import { stubBrowser } from './demos';

beforeAll(() => stubBrowser());
afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (label: string, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });
const type = (value: string, nth = 0) => fireEvent.change(screen.getAllByRole('textbox')[nth], { target: { value } });

describe('counting pieces, meetings and holes', () => {
  it('counts the pieces of a real curve exactly', () => {
    render(<AlgebraicCurveGallery />);
    press('Four ovals');
    expect(page()).toContain('Four closed loops');
    type('x*y*(x - y)');
    expect(page()).toContain('One piece that runs off to infinity');
    expect(page()).not.toContain('one more tangled');
    type('x^2 + y^2');
    expect(page()).toContain('One isolated point.');
    type('x^2 + y^2 + 1');
    expect(page()).toContain('No real points.');
  });

  it('always reaches the product of the degrees, and writes real points as real numbers', () => {
    render(<IntersectionCounter />);
    for (const name of ['Two circles', 'Circle and line', 'Two cubics', 'Parallel lines', 'Clover and circle', 'Cusp and its tangent', 'Two quartics']) {
      press(name);
      const [, m, n, total] = page().match(/(\d+) × (\d+) = (\d+), every time/)!;
      expect(Number(total), name).toBe(Number(m) * Number(n));
      expect(page(), name).not.toMatch(/0\.00i/);
    }
    type('x^2');
    expect(page()).not.toMatch(/0\.00i/);
    type('x^2 + 4y^2 - 4', 0);
    type('x^2 + 4y^2 - 4', 1);
    press('Put the gold curve back');
    expect(page()).not.toContain('every time');
  });

  it('counts the holes of each piece, upright lines included', () => {
    render(<CountTheHoles />);
    press('Smooth cubic');
    expect(page()).toContain('One hole.');
    press('Two circles');
    expect(page()).toContain('Two closed surfaces, one for each piece.');
    type('x*y*(x - y)');
    expect(page()).toContain('Three closed surfaces');
    expect(page()).toContain('one upright line of this curve is a sphere');
    type('x');
    expect(page()).toContain('made only of upright lines');
  });

  it('gives a single line genus 0 however it is tilted', () => {
    render(<GenusBudget />);
    for (const line of ['x', 'y', 'x + 2y - 1']) {
      type(line);
      expect(page(), line).toContain('Nothing to spend, so it can be parametrised');
    }
    type('x*y');
    expect(page()).toContain('Several curves in one.');
  });

  it('does not talk about factors when there is no y', () => {
    render(<IntoPieces />);
    type('x');
    expect(page()).toContain('no value of y to follow');
    expect(page()).not.toContain('The pieces have genus .');
    type('x*(y^2 - x)');
    expect(page()).toContain('the part with y in it has no factors');
  });

  it('says when a repeated factor has been counted once', () => {
    for (const Demo of [KnotAtThePoint, SingularityBench]) {
      render(<Demo />);
      expect(page()).not.toContain('repeated factor');
      type('x^2');
      expect(page()).toContain('repeated factor');
      cleanup();
    }
  });
});

describe('algebra that settles a question', () => {
  it('certifies three systems and refuses the one with a solution', () => {
    render(<CertificateOfNothing />);
    for (const name of ['Three lines', 'Circle and two lines', 'Two circles, one line']) {
      press(name);
      press('Search until one is found');
      expect(page(), name).toContain('Certified: no solution, real or complex.');
    }
    press('They do meet');
    press('Search until one is found');
    expect(page()).toContain('There will never be one.');
    press('Only complex');
    expect(page()).toContain('but only a complex one');
    for (const i of [0, 1, 2]) type('x - x', i);
    expect(page()).not.toMatch(/NaN|undefined/);
  });

  it('needs four colours for Nevada, and three once any border is open', () => {
    render(<MapColouring />);
    expect(page()).toContain('Three colours cannot do it.');
    const borders = () => screen.getAllByRole('button').filter((b) => /^[A-Z]{2}[–-][A-Z]{2}$/.test(b.textContent ?? ''));
    expect(borders()).toHaveLength(10);
    for (let i = 0; i < 10; i++) {
      fireEvent.click(borders()[i]);
      expect(page(), String(i)).not.toContain('Three colours cannot do it.');
      fireEvent.click(borders()[i]);
      expect(page(), String(i)).toContain('Three colours cannot do it.');
    }
  });

  it('proves the theorems and not the false statement', () => {
    render(<TheoremProver />);
    for (const name of ['Three altitudes', 'Nine-point circle', 'Pappus']) {
      pick(name);
      expect(page(), name).toContain('A proof, not a measurement.');
    }
    pick('Something false');
    expect(page()).toContain('No contradiction, so no theorem.');
  });
});

describe('lines, families and maps', () => {
  it('finds only 27, 15, 7 or 3 real lines away from the walls', () => {
    render(<RealLineCounter />);
    const seen = new Set<number>();
    for (const a of [-0.6, 0.6]) for (const b of [-0.6, 0.6]) for (const c of [-0.6, 0.6]) {
      slide('Points 1 and 2', a);
      slide('Points 3 and 4', b);
      slide('Points 5 and 6', c);
      seen.add(Number(page().match(/(\d+)\s*real lines/)![1]));
    }
    expect([...seen].sort((x, y) => x - y)).toEqual([3, 7, 15, 27]);
  });

  it('knows a smooth cubic surface from a cone', () => {
    render(<LineHunter />);
    press('Clebsch');
    expect(page()).toContain('27 again.');
    press('A cone');
    expect(page()).toContain('Not a smooth cubic.');
    press('Fermat');
    expect(page()).toContain('27 again.');
  });

  it('shares twelve singular members between the real and the complex ones', () => {
    render(<PencilOfCubics />);
    for (const name of ['Two sets of lines', 'A loop comes and goes', 'Moving a constant', 'Hesse’s pencil']) {
      press(name);
      const shares = page().match(/(\d+)their share of the twelve(\d+)share of the complex ones/)!;
      expect(Number(shares[1]) + Number(shares[2]), name).toBe(12);
    }
  });

  it('starts at rest and says so', () => {
    render(<RoundTheMissingPoint />);
    expect(page()).toMatch(/Every λ gives a torus|The same curve, seen differently|Nothing has changed/);
  });

  it('straightens Pascal’s line on every conic', () => {
    render(<PascalHexagon />);
    for (const kind of ['Hyperbola', 'Parabola', 'Two lines', 'Ellipse']) {
      pick(kind);
      for (const n of [1, 17, 60]) {
        slide('Which of the hexagons on these six points', n);
        expect(page(), `${kind} ${n}`).toContain('The line will not bend.');
      }
    }
  });

  it('names the shape of a circle in a photograph', () => {
    render(<HorizonCamera />);
    press('Touching the line: parabola');
    expect(page()).toContain('A parabola.');
    press('Across the line: hyperbola');
    expect(page()).toContain('A hyperbola.');
    press('In front: ellipse');
    expect(page()).toContain('An ellipse.');
  });

  it('adds points on a clock only when the curve is smooth there', () => {
    render(<FiniteFieldElliptic />);
    slide('a in y² = x³ + ax + b', 0);
    slide('b in y² = x³ + ax + b', 0);
    expect(page()).toContain('Singular modulo');
  });

  it('finds the conic taken twice, and no surprise at ten points', () => {
    render(<FatPoints />);
    press('Five double points');
    expect(page()).toContain('More than the count allows.');
    press('Ten triple points');
    expect(page()).not.toContain('More than the count allows.');
  });

  it('shows three points with one image, and tells constant determinants from others', () => {
    render(<MapsWithNoInverse />);
    press('Fold');
    expect(page()).toContain('The determinant changes from place to place.');
    type('x', 0);
    type('2x', 1);
    expect(page()).toContain('The determinant is zero.');
    pick('The map of space from 2026');
    expect(page()).toContain('Three points, one image.');
  });

  it('can always shrink a surface to a minimal one', () => {
    render(<SimplifyASurface />);
    for (let i = 0; i < 30 && !page().includes('Nothing left to simplify.'); i++) {
      const edge = screen.getAllByRole('button').find((b) => /^edge \d+$/.test(b.textContent ?? ''));
      expect(edge, page().slice(-300)).toBeDefined();
      fireEvent.click(edge!);
    }
    expect(page()).toContain('The surface is minimal');
  });
});
