'use client';

import React, { useState, useMemo } from 'react';
import {
  convolveFFT,
  convolveWithSteps,
  generateSignal,
  generateKernel,
} from '@/lib/algorithms';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type SignalType = 'sine' | 'square' | 'triangle' | 'impulse';
type KernelType = 'gaussian' | 'boxcar' | 'derivative';

export function ConvolutionVisualizer() {
  const [signalType, setSignalType] = useState<SignalType>('sine');
  const [kernelType, setKernelType] = useState<KernelType>('gaussian');
  const [signalLength] = useState(32);
  const [kernelSize, setKernelSize] = useState(5);
  const [currentStep, setCurrentStep] = useState(0);
  const [mode, setMode] = useState<'signal' | 'polynomial'>('signal');

  // Polynomial mode
  const [polyA, setPolyA] = useState('1,2,1');
  const [polyB, setPolyB] = useState('1,1');

  const signal = useMemo(() => generateSignal(signalType, signalLength), [signalType, signalLength]);
  const kernel = useMemo(() => generateKernel(kernelType, kernelSize), [kernelType, kernelSize]);

  const signalConvolution = useMemo(() => {
    return convolveFFT(signal, kernel);
  }, [signal, kernel]);

  const polyCoeffsA = useMemo(() => {
    return polyA.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
  }, [polyA]);

  const polyCoeffsB = useMemo(() => {
    return polyB.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
  }, [polyB]);

  const polySteps = useMemo(() => {
    if (polyCoeffsA.length === 0 || polyCoeffsB.length === 0) return null;
    return convolveWithSteps(polyCoeffsA, polyCoeffsB);
  }, [polyCoeffsA, polyCoeffsB]);

  const naiveOps = polyCoeffsA.length * polyCoeffsB.length;
  const n = Math.pow(2, Math.ceil(Math.log2(polyCoeffsA.length + polyCoeffsB.length - 1)));
  const fftOps = Math.ceil(3 * n * Math.log2(n));

  // Chart dimensions
  const chartWidth = 300;
  const chartHeight = 100;
  const padding = 20;

  const renderChart = (data: number[], color: string, title: string) => {
    if (data.length === 0) return null;
    const max = Math.max(...data.map(Math.abs), 0.001);
    const points = data.map((v, i) => {
      const x = padding + (i / (data.length - 1)) * (chartWidth - 2 * padding);
      const y = chartHeight / 2 - (v / max) * (chartHeight / 2 - 10);
      return `${x},${y}`;
    }).join(' ');

    return (
      <div>
        <div className="text-xs text-gray-400 mb-1"><MathText>{title}</MathText></div>
        <svg width={chartWidth} height={chartHeight} className="bg-gray-800 rounded">
          {/* Zero line */}
          <line
            x1={padding}
            y1={chartHeight / 2}
            x2={chartWidth - padding}
            y2={chartHeight / 2}
            stroke="#374151"
            strokeWidth="1"
          />
          {/* Signal */}
          <polyline
            points={points}
            fill="none"
            stroke={color}
            strokeWidth="2"
          />
        </svg>
      </div>
    );
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Mode toggle */}
      <div className="flex gap-2">
        <ToggleButton
          pressed={mode === 'signal'}
          onPressedChange={() => setMode('signal')}
          tone="fuchsia"
          size="default"
        >
          Signal Processing
        </ToggleButton>
        <ToggleButton
          pressed={mode === 'polynomial'}
          onPressedChange={() => setMode('polynomial')}
          tone="fuchsia"
          size="default"
        >
          Polynomial Multiplication
        </ToggleButton>
      </div>

      {mode === 'signal' ? (
        <>
          {/* Signal controls */}
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-400">Signal:</label>
              <select
                value={signalType}
                onChange={(e) => setSignalType(e.target.value as SignalType)}
                className="bg-gray-700 text-white px-3 py-1 rounded"
              >
                <option value="sine">Sine Wave</option>
                <option value="square">Square Wave</option>
                <option value="triangle">Triangle Wave</option>
                <option value="impulse">Impulse</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-400">Kernel:</label>
              <select
                value={kernelType}
                onChange={(e) => setKernelType(e.target.value as KernelType)}
                className="bg-gray-700 text-white px-3 py-1 rounded"
              >
                <option value="gaussian">Gaussian (blur)</option>
                <option value="boxcar">Boxcar (moving avg)</option>
                <option value="derivative">Derivative (edge)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-400">Kernel size:</label>
              <RangeInput
                min={3}
                max={15}
                step={2}
                value={kernelSize}
                onChange={(e) => setKernelSize(Number(e.target.value))}
                className="w-20"
              />
              <span className="text-sm text-white">{kernelSize}</span>
            </div>
          </div>

          {/* Signal visualization */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {renderChart(signal, '#10B981', `Input Signal (${signalType})`)}
            {renderChart(kernel, '#8B5CF6', `Kernel (${kernelType})`)}
            {renderChart(signalConvolution, '#F59E0B', 'Convolution Result')}
          </div>

          {/* Explanation */}
          <div className="bg-gray-800 rounded p-3">
            <h4 className="text-sm font-bold text-white mb-2">Convolution Formula</h4>
            <div className="text-sm text-gray-300">
              <code className="bg-gray-700 px-2 py-1 rounded">
                (f * g)[n] = Σ<sub>k</sub> f[k] · g[n - k]
              </code>
              <p className="mt-2">
                <strong>{kernelType === 'gaussian' ? 'Gaussian blur' : kernelType === 'boxcar' ? 'Moving average' : 'Edge detection'}</strong>:
                {kernelType === 'gaussian' && ' Smooths the signal by weighted averaging with a bell-shaped kernel.'}
                {kernelType === 'boxcar' && ' Takes the average of neighboring values (uniform weights).'}
                {kernelType === 'derivative' && ' Highlights changes in the signal by computing approximate derivatives.'}
              </p>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Polynomial controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Polynomial A (coefficients):
              </label>
              <input
                type="text"
                value={polyA}
                onChange={(e) => { setPolyA(e.target.value); setCurrentStep(0); }}
                className="w-full bg-gray-800 text-white px-3 py-2 rounded font-mono"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Polynomial B (coefficients):
              </label>
              <input
                type="text"
                value={polyB}
                onChange={(e) => { setPolyB(e.target.value); setCurrentStep(0); }}
                className="w-full bg-gray-800 text-white px-3 py-2 rounded font-mono"
              />
            </div>
          </div>

          {/* Step-by-step visualization */}
          {polySteps && (
            <>
              <div className="flex gap-2 items-center">
                <ActionButton onClick={() => setCurrentStep(0)} disabled={currentStep === 0}>
                  Reset
                </ActionButton>
                <ActionButton
                  onClick={() => setCurrentStep(s => Math.max(0, s - 1))}
                  disabled={currentStep === 0}
                >
                  ← Back
                </ActionButton>
                <ActionButton
                  primary
                  tone="fuchsia"
                  onClick={() => setCurrentStep(s => Math.min(polySteps.steps.length - 1, s + 1))}
                  disabled={currentStep >= polySteps.steps.length - 1}
                >
                  Next →
                </ActionButton>
                <span className="text-sm text-gray-400">
                  Step {currentStep + 1} / {polySteps.steps.length}
                </span>
              </div>

              <div className="bg-fuchsia-900/30 rounded p-4 border border-fuchsia-500">
                <h4 className="font-bold text-fuchsia-400 mb-1">
                  <MathText>{polySteps.steps[currentStep].name}</MathText>
                </h4>
                <p className="text-sm text-gray-300 mb-3">
                  <MathText>{polySteps.steps[currentStep].description}</MathText>
                </p>

                <div className="bg-gray-800 rounded p-3 space-y-2">
                  {polySteps.steps[currentStep].data.inputA && (
                    <div className="text-xs">
                      <span className="text-emerald-400">A padded:</span>
                      <span className="font-mono ml-2">
                        [<MathText>{polySteps.steps[currentStep].data.inputA?.map(z => z.re.toFixed(1)).join(', ')}</MathText>]
                      </span>
                    </div>
                  )}
                  {polySteps.steps[currentStep].data.inputB && (
                    <div className="text-xs">
                      <span className="text-blue-400">B padded:</span>
                      <span className="font-mono ml-2">
                        [<MathText>{polySteps.steps[currentStep].data.inputB?.map(z => z.re.toFixed(1)).join(', ')}</MathText>]
                      </span>
                    </div>
                  )}
                  {polySteps.steps[currentStep].data.fftA && (
                    <div className="text-xs">
                      <span className="text-emerald-400">FFT(A):</span>
                      <span className="font-mono ml-2 text-gray-400">
                        [<MathText>{polySteps.steps[currentStep].data.fftA?.slice(0, 4).map(z =>
                          `${z.re.toFixed(1)}${z.im >= 0 ? '+' : ''}${z.im.toFixed(1)}i`
                        ).join(', ')}</MathText>...]
                      </span>
                    </div>
                  )}
                  {polySteps.steps[currentStep].data.fftB && (
                    <div className="text-xs">
                      <span className="text-blue-400">FFT(B):</span>
                      <span className="font-mono ml-2 text-gray-400">
                        [<MathText>{polySteps.steps[currentStep].data.fftB?.slice(0, 4).map(z =>
                          `${z.re.toFixed(1)}${z.im >= 0 ? '+' : ''}${z.im.toFixed(1)}i`
                        ).join(', ')}</MathText>...]
                      </span>
                    </div>
                  )}
                  {polySteps.steps[currentStep].data.product && (
                    <div className="text-xs">
                      <span className="text-fuchsia-400">Product:</span>
                      <span className="font-mono ml-2 text-gray-400">
                        [<MathText>{polySteps.steps[currentStep].data.product?.slice(0, 4).map(z =>
                          `${z.re.toFixed(1)}${z.im >= 0 ? '+' : ''}${z.im.toFixed(1)}i`
                        ).join(', ')}</MathText>...]
                      </span>
                    </div>
                  )}
                  {polySteps.steps[currentStep].data.result && (
                    <div className="text-xs">
                      <span className="text-amber-400">Result:</span>
                      <span className="font-mono ml-2">
                        [<MathText>{polySteps.steps[currentStep].data.result?.map(z => z.re.toFixed(2)).join(', ')}</MathText>]
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Final result */}
              <div className="bg-gray-800 rounded p-4">
                <h4 className="font-bold text-white mb-2">Final Result</h4>
                <div className="text-lg text-fuchsia-400 font-mono">
                  [<MathText>{polySteps.result.map(c => Math.round(c * 100) / 100).join(', ')}</MathText>]
                </div>
                <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-400">Naive operations:</span>
                    <span className="text-amber-400 ml-2">{naiveOps}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">FFT operations:</span>
                    <span className="text-emerald-400 ml-2">~{fftOps}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Key insight */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">The Convolution Theorem</h4>
        <p className="text-sm text-gray-300">
          <strong>Convolution in time = multiplication in frequency.</strong><br />
          Instead of O(n²) direct convolution, we can: FFT both signals, multiply pointwise,
          then inverse FFT — all in O(n log n). This is the foundation of modern signal processing.
        </p>
      </div>
    </div>
  );
}
