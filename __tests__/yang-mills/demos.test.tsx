import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';
import { Currencies } from '@/components/YangMills/LocalSymmetry/Currencies';
import { WhatSurvives } from '@/components/YangMills/LocalSymmetry/WhatSurvives';
import { FixTheGauge } from '@/components/YangMills/LocalSymmetry/FixTheGauge';
import { DrawALoop } from '@/components/YangMills/Curvature/DrawALoop';
import { ShrinkTheLoop } from '@/components/YangMills/Curvature/ShrinkTheLoop';
import { RollingBall } from '@/components/YangMills/Curvature/RollingBall';
import { HiddenSolenoid } from '@/components/YangMills/Electromagnetism/HiddenSolenoid';
import { ClosedBox } from '@/components/YangMills/Electromagnetism/ClosedBox';
import { DiracSphere } from '@/components/YangMills/Electromagnetism/DiracSphere';
import { ColourTransport } from '@/components/YangMills/NonAbelian/ColourTransport';
import { WavesThatCollide } from '@/components/YangMills/NonAbelian/WavesThatCollide';
import { WhoInteracts } from '@/components/YangMills/NonAbelian/WhoInteracts';
import { InstantonViewer } from '@/components/YangMills/Equations/InstantonViewer';
import { CoolingToInstantons } from '@/components/YangMills/Equations/CoolingToInstantons';
import { UniformFields } from '@/components/YangMills/Equations/UniformFields';
import { QuantumChain } from '@/components/YangMills/MassGap/QuantumChain';
import { CorrelationDecay } from '@/components/YangMills/MassGap/CorrelationDecay';
import { DriveTheChain } from '@/components/YangMills/MassGap/DriveTheChain';
import { TurnTime } from '@/components/YangMills/Quantising/TurnTime';
import { ReflectionTest } from '@/components/YangMills/Quantising/ReflectionTest';
import { AxiomLedger } from '@/components/YangMills/Quantising/AxiomLedger';
import { LatticeLab } from '@/components/YangMills/Lattice/LatticeLab';
import { OneLink } from '@/components/YangMills/Lattice/OneLink';
import { PlaquetteScan } from '@/components/YangMills/Lattice/PlaquetteScan';
import { TileTheLoop } from '@/components/YangMills/Confinement/TileTheLoop';
import { ForceScan } from '@/components/YangMills/Confinement/ForceScan';
import { PullApart } from '@/components/YangMills/Confinement/PullApart';
import { ScreenOrNot } from '@/components/YangMills/Freedom/ScreenOrNot';
import { ContinuumLimit } from '@/components/YangMills/Freedom/ContinuumLimit';
import { SpinCousin } from '@/components/YangMills/Freedom/SpinCousin';
import { ExactLoops } from '@/components/YangMills/LowDimensions/ExactLoops';
import { SameLimit } from '@/components/YangMills/LowDimensions/SameLimit';
import { ThreeDimensions } from '@/components/YangMills/LowDimensions/ThreeDimensions';
import { MeasureTheGap } from '@/components/YangMills/Glueballs/MeasureTheGap';
import { Spectrum } from '@/components/YangMills/Glueballs/Spectrum';
import { ManyColours } from '@/components/YangMills/Glueballs/ManyColours';
import { HiddenState } from '@/components/YangMills/Glueballs/HiddenState';
import { StatusBoard } from '@/components/YangMills/State/StatusBoard';
import { HowFar } from '@/components/YangMills/State/HowFar';
import { WhatCounts } from '@/components/YangMills/State/WhatCounts';
import { AFirstLook } from '@/components/YangMills/TheProblem/AFirstLook';
import { GrowTheBox } from '@/components/YangMills/TheProblem/GrowTheBox';
import { WhichGroup } from '@/components/YangMills/TheProblem/WhichGroup';

const DEMOS = {
  WhichGroup, GrowTheBox, AFirstLook,
  Currencies, WhatSurvives, FixTheGauge,
  DrawALoop, ShrinkTheLoop, RollingBall,
  HiddenSolenoid, ClosedBox, DiracSphere,
  ColourTransport, WavesThatCollide, WhoInteracts,
  InstantonViewer, CoolingToInstantons, UniformFields,
  QuantumChain, CorrelationDecay, DriveTheChain,
  TurnTime, ReflectionTest, AxiomLedger,
  LatticeLab, OneLink, PlaquetteScan,
  TileTheLoop, ForceScan, PullApart,
  ScreenOrNot, ContinuumLimit, SpinCousin,
  ExactLoops, SameLimit, ThreeDimensions,
  MeasureTheGap, Spectrum, ManyColours, HiddenState,
  StatusBoard, HowFar, WhatCounts,
};

beforeAll(() => {
  // jsdom has no canvas; the drawing code treats a missing context as nothing to draw on.
  HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('every demo stays finite under every control', () => {
  for (const [name, Demo] of Object.entries(DEMOS)) {
    it(name, () => exerciseComponent(Demo), 30000);
  }
});

/** Let timers and frames run for a while, so that simulations get past their first slices. */
async function wait(ms: number) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

describe('demos that compute over time', () => {
  it('keep producing finite numbers as they run', async () => {
    const all = Object.entries(DEMOS).map(([name, Demo]) => ({ name, ...render(<Demo />) }));
    await wait(1500);
    for (const { container } of all) expectFinite(container);
  }, 30000);
});

describe('the problem', () => {
  it('names the group and excludes U(1)', () => {
    const { getByText, container } = render(<WhichGroup />);
    expect(container.textContent).toContain('SU(3) is on the list');
    fireEvent.click(getByText('U(1)'));
    expect(container.textContent).toContain('U(1) is not on the list');
    fireEvent.click(getByText('Exceptional'));
    expect(container.textContent).toContain('G₂ is on the list');
  });
});

describe('a state hidden from the probe', () => {
  it('is missed at first and found with enough data, as the narration says', () => {
    const { container } = render(<HiddenState />);
    expect(container.textContent).toContain('and be wrong');
    const fields = container.querySelectorAll<HTMLInputElement>('input[type="range"]')[2];
    fireEvent.change(fields, { target: { value: '10' } });
    expect(container.textContent).toContain('The data give it away');
  });
});

describe('imaginary time in a double well', () => {
  it('says that the slow tunnelling state is still there', () => {
    vi.useFakeTimers();
    const { container, getByText } = render(<TurnTime />);
    fireEvent.click(getByText('Double well'));
    act(() => { vi.advanceTimersByTime(20_000); });
    expect(container.textContent).toContain('Two states are left, not one');
  });
});
