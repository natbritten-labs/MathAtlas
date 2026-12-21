import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { exerciseDemo } from '../proofs/driveDemo';

import { DarkStarDemo } from '@/components/BlackHoles/WhatIs/DarkStarDemo';
import { HorizonSizeDemo } from '@/components/BlackHoles/WhatIs/HorizonSizeDemo';
import { HorizonDensityDemo } from '@/components/BlackHoles/WhatIs/HorizonDensityDemo';
import { TwoClocksDemo } from '@/components/BlackHoles/Falling/TwoClocksDemo';
import { FrozenStarDemo } from '@/components/BlackHoles/Falling/FrozenStarDemo';
import { SignalsDemo } from '@/components/BlackHoles/Falling/SignalsDemo';
import { PotentialDemo } from '@/components/BlackHoles/Orbits/PotentialDemo';
import { PrecessionDemo } from '@/components/BlackHoles/Orbits/PrecessionDemo';
import { IscoDemo } from '@/components/BlackHoles/Orbits/IscoDemo';
import { RayFanDemo } from '@/components/BlackHoles/Light/RayFanDemo';
import { DeflectionDemo } from '@/components/BlackHoles/Light/DeflectionDemo';
import { WindingsDemo } from '@/components/BlackHoles/Light/WindingsDemo';
import { ViewDemo } from '@/components/BlackHoles/View/ViewDemo';
import { RingAnglesDemo } from '@/components/BlackHoles/View/RingAnglesDemo';
import { GpuCpuDemo } from '@/components/BlackHoles/View/GpuCpuDemo';
import { DiskViewDemo } from '@/components/BlackHoles/Disk/DiskViewDemo';
import { RedshiftMapDemo } from '@/components/BlackHoles/Disk/RedshiftMapDemo';
import { EfficiencyDemo } from '@/components/BlackHoles/Disk/EfficiencyDemo';
import { HorizonTideDemo } from '@/components/BlackHoles/Tides/HorizonTideDemo';
import { CloudFallDemo } from '@/components/BlackHoles/Tides/CloudFallDemo';
import { DisruptionDemo } from '@/components/BlackHoles/Tides/DisruptionDemo';
import { ClockRatesDemo } from '@/components/BlackHoles/Time/ClockRatesDemo';
import { TripDemo } from '@/components/BlackHoles/Time/TripDemo';
import { MillerDemo } from '@/components/BlackHoles/Time/MillerDemo';
import { LightConesDemo } from '@/components/BlackHoles/Inside/LightConesDemo';
import { KruskalDemo } from '@/components/BlackHoles/Inside/KruskalDemo';
import { LastMomentsDemo } from '@/components/BlackHoles/Inside/LastMomentsDemo';
import { SpinRadiiDemo } from '@/components/BlackHoles/Spin/SpinRadiiDemo';
import { PenroseProcessDemo } from '@/components/BlackHoles/Spin/PenroseProcessDemo';
import { KerrShadowDemo } from '@/components/BlackHoles/Spin/KerrShadowDemo';
import { WhiteDwarfDemo } from '@/components/BlackHoles/Form/WhiteDwarfDemo';
import { NeutronStarDemo } from '@/components/BlackHoles/Form/NeutronStarDemo';
import { CollapseDemo } from '@/components/BlackHoles/Form/CollapseDemo';
import { S2FitDemo } from '@/components/BlackHoles/Finding/S2FitDemo';
import { KeplerLawDemo } from '@/components/BlackHoles/Finding/KeplerLawDemo';
import { WobbleDemo } from '@/components/BlackHoles/Finding/WobbleDemo';
import { CoverageDemo } from '@/components/BlackHoles/EHT/CoverageDemo';
import { ReconstructDemo } from '@/components/BlackHoles/EHT/ReconstructDemo';
import { RingSizeDemo } from '@/components/BlackHoles/EHT/RingSizeDemo';
import { ChirpDemo } from '@/components/BlackHoles/Merge/ChirpDemo';
import { GW150914Demo } from '@/components/BlackHoles/Merge/GW150914Demo';
import { RingdownDemo } from '@/components/BlackHoles/Merge/RingdownDemo';
import { CatalogueChart } from '@/components/BlackHoles/Merge/CatalogueChart';
import { TemperatureDemo } from '@/components/BlackHoles/Hawking/TemperatureDemo';
import { EvaporationDemo } from '@/components/BlackHoles/Hawking/EvaporationDemo';
import { FirstLawDemo } from '@/components/BlackHoles/Hawking/FirstLawDemo';
import { PageCurveDemo } from '@/components/BlackHoles/Information/PageCurveDemo';
import { DiaryDemo } from '@/components/BlackHoles/Information/DiaryDemo';
import { IslandDemo } from '@/components/BlackHoles/Information/IslandDemo';
// @demo-imports

/**
 * Every demo is mounted at phone width with a canvas that records any drawing call given a number
 * that is not finite, or an arc with a negative radius (which browsers reject with an exception),
 * then driven through all its controls.
 */

const bad: string[] = [];

function recordingContext(canvas: HTMLCanvasElement) {
  const gradient = { addColorStop() {} };
  const methods: Record<string, (...args: unknown[]) => unknown> = {
    measureText: (text) => ({ width: String(text).length * 6, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Number(w) * Number(h) * 4) }),
    getImageData: (_x, _y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Number(w) * Number(h) * 4) }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createConicGradient: () => gradient,
    getLineDash: () => [],
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  };
  const state: Record<string, unknown> = { canvas };
  return new Proxy(state, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        if (args.flat().some((a) => typeof a === 'number' && !Number.isFinite(a))) bad.push(`${key}(${args.join(', ')})`);
        if (key === 'arc' && Number(args[2]) < 0) bad.push(`arc with radius ${args[2]}`);
        return methods[key]?.(...args);
      };
    },
    set(target, key: string, value) {
      if (/NaN|Infinity/.test(String(value))) bad.push(`${key} = ${value}`);
      target[key] = value;
      return true;
    },
  });
}

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  globalThis.ImageData ??= class {
    data: Uint8ClampedArray;
    constructor(
      public width: number,
      public height: number,
    ) {
      this.data = new Uint8ClampedArray(width * height * 4);
    }
  } as unknown as typeof ImageData;
  const contexts = new WeakMap<object, unknown>();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    if (!contexts.has(this)) contexts.set(this, recordingContext(this));
    return contexts.get(this) as never;
  });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(358);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(340);
});
afterAll(() => vi.restoreAllMocks());
afterEach(cleanup);

/** Let a few animation frames run. */
const frames = () => act(async () => void (await new Promise((r) => setTimeout(r, 60))));

const DEMOS = {
  DarkStarDemo, HorizonSizeDemo, HorizonDensityDemo,
  TwoClocksDemo, FrozenStarDemo, SignalsDemo,
  PotentialDemo, PrecessionDemo, IscoDemo,
  RayFanDemo, DeflectionDemo, WindingsDemo,
  ViewDemo, RingAnglesDemo, GpuCpuDemo,
  DiskViewDemo, RedshiftMapDemo, EfficiencyDemo,
  HorizonTideDemo, CloudFallDemo, DisruptionDemo,
  ClockRatesDemo, TripDemo, MillerDemo,
  LightConesDemo, KruskalDemo, LastMomentsDemo,
  SpinRadiiDemo, PenroseProcessDemo, KerrShadowDemo,
  WhiteDwarfDemo, NeutronStarDemo, CollapseDemo,
  S2FitDemo, KeplerLawDemo, WobbleDemo,
  CoverageDemo, ReconstructDemo, RingSizeDemo,
  ChirpDemo, GW150914Demo, RingdownDemo, CatalogueChart,
  TemperatureDemo, EvaporationDemo, FirstLawDemo,
  PageCurveDemo, DiaryDemo, IslandDemo,
  // @demo-list
};

describe('Black Holes demos', () => {
  it.each(Object.entries(DEMOS))('%s stays finite through every control', async (_name, Demo) => {
    bad.length = 0;
    const { container, unmount } = render(<Demo />);
    await frames();
    exerciseDemo(container);
    await frames();
    unmount();
    expect([...new Set(bad)].slice(0, 5)).toEqual([]);
  }, 60000);
});
