import { describe, expect, it } from 'vitest';
import {
  adaptiveFlux,
  boxFaces,
  chargeField,
  compileField3,
  cylinderSide,
  disk,
  evalField,
  hemisphere,
  netSurface,
  paraboloidCap,
  rimCirculation,
  sphereAt,
  surfaceFlux,
  tilted,
  type Field3,
} from '@/lib/calculus/flux';

const uniformZ: Field3 = (_x, _y, _z, out) => {
  out[0] = 0;
  out[1] = 0;
  out[2] = 1;
};
const radial = compileField3('x/(x^2 + y^2 + z^2)^1.5', 'y/(x^2 + y^2 + z^2)^1.5', 'z/(x^2 + y^2 + z^2)^1.5');

describe('flux through surfaces', () => {
  it('a uniform field through a tilted disk: πR² cos α', () => {
    for (const alpha of [0, 0.5, 1.2, Math.PI / 2]) {
      expect(surfaceFlux(uniformZ, tilted(disk(1.3), alpha, 0.7))).toBeCloseTo(Math.PI * 1.69 * Math.cos(alpha), 8);
    }
  });

  it('every cap on the same rim carries the same uniform flux', () => {
    expect(surfaceFlux(uniformZ, hemisphere(1))).toBeCloseTo(Math.PI, 8);
    expect(surfaceFlux(uniformZ, paraboloidCap(1, 2))).toBeCloseTo(Math.PI, 8);
    expect(surfaceFlux(uniformZ, cylinderSide(1, 1))).toBeCloseTo(0, 8);
  });

  it('the point source r/|r|³: 2π through a hemisphere, 4π through a sphere', () => {
    expect(surfaceFlux(radial.F, hemisphere(1.5))).toBeCloseTo(2 * Math.PI, 6);
    expect(surfaceFlux(radial.F, sphereAt([0.2, -0.1, 0.3], 1))).toBeCloseTo(4 * Math.PI, 4);
    expect(surfaceFlux(radial.F, sphereAt([2, 0, 0], 1))).toBeCloseTo(0, 5);
  });

  it('symbolic divergence and curl', () => {
    const f = compileField3('-y', 'x', 'z^2');
    expect(evalField(f.curl, 1, 2, 3)).toEqual([0, 0, 2]);
    expect(f.div(1, 2, 3)).toBeCloseTo(6, 12);
    expect(radial.div(0.3, 0.4, -0.5)).toBeCloseTo(0, 10);
  });
});

describe('Gauss’s law and the divergence theorem', () => {
  it('flux out of a box is 4π × the enclosed charge, even with a charge close to a face', () => {
    const charges = [
      { p: [0.2, 0.1, -0.3] as [number, number, number], q: 1 },
      { p: [0.9, 0, 0] as [number, number, number], q: -0.5 }, // 0.1 inside the +x face
      { p: [2, 1, 0] as [number, number, number], q: 2 }, // outside
    ];
    const F = chargeField(charges);
    const flux = boxFaces([0, 0, 0], 1).reduce((s, S) => s + adaptiveFlux(F, S, { tol: 1e-4 }), 0);
    expect(Math.abs(flux - 4 * Math.PI * 0.5)).toBeLessThan(5e-3);
  });

  it('a smooth field: outward flux = ∭ div F dV = volume when div F = 1', () => {
    const f = compileField3('x/3 - y', 'y/3 + x', 'z/3');
    expect(surfaceFlux(f.F, sphereAt([0.5, 0, -0.2], 1.2))).toBeCloseTo((4 / 3) * Math.PI * 1.2 ** 3, 6);
    const box = boxFaces([0.3, 0.3, 0], 0.7).reduce((s, S) => s + surfaceFlux(f.F, S, { nu: 4, nv: 4 }), 0);
    expect(box).toBeCloseTo(1.4 ** 3, 8);
  });
});

describe('Stokes’ theorem on butterfly nets', () => {
  const fields = [compileField3('-y', 'x', '0'), compileField3('-y', 'x', '1'), compileField3('z - y', 'x - z^2', 'x y')];

  it('the flux of curl F through every net equals the circulation round the rim', () => {
    for (const f of fields) {
      const circ = rimCirculation(f.F);
      for (const shape of [
        { bulge: 0, wobble: 0, tilt: 0 },
        { bulge: 0.5, wobble: 0, tilt: 0 },
        { bulge: 1, wobble: 0.8, tilt: 0.7 },
        { bulge: 0.8, wobble: 1, tilt: -1 },
      ]) {
        const flux = surfaceFlux(f.curl, netSurface(shape), { nu: 24, nv: 48, order: 4 });
        expect(flux).toBeCloseTo(circ, 5);
      }
    }
  });

  it('swirl (−y, x, 0) has circulation 2π round the unit circle', () => {
    expect(rimCirculation(fields[0].F)).toBeCloseTo(2 * Math.PI, 12);
  });
});
