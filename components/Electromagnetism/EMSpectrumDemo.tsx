'use client';

import React, { useState } from 'react';

interface Band {
  name: string;
  color: string;
  gradient?: string;
  wavelengthRange: string;
  frequencyRange: string;
  energy: string;
  applications: string[];
  flex: number;
}

const BANDS: Band[] = [
  {
    name: 'Radio', color: '#ef4444', flex: 1.4,
    wavelengthRange: '1 mm \u2013 100 km', frequencyRange: '3 kHz \u2013 300 GHz',
    energy: '1.24\u00D710\u207B\u00B9\u00B9 \u2013 1.24\u00D710\u207B\u00B3 eV',
    applications: ['AM/FM broadcasting', 'Wi-Fi and Bluetooth', 'Radio astronomy'],
  },
  {
    name: 'Microwave', color: '#f97316', flex: 1,
    wavelengthRange: '1 mm \u2013 1 m', frequencyRange: '300 MHz \u2013 300 GHz',
    energy: '1.24\u00D710\u207B\u2076 \u2013 1.24\u00D710\u207B\u00B3 eV',
    applications: ['Microwave ovens', 'Radar systems', 'Satellite communication'],
  },
  {
    name: 'Infrared', color: '#dc2626', flex: 1,
    wavelengthRange: '700 nm \u2013 1 mm', frequencyRange: '300 GHz \u2013 430 THz',
    energy: '1.24 meV \u2013 1.77 eV',
    applications: ['Thermal imaging', 'Remote controls', 'Heat lamps'],
  },
  {
    name: 'Visible', color: '', gradient: 'linear-gradient(to right, #ef4444, #f97316, #eab308, #22c55e, #3b82f6, #6366f1, #8b5cf6)', flex: 0.8,
    wavelengthRange: '380 \u2013 700 nm', frequencyRange: '430 \u2013 790 THz',
    energy: '1.77 \u2013 3.27 eV',
    applications: ['Human vision', 'Optical fiber communication', 'Photosynthesis'],
  },
  {
    name: 'Ultraviolet', color: '#7c3aed', flex: 0.9,
    wavelengthRange: '10 \u2013 380 nm', frequencyRange: '790 THz \u2013 30 PHz',
    energy: '3.27 \u2013 124 eV',
    applications: ['Sterilization', 'Black lights', 'Vitamin D production'],
  },
  {
    name: 'X-ray', color: '#2563eb', flex: 0.9,
    wavelengthRange: '0.01 \u2013 10 nm', frequencyRange: '30 PHz \u2013 30 EHz',
    energy: '124 eV \u2013 124 keV',
    applications: ['Medical imaging', 'Airport security', 'Crystallography'],
  },
  {
    name: 'Gamma', color: '#1e3a5f', flex: 0.8,
    wavelengthRange: '< 0.01 nm', frequencyRange: '> 30 EHz',
    energy: '> 124 keV',
    applications: ['Cancer treatment', 'Nuclear physics', 'Gamma-ray astronomy'],
  },
];

export function EMSpectrumDemo() {
  const [selected, setSelected] = useState<number | null>(null);

  const totalFlex = BANDS.reduce((s, b) => s + b.flex, 0);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 700 340`} className="w-full" style={{ maxWidth: '100%' }}>
        {/* Background */}
        <rect x="0" y="0" width="700" height="340" fill="#0a0a1a" />

        {/* Title */}
        <text x="350" y="24" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="bold">
          The Electromagnetic Spectrum
        </text>

        {/* Spectrum bar */}
        {(() => {
          let xOffset = 20;
          const barY = 45;
          const barH = 50;
          const barW = 660;
          return BANDS.map((band, i) => {
            const w = (band.flex / totalFlex) * barW;
            const x = xOffset;
            xOffset += w;
            const isSelected = selected === i;
            return (
              <g key={band.name} onClick={() => setSelected(isSelected ? null : i)} style={{ cursor: 'pointer' }}>
                <rect
                  x={x} y={barY} width={w} height={barH} rx="2"
                  fill={band.gradient ? 'url(#visibleGrad)' : band.color}
                  stroke={isSelected ? '#fff' : '#0a0a1a'}
                  strokeWidth={isSelected ? 2 : 1}
                  opacity={selected === null || isSelected ? 1 : 0.4}
                />
                <text
                  x={x + w / 2} y={barY + barH / 2 + 1}
                  textAnchor="middle" dominantBaseline="middle"
                  fill="#fff" fontSize={w > 60 ? '11' : '9'} fontWeight="bold"
                >
                  {band.name}
                </text>
              </g>
            );
          });
        })()}

        {/* Visible light gradient definition */}
        <defs>
          <linearGradient id="visibleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="17%" stopColor="#f97316" />
            <stop offset="33%" stopColor="#eab308" />
            <stop offset="50%" stopColor="#22c55e" />
            <stop offset="67%" stopColor="#3b82f6" />
            <stop offset="83%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>

        {/* Axis labels */}
        <text x="20" y="112" fill="#94a3b8" fontSize="10">
          ← Long wavelength / Low frequency
        </text>
        <text x="680" y="112" textAnchor="end" fill="#94a3b8" fontSize="10">
          Short wavelength / High frequency →
        </text>

        {/* Energy label */}
        <text x="350" y="128" textAnchor="middle" fill="#c4b5fd" fontSize="11">
          E = hf (photon energy increases →)
        </text>

        {/* Selected band info */}
        {selected !== null && (() => {
          const band = BANDS[selected];
          const infoY = 150;
          return (
            <g>
              <rect x="40" y={infoY} width="620" height="150" rx="8"
                fill="#1e1b4b" stroke="#7c3aed" strokeWidth="1" opacity="0.9" />
              <text x="350" y={infoY + 24} textAnchor="middle" fill="#c4b5fd" fontSize="15" fontWeight="bold">
                {band.name} {band.name === 'Visible' ? 'Light' : band.name === 'Gamma' ? 'Rays' : band.name === 'Radio' ? 'Waves' : ''}
              </text>

              <text x="70" y={infoY + 50} fill="#94a3b8" fontSize="11">Wavelength:</text>
              <text x="180" y={infoY + 50} fill="#e2e8f0" fontSize="11">{band.wavelengthRange}</text>

              <text x="70" y={infoY + 70} fill="#94a3b8" fontSize="11">Frequency:</text>
              <text x="180" y={infoY + 70} fill="#e2e8f0" fontSize="11">{band.frequencyRange}</text>

              <text x="70" y={infoY + 90} fill="#94a3b8" fontSize="11">Photon Energy (E=hf):</text>
              <text x="230" y={infoY + 90} fill="#e2e8f0" fontSize="11">{band.energy}</text>

              <text x="70" y={infoY + 116} fill="#c4b5fd" fontSize="11" fontWeight="bold">Applications:</text>
              {band.applications.map((app, j) => (
                <text key={j} x="90" y={infoY + 116 + (j + 1) * 16} fill="#e2e8f0" fontSize="11">
                  • {app}
                </text>
              ))}
            </g>
          );
        })()}

        {selected === null && (
          <text x="350" y="200" textAnchor="middle" fill="#64748b" fontSize="12">
            Click a band to see details
          </text>
        )}

        {/* Purple accent border */}
        <rect x="0" y="0" width="700" height="340" fill="none" stroke="#7c3aed" strokeWidth="2" rx="8" />
      </svg>
      <div className="p-4 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground">
          All electromagnetic waves travel at c = 3×10⁸ m/s in vacuum. They differ only in wavelength and frequency.
          Click each band to explore its properties and real-world uses.
        </p>
      </div>
    </div>
  );
}
