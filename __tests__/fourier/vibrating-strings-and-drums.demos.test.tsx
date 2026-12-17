import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PluckedString } from '@/components/Fourier/StringsAndDrums/PluckedString';
import { DrumModes } from '@/components/Fourier/StringsAndDrums/DrumModes';
import { ChladniPlate } from '@/components/Fourier/StringsAndDrums/ChladniPlate';
import { IsospectralDrums } from '@/components/Fourier/StringsAndDrums/IsospectralDrums';
import { exerciseComponent, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const slider = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

describe('Vibrating strings and drums demos', () => {
  it('survives every control', () => {
    for (const Demo of [PluckedString, DrumModes, ChladniPlate]) exerciseComponent(Demo);
  });

  it('string: plucking the middle removes the even harmonics', () => {
    const { container } = render(<PluckedString />);
    expect(container.textContent).toMatch(/Harmonics 5, 10, 15 are missing/);
    fireEvent.change(slider('where along the string'), { target: { value: '0.5' } });
    expect(container.textContent).toMatch(/Harmonics 2, 4, 6, 8, 10, … are missing/);
    fireEvent.change(slider('where along the string'), { target: { value: '0.37' } });
    expect(container.textContent).toMatch(/modes shrink like 1\/n²/);
    fireEvent.click(screen.getByRole('radio', { name: 'Strike' }));
    expect(container.textContent).toMatch(/shrink only like 1\/n/);
    fireEvent.click(screen.getByRole('button', { name: 'Hear it' }));
    expect(screen.getByRole('button', { name: 'Stop' })).toBeTruthy();
  });

  it('drum: reports the Bessel zero and the inharmonic ratio', () => {
    const { container } = render(<DrumModes />);
    expect(container.textContent).toMatch(/3\.831706/);
    expect(container.textContent).toMatch(/× 1\.593/);
    fireEvent.change(slider('m, nodal diameters'), { target: { value: '0' } });
    expect(container.textContent).toMatch(/2\.404826/);
    expect(container.textContent).toMatch(/Mode \(0, 1\) is the lowest/);
    fireEvent.click(screen.getByRole('radio', { name: 'A strike' }));
    fireEvent.change(slider('strike distance from centre'), { target: { value: '0' } });
    expect(container.textContent).toMatch(/only the circularly symmetric modes/);
  });

  it('plate: the minus pattern with n = m does not exist', () => {
    const { container } = render(<ChladniPlate />);
    fireEvent.change(slider('m'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('radio', { name: 'minus' }));
    expect(container.textContent).toMatch(/the two terms cancel everywhere/);
  });

  it('isospectral drums: both spectra come out equal', async () => {
    vi.useFakeTimers();
    const { container } = render(<IsospectralDrums />);
    expect(container.textContent).toMatch(/Computing/);
    for (let i = 0; i < 400 && /Computing/.test(container.textContent ?? ''); i++) {
      await act(async () => {
        vi.advanceTimersByTime(20);
      });
    }
    expect(container.textContent).toMatch(/The two lists agree to every printed digit/);
    fireEvent.click(screen.getByRole('button', { name: 'Show mode 3' }));
    expect(container.textContent).toMatch(/mode 3 looks nothing alike/);
    fireEvent.click(screen.getByRole('radio', { name: 'h = 1/2' }));
    expect(container.textContent).toMatch(/Computing/);
    expectFinite(container);
  });
});
