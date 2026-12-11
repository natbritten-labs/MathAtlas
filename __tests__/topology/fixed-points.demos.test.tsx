import React from 'react';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BrouwerDemo } from '@/components/Topology/FixedPoints/BrouwerDemo';
import { SpernerDemo } from '@/components/Topology/FixedPoints/SpernerDemo';
import { HairyBall, build } from '@/components/Topology/FixedPoints/HairyBall';
import { BorsukUlamDemo } from '@/components/Topology/FixedPoints/BorsukUlamDemo';
import { sphereField, sphereZeros } from '@/lib/topology/vector-fields';
import { exerciseDemo, expectFiniteText } from './exercise-demo';

afterEach(cleanup);

describe('Fixed Points demos survive every control', () => {
  it('Brouwer in one and two dimensions', () => {
    const { container } = render(<BrouwerDemo />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'The interval' }));
    expectFiniteText(container);
  });

  it('Sperner: walking to the end always finds a fully coloured triangle', () => {
    const { container } = render(<SpernerDemo />);
    for (let k = 0; k < 5; k++) {
      fireEvent.click(screen.getByRole('button', { name: 'Random colouring' }));
      fireEvent.click(screen.getByRole('button', { name: 'Walk to the end' }));
      expect(screen.getAllByText(/all three colours/).length).toBeGreaterThan(0);
    }
    // Recolour some vertices by clicking them.
    screen.getAllByRole('button', { name: /^Vertex/ }).slice(0, 10).forEach((v) => fireEvent.click(v));
    exerciseDemo(container);
  });

  it('the hairy ball with every weight at its extremes, and the all-zero field', () => {
    const { container } = render(<HairyBall />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Sphere' }));
    for (const name of ['spin about the vertical axis', 'flow from pole to pole', 'one-spot field']) fireEvent.change(screen.getByRole('slider', { name }), { target: { value: 0 } });
    expect(screen.getByText(/Every weight is 0/)).toBeTruthy();
    const sp = { rotate: 1, flow: 0.3, dipole: 0.2, tilt: 1 };
    const scene = build('sphere', sp, { around: 0, through: 0, gradient: 1 }, sphereZeros((p) => sphereField(p, sp)).zeros);
    expect(scene.children.some((c) => c instanceof THREE.LineSegments)).toBe(true);
    expect(() => build('torus', sp, { around: 0, through: 0, gradient: 1 }, [])).not.toThrow();
  });

  it('Borsuk–Ulam and the ham sandwich, including empty sets', () => {
    const { container } = render(<BorsukUlamDemo />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Ham sandwich cut' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/Add a point of each colour/)).toBeTruthy();
    expectFiniteText(container);
  });
});
