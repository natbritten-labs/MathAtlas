import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { exerciseDemo } from '../proofs/driveDemo';

import { useDemoSound } from '@/components/WavesAndOptics/shared/kit';
import { AnyWellDemo } from '@/components/WavesAndOptics/Oscillations/AnyWellDemo';
import { PendulumPortraitDemo } from '@/components/WavesAndOptics/Oscillations/PendulumPortraitDemo';
import { PhaseCircleDemo } from '@/components/WavesAndOptics/Oscillations/PhaseCircleDemo';
import { DampingDemo } from '@/components/WavesAndOptics/Resonance/DampingDemo';
import { FlutterDemo } from '@/components/WavesAndOptics/Resonance/FlutterDemo';
import { ResonanceCurveDemo } from '@/components/WavesAndOptics/Resonance/ResonanceCurveDemo';
import { ChainToWaveDemo } from '@/components/WavesAndOptics/Coupled/ChainToWaveDemo';
import { NormalModesDemo } from '@/components/WavesAndOptics/Coupled/NormalModesDemo';
import { TwoPendulumsDemo } from '@/components/WavesAndOptics/Coupled/TwoPendulumsDemo';
import { JunctionDemo } from '@/components/WavesAndOptics/Travelling/JunctionDemo';
import { PulseDemo } from '@/components/WavesAndOptics/Travelling/PulseDemo';
import { WaveSpeedDemo } from '@/components/WavesAndOptics/Travelling/WaveSpeedDemo';
import { DrivenPlateDemo } from '@/components/WavesAndOptics/Standing/DrivenPlateDemo';
import { PluckedStringDemo } from '@/components/WavesAndOptics/Standing/PluckedStringDemo';
import { TwoWavesDemo } from '@/components/WavesAndOptics/Standing/TwoWavesDemo';
import { BeatsDemo } from '@/components/WavesAndOptics/Sound/BeatsDemo';
import { DopplerDemo } from '@/components/WavesAndOptics/Sound/DopplerDemo';
import { PressureWaveDemo } from '@/components/WavesAndOptics/Sound/PressureWaveDemo';
import { FocusDemo } from '@/components/WavesAndOptics/Ripples/FocusDemo';
import { HuygensDemo } from '@/components/WavesAndOptics/Ripples/HuygensDemo';
import { RippleTankDemo } from '@/components/WavesAndOptics/Ripples/RippleTankDemo';
import { PhasorsDemo } from '@/components/WavesAndOptics/Interference/PhasorsDemo';
import { SoapFilmDemo } from '@/components/WavesAndOptics/Interference/SoapFilmDemo';
import { TwoSourcesDemo } from '@/components/WavesAndOptics/Interference/TwoSourcesDemo';
import { DiscGratingDemo } from '@/components/WavesAndOptics/Diffraction/DiscGratingDemo';
import { SingleSlitDemo } from '@/components/WavesAndOptics/Diffraction/SingleSlitDemo';
import { TelescopeDemo } from '@/components/WavesAndOptics/Diffraction/TelescopeDemo';
import { FibreDemo } from '@/components/WavesAndOptics/Refraction/FibreDemo';
import { LifeguardDemo } from '@/components/WavesAndOptics/Refraction/LifeguardDemo';
import { SnellDemo } from '@/components/WavesAndOptics/Refraction/SnellDemo';
import { AberrationDemo } from '@/components/WavesAndOptics/Lenses/AberrationDemo';
import { CurvedMirrorDemo } from '@/components/WavesAndOptics/Lenses/CurvedMirrorDemo';
import { ThinLensDemo } from '@/components/WavesAndOptics/Lenses/ThinLensDemo';
import { PrismDemo } from '@/components/WavesAndOptics/Colour/PrismDemo';
import { RainbowDemo } from '@/components/WavesAndOptics/Colour/RainbowDemo';
import { SkyDemo } from '@/components/WavesAndOptics/Colour/SkyDemo';
import { BrewsterDemo } from '@/components/WavesAndOptics/Polarisation/BrewsterDemo';
import { MalusDemo } from '@/components/WavesAndOptics/Polarisation/MalusDemo';
import { ThreePolarisersDemo } from '@/components/WavesAndOptics/Polarisation/ThreePolarisersDemo';
import { FizeauDemo } from '@/components/WavesAndOptics/Light/FizeauDemo';
import { MaxwellDemo } from '@/components/WavesAndOptics/Light/MaxwellDemo';
import { WavePacketDemo } from '@/components/WavesAndOptics/Light/WavePacketDemo';
import { MatterWaveDemo } from '@/components/WavesAndOptics/Quanta/MatterWaveDemo';
import { OneAtATimeDemo } from '@/components/WavesAndOptics/Quanta/OneAtATimeDemo';
import { PhotoelectricDemo } from '@/components/WavesAndOptics/Quanta/PhotoelectricDemo';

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
  AnyWellDemo, PendulumPortraitDemo, PhaseCircleDemo, DampingDemo, FlutterDemo, ResonanceCurveDemo, ChainToWaveDemo, NormalModesDemo, TwoPendulumsDemo,
  JunctionDemo, PulseDemo, WaveSpeedDemo, DrivenPlateDemo, PluckedStringDemo, TwoWavesDemo, BeatsDemo, DopplerDemo, PressureWaveDemo,
  FocusDemo, HuygensDemo, RippleTankDemo, PhasorsDemo, SoapFilmDemo, TwoSourcesDemo, DiscGratingDemo, SingleSlitDemo, TelescopeDemo,
  FibreDemo, LifeguardDemo, SnellDemo, AberrationDemo, CurvedMirrorDemo, ThinLensDemo, PrismDemo, RainbowDemo, SkyDemo,
  BrewsterDemo, MalusDemo, ThreePolarisersDemo, FizeauDemo, MaxwellDemo, WavePacketDemo, MatterWaveDemo, OneAtATimeDemo, PhotoelectricDemo,
};

describe('Waves and Optics demos', () => {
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

/** Move the slider with this label to a value. */
const slide = (name: RegExp, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } });

describe('callouts agree with the numbers beside them', () => {
  it('a near-critical swing is not said to ring for zero swings', () => {
    const { container } = render(<DampingDemo />);
    slide(/Damping rate/, 12.55);
    expect(container.textContent).toContain('Underdamped');
    expect(container.textContent).not.toMatch(/about 0 swings|γ = —/);
  });

  it('at the critical wind the twist is not said to grow', () => {
    const { container } = render(<FlutterDemo />);
    slide(/Wind speed/, 8);
    expect(container.textContent).toContain('Exactly at the critical speed');
  });

  it('claims Q times only at the natural frequency', () => {
    const { container } = render(<ResonanceCurveDemo />);
    slide(/Drive frequency/, 1);
    expect(container.textContent).toContain('Q = 8 times as far');
    slide(/Drive frequency/, 1.03);
    expect(container.textContent).not.toContain('Q = 8 times as far');
    expect(container.textContent).toContain('Close to resonance');
  });

  it('a lamp at twice the focal length gives an image of the same size', () => {
    const { container } = render(<ThinLensDemo />);
    slide(/Distance of the object/, 30);
    expect(container.textContent).toContain('the same size as the object');
    slide(/Distance of the object/, 25);
    expect(container.textContent).toContain('larger than the object');
  });

  it('two crossed polarisers are not said to turn the light', () => {
    const { container } = render(<ThreePolarisersDemo />);
    fireEvent.click(screen.getByText('A whole stack'));
    slide(/Polarisers, turned/, 2);
    expect(container.textContent).toContain('nothing gets through');
  });

  it('counts every rainbow of a coarse grating in slanted light', () => {
    const { container } = render(<DiscGratingDemo />);
    fireEvent.click(screen.getByText('Choose the spacing'));
    slide(/Spacing of the lines/, 4000);
    slide(/Slant/, 80);
    // d(1 + sin 80°)/400 nm = 19.8 orders thrown back, and none forward.
    expect(container.textContent).toMatch(/(19)rainbows/);
  });

  it('every metal gives enough readings to fit a line', () => {
    const { container } = render(<PhotoelectricDemo />);
    fireEvent.click(screen.getByText('Platinum'));
    fireEvent.click(screen.getByText('Measure at many colours'));
    fireEvent.click(screen.getByText('Measure at many colours'));
    const h = Number(/([\d.]+) × 10−34Planck/.exec(container.textContent ?? '')?.[1]);
    expect(Math.abs(h - 6.626)).toBeLessThan(0.7);
  });

  it('a siren too fast to play says so without blaming the browser', () => {
    const { container } = render(<DopplerDemo />);
    fireEvent.click(screen.getByText('Mach 2'));
    expect(container.textContent).toContain('to hear it go past');
    expect(container.textContent).not.toContain('This browser cannot play sound');
  });
});

describe('demo sound', () => {
  it('stops when the reader switches tabs and when the demo unmounts', () => {
    const stopped = vi.fn();
    function Probe() {
      const ref = React.useRef<HTMLDivElement>(null);
      const sound = useDemoSound(ref);
      return (
        <div ref={ref}>
          <button onClick={() => sound.play(() => stopped)}>{sound.playing ? 'on' : 'off'}</button>
        </div>
      );
    }
    const node = { gain: { value: 0, setTargetAtTime() {} }, connect() {} };
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'running';
        currentTime = 0;
        destination = {};
        createGain = () => node;
      },
    );
    const hidden = vi.spyOn(document, 'hidden', 'get');
    const { unmount } = render(<Probe />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(button.textContent).toBe('on');
    hidden.mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    expect(stopped).toHaveBeenCalledTimes(1);
    expect(button.textContent).toBe('off');
    hidden.mockReturnValue(false);
    fireEvent.click(button);
    unmount();
    expect(stopped).toHaveBeenCalledTimes(2);
    hidden.mockRestore();
    vi.unstubAllGlobals();
  });
});

describe('Waves and Quanta callouts', () => {
  it('recovers Planck’s constant from noisy readings', () => {
    const { container } = render(<PhotoelectricDemo />);
    fireEvent.click(screen.getByText('Measure at many colours'));
    const h = Number(/h = ([\d.]+) ×/.exec(container.textContent ?? '')?.[1]);
    expect(Math.abs(h - 6.626)).toBeLessThan(0.5);
  });

  it('frees nothing from platinum with violet light', () => {
    const { container } = render(<PhotoelectricDemo />);
    fireEvent.click(screen.getByText('Platinum'));
    expect(container.textContent).toMatch(/Only light shorter than 24\d nm frees any/);
  });

  it('loses the fringes when the slit is recorded', () => {
    const { container } = render(<OneAtATimeDemo />);
    const strength = () => Number(/(\d+)%/.exec(container.textContent ?? '')?.[1]);
    fireEvent.click(screen.getByText('Send 5,000'));
    expect(strength()).toBeGreaterThan(90);
    fireEvent.click(screen.getByText('The slit is recorded'));
    fireEvent.click(screen.getByText('Send 5,000'));
    expect(strength()).toBeLessThan(15);
  });

  it('predicts the Davisson–Germer angle', () => {
    const { container } = render(<MatterWaveDemo />);
    expect(container.textContent).toMatch(/167 pm/);
    expect(container.textContent).toMatch(/the predicted angle is 51°/);
  });
});
