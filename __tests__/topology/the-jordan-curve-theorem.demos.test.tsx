import React from 'react';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { InsideOutside } from '@/components/Topology/JordanCurve/InsideOutside';
import { HardToSee } from '@/components/Topology/JordanCurve/HardToSee';
import { HornedSphere, buildScene } from '@/components/Topology/JordanCurve/HornedSphere';
import { exerciseDemo, expectFiniteText } from './exercise-demo';

afterEach(cleanup);

describe('Jordan Curve Theorem demos survive every control', () => {
  it('inside or outside, with the ray aimed through a corner', () => {
    const { container } = render(<InsideOutside />);
    fireEvent.click(screen.getByRole('button', { name: 'Aim the ray at a corner' }));
    expect(screen.getByText(/passes exactly through a corner/)).toBeTruthy();
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('button', { name: 'Draw a new polygon' }));
    expect(screen.getByText(/Click to place corners/)).toBeTruthy();
    expectFiniteText(container);
  });

  it('the maze and the snowflake at every size', () => {
    const { container } = render(<HardToSee />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Koch snowflake' }));
    fireEvent.change(screen.getByRole('slider', { name: 'steps' }), { target: { value: 6 } });
    expect(screen.getByText(/12,288 edges/)).toBeTruthy();
    expectFiniteText(container);
  });

  it('the horned sphere demo mounts without WebGL, and every stage builds a scene', () => {
    const { container } = render(<HornedSphere />);
    exerciseDemo(container);
    for (let stage = 1; stage <= 5; stage++) {
      const scene = buildScene(stage, true);
      let meshes = 0;
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) meshes++;
      });
      // A ball, two tubes and two tips per ring, and the loop.
      expect(meshes).toBe(1 + 4 * (2 ** stage - 1) + 1);
    }
  });
});
