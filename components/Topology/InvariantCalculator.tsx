'use client';

import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { getFamousSurfaceInfo, eulerCharacteristic, type Surface } from '@/lib/topology/surface';

const SURFACE_OPTIONS = [
  'sphere',
  'torus',
  'doubleTorus',
  'kleinBottle',
  'mobiusStrip',
  'disk',
  'projectivePlane',
] as const;

type SurfaceKey = typeof SURFACE_OPTIONS[number];

/**
 * Demo 3: Topological Invariants Calculator
 * Calculate and display invariants for different surfaces
 */
export function InvariantCalculator() {
  const [selectedSurface, setSelectedSurface] = useState<SurfaceKey>('sphere');
  const surfaceInfo = getFamousSurfaceInfo(selectedSurface);

  const surface: Surface = {
    name: surfaceInfo.name,
    genus: surfaceInfo.genus,
    orientable: surfaceInfo.orientable,
    boundaryComponents: surfaceInfo.boundaryComponents,
    connected: surfaceInfo.connected,
  };

  const chi = eulerCharacteristic(surface);

  return (
    <div>
      {/* Surface Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a Surface
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {SURFACE_OPTIONS.map((key) => {
            const info = getFamousSurfaceInfo(key);
            return (
              <button
                key={key}
                onClick={() => setSelectedSurface(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedSurface === key
                    ? 'border-purple-500 bg-primary/10'
                    : 'border-border hover:border-purple-300'
                }`}
              >
                <div className="text-sm font-semibold text-foreground">
                  {info.name}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  g = {info.genus}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Surface Details */}
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg p-6 mb-6">
        <h4 className="text-xl font-bold text-foreground mb-4">
          {surfaceInfo.name}
        </h4>
        <p className="text-foreground/80 mb-4">{surfaceInfo.description}</p>

        {/* Examples */}
        {surfaceInfo.examples && surfaceInfo.examples.length > 0 && (
          <div className="mb-4">
            <div className="text-sm font-medium text-foreground/80 mb-2">
              Real-World Examples:
            </div>
            <div className="flex flex-wrap gap-2">
              {surfaceInfo.examples.map((example, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-card rounded-full text-xs text-foreground/80 border border-primary/30"
                >
                  {example}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Invariants Display */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {/* Genus */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-1">
            Genus (g)
          </div>
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-200">
            {surface.genus}
          </div>
          <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
            Number of &quot;holes&quot;
          </div>
        </div>

        {/* Euler Characteristic */}
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="text-sm font-medium text-green-700 dark:text-green-300 mb-1">
            Euler Characteristic (χ)
          </div>
          <div className="text-3xl font-bold text-green-900 dark:text-green-200">{chi}</div>
          <div className="text-xs text-green-600 dark:text-green-400 mt-1">
            χ = V - E + F
          </div>
        </div>

        {/* Orientability */}
        <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
          <div className="text-sm font-medium text-module mb-1">
            Orientability
          </div>
          <div className="text-3xl font-bold text-purple-900 dark:text-purple-200">
            {surface.orientable ? '✓' : '✗'}
          </div>
          <div className="text-xs text-module mt-1">
            {surface.orientable ? 'Orientable' : 'Non-orientable'}
          </div>
        </div>

        {/* Boundary Components */}
        <div className="p-4 bg-pink-50 dark:bg-pink-900/20 rounded-lg border border-pink-200 dark:border-pink-800">
          <div className="text-sm font-medium text-pink-700 dark:text-pink-300 mb-1">
            Boundary Components
          </div>
          <div className="text-3xl font-bold text-pink-900 dark:text-pink-200">
            {surface.boundaryComponents}
          </div>
          <div className="text-xs text-pink-600 dark:text-pink-400 mt-1">
            Number of edges
          </div>
        </div>
      </div>

      {/* Formula Explanation */}
      <div className="p-4 bg-muted rounded-lg border border-border">
        <h5 className="font-semibold text-foreground mb-2 flex items-center gap-2">
          <Info className="w-4 h-4" />
          How We Calculate χ
        </h5>

        {surface.boundaryComponents > 0 ? (
          <div className="text-sm text-foreground/80 space-y-2">
            <p>For surfaces with boundary:</p>
            {surface.orientable ? (
              <div className="font-mono bg-card p-2 rounded">
                χ = 2 - 2g - b = 2 - 2({surface.genus}) - {surface.boundaryComponents} = {chi}
              </div>
            ) : (
              <div className="font-mono bg-card p-2 rounded">
                χ = 2 - g - b = 2 - {surface.genus} - {surface.boundaryComponents} = {chi}
              </div>
            )}
            <p className="text-xs">
              where <strong>g</strong> = genus, <strong>b</strong> = boundary components
            </p>
          </div>
        ) : (
          <div className="text-sm text-foreground/80 space-y-2">
            <p>For closed surfaces without boundary:</p>
            {surface.orientable ? (
              <div className="font-mono bg-card p-2 rounded">
                χ = 2 - 2g = 2 - 2({surface.genus}) = {chi}
              </div>
            ) : (
              <div className="font-mono bg-card p-2 rounded">
                χ = {chi} (special case for {surface.name})
              </div>
            )}
            <p className="text-xs">
              where <strong>g</strong> = genus
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
