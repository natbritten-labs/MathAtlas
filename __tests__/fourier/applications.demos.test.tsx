import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ImagingLab } from '@/components/Fourier/Applications/ImagingLab';
import { TidePredictor } from '@/components/Fourier/Applications/TidePredictor';
import { WifiLink } from '@/components/Fourier/Applications/WifiLink';
import { exerciseComponent, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(cleanup);

const slider = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const radio = (name: string) => screen.getByRole('radio', { name });

describe('Fourier at Work demos', () => {
  it('survives every control', () => {
    for (const Demo of [ImagingLab, TidePredictor, WifiLink]) exerciseComponent(Demo);
  });

  it('imaging lab: a full MRI scan is exact, skipping lines folds a ghost, CT and diffraction respond', () => {
    const { container } = render(<ImagingLab />);
    expect(container.textContent).toMatch(/Every line recorded/);
    fireEvent.click(radio('Top to bottom'));
    expect(container.textContent).toMatch(/Nothing recorded yet/);
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(container.textContent).toMatch(/Every line recorded/);
    expect(container.textContent).toMatch(/64 \/ 64lines recorded/);
    fireEvent.click(radio('Every 2nd line'));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(container.textContent).toMatch(/folds over onto itself/);
    expect(container.textContent).toMatch(/50%scan time/);

    fireEvent.click(radio('CT'));
    fireEvent.change(slider('number of angles'), { target: { value: '3' } });
    expect(container.textContent).toMatch(/3 angles: the picture is a few crossed streaks/);
    fireEvent.change(slider('number of angles'), { target: { value: '120' } });
    expect(container.textContent).toMatch(/120 angles: enough lines/);
    fireEvent.click(screen.getByRole('button', { name: 'Ramp filter' }));
    expect(container.textContent).toMatch(/Plain back-projection/);

    fireEvent.click(radio('Diffraction'));
    fireEvent.click(radio('Crystal lattice'));
    expect(container.textContent).toMatch(/lattice of spots/);
    expectFinite(container);
  });

  it('tide predictor: more constituents approach NOAA’s predictions', () => {
    const { container } = render(<TidePredictor />);
    const errorCm = () => Number(/([\d.]+) cmrms vs NOAA/.exec(container.textContent ?? '')?.[1]);
    expect(container.textContent).toMatch(/M2 alone/);
    const m2 = errorCm();
    expect(m2).toBeGreaterThan(25);
    fireEvent.click(screen.getByRole('button', { name: /^K1/ }));
    fireEvent.click(screen.getByRole('button', { name: /^O1/ }));
    expect(errorCm()).toBeLessThan(m2);
    fireEvent.click(screen.getByRole('button', { name: 'All constituents' }));
    expect(errorCm()).toBeLessThan(2.5);
    expect(container.textContent).toMatch(/32 constituents: our sum agrees/);
    fireEvent.change(slider('first day shown (January 2026)'), { target: { value: '20' } });
    expect(container.textContent).toMatch(/20 Jan/);
    expectFinite(container);
  });

  it('wifi link: the prefix and equaliser undo an echo', () => {
    const { container } = render(<WifiLink />);
    fireEvent.change(slider('signal to noise (dB)'), { target: { value: '40' } });
    expect(container.textContent).toMatch(/0 \/ 4096bit errors/);
    fireEvent.change(slider('cyclic prefix (samples)'), { target: { value: '2' } });
    expect(container.textContent).toMatch(/only 2 long/);
    expect(container.textContent).not.toMatch(/\b0 \/ 4096bit errors/);
    fireEvent.change(slider('cyclic prefix (samples)'), { target: { value: '16' } });
    fireEvent.click(screen.getByRole('button', { name: 'Equaliser' }));
    expect(container.textContent).toMatch(/Without dividing that back out/);
    fireEvent.change(slider('echo delay (samples)'), { target: { value: '0' } });
    expect(container.textContent).toMatch(/No echo/);
    expectFinite(container);
  });
});
