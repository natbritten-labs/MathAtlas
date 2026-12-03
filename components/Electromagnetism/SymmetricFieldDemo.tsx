'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

type Geometry = 'sphere' | 'line' | 'plane';

interface StepData {
  title: string;
  description: string;
  formula: string;
}

const STEPS: Record<Geometry, StepData[]> = {
  sphere: [
    { title: 'Charge Distribution', description: 'A point charge Q (or uniform sphere of charge) at the origin.', formula: 'Q_enc = Q' },
    { title: 'Gaussian Surface', description: 'Choose a spherical Gaussian surface of radius r centered on the charge.', formula: 'Surface: sphere of radius r' },
    { title: 'Symmetry Argument', description: 'By spherical symmetry, E is constant in magnitude on the surface and points radially.', formula: 'E is constant on this surface by symmetry' },
    { title: 'Flux Integral', description: 'Since E is constant and parallel to dA everywhere on the sphere:', formula: '\u03A6 = E \u00B7 4\u03C0r\u00B2' },
    { title: 'Apply Gauss\'s Law', description: 'Set flux equal to Q_enc/\u03B5\u2080 and solve for E:', formula: 'E = Q / (4\u03C0\u03B5\u2080r\u00B2)' },
  ],
  line: [
    { title: 'Charge Distribution', description: 'An infinite line of charge with linear charge density \u03BB.', formula: 'Q_enc = \u03BBL' },
    { title: 'Gaussian Surface', description: 'Choose a cylindrical Gaussian surface of radius r and length L, coaxial with the line.', formula: 'Surface: cylinder r, L' },
    { title: 'Symmetry Argument', description: 'By cylindrical symmetry, E points radially outward and is constant on the curved surface. No flux through end caps.', formula: 'E is constant on this surface by symmetry' },
    { title: 'Flux Integral', description: 'Only the curved surface contributes:', formula: '\u03A6 = E \u00B7 2\u03C0rL' },
    { title: 'Apply Gauss\'s Law', description: 'Set flux equal to \u03BBL/\u03B5\u2080 and solve for E:', formula: 'E = \u03BB / (2\u03C0\u03B5\u2080r)' },
  ],
  plane: [
    { title: 'Charge Distribution', description: 'An infinite plane of charge with surface charge density \u03C3.', formula: 'Q_enc = \u03C3A' },
    { title: 'Gaussian Surface', description: 'Choose a cylindrical "pillbox" of cross-sectional area A straddling the plane.', formula: 'Surface: pillbox, area A' },
    { title: 'Symmetry Argument', description: 'By planar symmetry, E is perpendicular to the plane and equal on both sides. No flux through the curved surface.', formula: 'E is constant on this surface by symmetry' },
    { title: 'Flux Integral', description: 'Both flat faces contribute equally:', formula: '\u03A6 = 2EA' },
    { title: 'Apply Gauss\'s Law', description: 'Set flux equal to \u03C3A/\u03B5\u2080 and solve for E:', formula: 'E = \u03C3 / (2\u03B5\u2080)' },
  ],
};

const SVG_W = 700;
const SVG_H = 360;

export function SymmetricFieldDemo() {
  const [geometry, setGeometry] = useState<Geometry>('sphere');
  const [stepIdx, setStepIdx] = useState(0);

  const steps = STEPS[geometry];
  const step = steps[Math.min(stepIdx, steps.length - 1)];

  const handleGeometry = useCallback((g: Geometry) => {
    setGeometry(g);
    setStepIdx(0);
  }, []);

  const sphereSVG = useMemo(() => {
    const cx = 260;
    const cy = 180;
    const showGaussian = stepIdx >= 1;
    const showArrows = stepIdx >= 3;

    return (
      <g>
        {/* Charge */}
        <circle cx={cx} cy={cy} r={14} fill="#a855f7" stroke="#1e1b4b" strokeWidth={2} />
        <text x={cx} y={cy + 5} textAnchor="middle" fill="white" fontSize={16} fontWeight="bold">+</text>
        <text x={cx} y={cy + 34} textAnchor="middle" fill="#94a3b8" fontSize={11}>Q</text>

        {showGaussian && (
          <>
            <circle cx={cx} cy={cy} r={100} fill="none" stroke="#a855f7" strokeWidth={2} strokeDasharray="6 4" opacity={0.7} />
            <text x={cx + 108} y={cy} fill="#c4b5fd" fontSize={11}>r</text>
            <line x1={cx} y1={cy} x2={cx + 100} y2={cy} stroke="#64748b" strokeWidth={1} strokeDasharray="3 3" />
          </>
        )}

        {showArrows && (
          <>
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i / 12) * 2 * Math.PI;
              const r1 = 105;
              const r2 = 135;
              const x1 = cx + r1 * Math.cos(a);
              const y1 = cy + r1 * Math.sin(a);
              const x2 = cx + r2 * Math.cos(a);
              const y2 = cy + r2 * Math.sin(a);
              return (
                <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#c084fc" strokeWidth={1.5} markerEnd="url(#arrowPurple)" />
              );
            })}
          </>
        )}
      </g>
    );
  }, [stepIdx]);

  const lineSVG = useMemo(() => {
    const cx = 260;
    const showGaussian = stepIdx >= 1;
    const showArrows = stepIdx >= 3;

    return (
      <g>
        {/* Line charge */}
        <line x1={cx} y1={40} x2={cx} y2={320} stroke="#a855f7" strokeWidth={4} />
        <text x={cx + 12} y={50} fill="#c4b5fd" fontSize={11}>{'\u03BB'}</text>

        {showGaussian && (
          <>
            <rect x={cx - 80} y={80} width={160} height={200} rx={4} fill="none" stroke="#a855f7" strokeWidth={2} strokeDasharray="6 4" opacity={0.7} />
            <text x={cx + 88} y={180} fill="#c4b5fd" fontSize={11}>r</text>
            <line x1={cx} y1={180} x2={cx + 80} y2={180} stroke="#64748b" strokeWidth={1} strokeDasharray="3 3" />
            <text x={cx + 88} y={90} fill="#94a3b8" fontSize={11}>L</text>
          </>
        )}

        {showArrows && (
          <>
            {Array.from({ length: 8 }).map((_, i) => {
              const yy = 100 + i * 25;
              return (
                <g key={i}>
                  <line x1={cx + 85} y1={yy} x2={cx + 115} y2={yy} stroke="#c084fc" strokeWidth={1.5} markerEnd="url(#arrowPurple)" />
                  <line x1={cx - 85} y1={yy} x2={cx - 115} y2={yy} stroke="#c084fc" strokeWidth={1.5} markerEnd="url(#arrowPurple)" />
                </g>
              );
            })}
          </>
        )}
      </g>
    );
  }, [stepIdx]);

  const planeSVG = useMemo(() => {
    const cx = 260;
    const showGaussian = stepIdx >= 1;
    const showArrows = stepIdx >= 3;

    return (
      <g>
        {/* Plane charge */}
        <rect x={cx - 4} y={40} width={8} height={280} fill="#a855f7" opacity={0.7} rx={2} />
        <text x={cx + 14} y={50} fill="#c4b5fd" fontSize={11}>{'\u03C3'}</text>

        {showGaussian && (
          <>
            <rect x={cx - 70} y={100} width={140} height={160} rx={4} fill="none" stroke="#a855f7" strokeWidth={2} strokeDasharray="6 4" opacity={0.7} />
            <text x={cx - 76} y={184} fill="#94a3b8" fontSize={11}>A</text>
          </>
        )}

        {showArrows && (
          <>
            {Array.from({ length: 5 }).map((_, i) => {
              const yy = 120 + i * 30;
              return (
                <g key={i}>
                  <line x1={cx + 75} y1={yy} x2={cx + 110} y2={yy} stroke="#c084fc" strokeWidth={1.5} markerEnd="url(#arrowPurple)" />
                  <line x1={cx - 75} y1={yy} x2={cx - 110} y2={yy} stroke="#c084fc" strokeWidth={1.5} markerEnd="url(#arrowPurple)" />
                </g>
              );
            })}
          </>
        )}
      </g>
    );
  }, [stepIdx]);

  const geometryContent = geometry === 'sphere' ? sphereSVG : geometry === 'line' ? lineSVG : planeSVG;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full" style={{ maxWidth: SVG_W, background: '#0a0a1a' }}>
        <defs>
          <marker id="arrowPurple" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#c084fc" />
          </marker>
        </defs>

        {geometryContent}

        {/* Derivation panel */}
        <rect x={420} y={30} width={260} height={300} rx={8} fill="#1e1b4b" opacity={0.5} />
        <text x={440} y={60} fill="#e2e8f0" fontSize={14} fontWeight="bold">
          Step {Math.min(stepIdx, steps.length - 1) + 1}: <SvgMathText>{step.title}</SvgMathText>
        </text>
        {step.description.split('. ').map((sentence, i) => (
          <text key={i} x={440} y={85 + i * 18} fill="#94a3b8" fontSize={11}>
            <SvgMathText>{sentence}</SvgMathText>{i < step.description.split('. ').length - 1 ? '.' : ''}
          </text>
        ))}
        <rect x={435} y={155} width={230} height={36} rx={6} fill="#0a0a1a" opacity={0.6} />
        <text x={550} y={178} textAnchor="middle" fill="#c4b5fd" fontSize={14} fontFamily="monospace" fontWeight="bold">
          <SvgMathText>{step.formula}</SvgMathText>
        </text>

        {stepIdx >= steps.length - 1 && (
          <>
            <rect x={435} y={210} width={230} height={36} rx={6} fill="rgba(168,85,247,0.15)" />
            <text x={550} y={233} textAnchor="middle" fill="#a855f7" fontSize={15} fontFamily="monospace" fontWeight="bold">
              <SvgMathText>{steps[steps.length - 1].formula}</SvgMathText>
            </text>
          </>
        )}
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-foreground/80">Geometry:</span>
          {(['sphere', 'line', 'plane'] as const).map((g) => (
            <ToggleButton
              pressed={geometry === g}
              onPressedChange={() => handleGeometry(g)}
              size="default"
              key={g}
            >
              <MathText>{g}</MathText>
            </ToggleButton>
          ))}
          <div className="flex-1" />
          <ActionButton
            onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
            size="default"
            disabled={stepIdx <= 0}
          >
            Back
          </ActionButton>
          <ActionButton
            primary
            size="default"
            onClick={() => setStepIdx((s) => Math.min(steps.length - 1, s + 1))}
            disabled={stepIdx >= steps.length - 1}
          >
            Next
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Step through the derivation to see how symmetry simplifies Gauss&#39;s law for each geometry. The key insight: when E is constant on the Gaussian surface, the flux integral becomes trivial.
        </p>
      </div>
    </div>
  );
}
