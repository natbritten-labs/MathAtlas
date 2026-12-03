'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronRight, RotateCcw, Check } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface ProofStep {
  id: number;
  title: string;
  content: string;
  math?: string;
  insight?: string;
  badgeState: 'intact' | 'warning' | 'cracked' | 'broken';
}

const PROOF_STEPS: ProofStep[] = [
  {
    id: 0,
    title: 'Our Goal',
    content: 'We want to prove that √2 is irrational (cannot be written as a fraction).',
    math: '√2 ≠ a/b for any integers a, b',
    badgeState: 'intact',
  },
  {
    id: 1,
    title: 'The Assumption',
    content: 'Suppose, for contradiction, that √2 IS rational. Then we can write it as a fraction in lowest terms.',
    math: '√2 = a/b where gcd(a,b) = 1',
    insight: 'In lowest terms means a and b share no common factors',
    badgeState: 'intact',
  },
  {
    id: 2,
    title: 'Square Both Sides',
    content: 'Squaring both sides of our equation gives us:',
    math: '2 = a²/b² → a² = 2b²',
    insight: 'This tells us a² is twice some integer',
    badgeState: 'intact',
  },
  {
    id: 3,
    title: 'a² is Even',
    content: 'Since a² = 2b², we know a² is even (it\'s 2 times something).',
    math: 'a² = 2b² is even',
    insight: 'A number is even if it\'s divisible by 2',
    badgeState: 'intact',
  },
  {
    id: 4,
    title: 'Therefore a is Even',
    content: 'If a² is even, then a must also be even. (If a were odd, a² would be odd)',
    math: 'a = 2k for some integer k',
    insight: 'Key lemma: odd × odd = odd, so even² requires even',
    badgeState: 'warning',
  },
  {
    id: 5,
    title: 'Substitute Back',
    content: 'Since a = 2k, we substitute into a² = 2b²:',
    math: '(2k)² = 2b² → 4k² = 2b² → b² = 2k²',
    insight: 'Now we have information about b²!',
    badgeState: 'warning',
  },
  {
    id: 6,
    title: 'b² is Even',
    content: 'Since b² = 2k², we know b² is also even.',
    math: 'b² = 2k² is even',
    badgeState: 'cracked',
  },
  {
    id: 7,
    title: 'Therefore b is Even',
    content: 'By the same logic, if b² is even, then b must be even.',
    math: 'b = 2m for some integer m',
    insight: 'Now both a and b are even...',
    badgeState: 'cracked',
  },
  {
    id: 8,
    title: 'CONTRADICTION!',
    content: 'If both a and b are even, they share a factor of 2. But we said a/b was in LOWEST TERMS!',
    math: 'gcd(a,b) ≥ 2, but we assumed gcd(a,b) = 1',
    insight: 'This is impossible! Our assumption must be wrong.',
    badgeState: 'broken',
  },
  {
    id: 9,
    title: 'Conclusion',
    content: 'Since assuming √2 is rational leads to a contradiction, √2 must be irrational.',
    math: '∴ √2 is irrational ∎',
    badgeState: 'broken',
  },
];

export function Sqrt2IrrationalDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [acknowledged, setAcknowledged] = useState<boolean[]>(new Array(PROOF_STEPS.length).fill(false));

  const currentProofStep = PROOF_STEPS[currentStep];

  // Draw the fraction visualization
  const drawFraction = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2 - 20;

    // Draw √2 =
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 28px system-ui';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('√2  =', centerX - 60, centerY);

    // Draw fraction
    const fracX = centerX + 40;
    const aValue = currentStep >= 4 ? '2k' : 'a';
    const bValue = currentStep >= 7 ? '2m' : 'b';

    // Numerator
    ctx.textAlign = 'center';
    ctx.font = currentStep >= 4 ? 'bold 32px system-ui' : '32px system-ui';
    ctx.fillStyle = currentStep >= 4 ? '#dc2626' : '#1f2937';
    ctx.fillText(aValue, fracX, centerY - 25);

    // Fraction line
    ctx.beginPath();
    ctx.moveTo(fracX - 40, centerY);
    ctx.lineTo(fracX + 40, centerY);
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Denominator
    ctx.font = currentStep >= 7 ? 'bold 32px system-ui' : '32px system-ui';
    ctx.fillStyle = currentStep >= 7 ? '#dc2626' : '#1f2937';
    ctx.fillText(bValue, fracX, centerY + 30);

    // Draw "lowest terms" badge
    const badgeX = centerX + 140;
    const badgeY = centerY;
    const badgeWidth = 120;
    const badgeHeight = 40;

    const badgeState = currentProofStep.badgeState;

    // Badge background
    let badgeBg = '#dcfce7';
    let badgeBorder = '#22c55e';
    let badgeText = '#15803d';

    if (badgeState === 'warning') {
      badgeBg = '#fef3c7';
      badgeBorder = '#f59e0b';
      badgeText = '#b45309';
    } else if (badgeState === 'cracked') {
      badgeBg = '#fee2e2';
      badgeBorder = '#ef4444';
      badgeText = '#b91c1c';
    } else if (badgeState === 'broken') {
      badgeBg = '#fecaca';
      badgeBorder = '#dc2626';
      badgeText = '#7f1d1d';
    }

    // Draw badge with potential crack effect
    ctx.save();

    if (badgeState === 'cracked' || badgeState === 'broken') {
      // Draw with offset for cracked effect
      ctx.translate(badgeX, badgeY);

      // Left half
      ctx.beginPath();
      ctx.rect(-badgeWidth / 2, -badgeHeight / 2, badgeWidth / 2 - 2, badgeHeight);
      ctx.fillStyle = badgeBg;
      ctx.fill();
      ctx.strokeStyle = badgeBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Right half (slightly offset if broken)
      const offset = badgeState === 'broken' ? 4 : 2;
      ctx.beginPath();
      ctx.rect(2 + offset, -badgeHeight / 2 + (badgeState === 'broken' ? 3 : 0), badgeWidth / 2 - 4, badgeHeight);
      ctx.fillStyle = badgeBg;
      ctx.fill();
      ctx.strokeStyle = badgeBorder;
      ctx.stroke();

      // Crack line
      ctx.beginPath();
      ctx.moveTo(0, -badgeHeight / 2);
      ctx.lineTo(-3, -5);
      ctx.lineTo(2, 5);
      ctx.lineTo(-2, badgeHeight / 2);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();

      // Text (split)
      ctx.fillStyle = badgeText;
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      if (badgeState === 'broken') {
        ctx.fillText('LOWEST', badgeX - 25, badgeY - 5);
        ctx.fillText('TERMS', badgeX + 30, badgeY + 8);
        // X mark
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(badgeX - 50, badgeY - 15);
        ctx.lineTo(badgeX + 60, badgeY + 20);
        ctx.moveTo(badgeX + 60, badgeY - 15);
        ctx.lineTo(badgeX - 50, badgeY + 20);
        ctx.stroke();
      } else {
        ctx.fillText('LOWEST', badgeX - 3, badgeY - 5);
        ctx.fillText('TERMS', badgeX + 2, badgeY + 10);
      }
    } else {
      // Normal badge
      ctx.beginPath();
      ctx.roundRect(badgeX - badgeWidth / 2, badgeY - badgeHeight / 2, badgeWidth, badgeHeight, 8);
      ctx.fillStyle = badgeBg;
      ctx.fill();
      ctx.strokeStyle = badgeBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = badgeText;
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('LOWEST', badgeX, badgeY - 5);
      ctx.fillText('TERMS', badgeX, badgeY + 10);

      // Checkmark for intact
      if (badgeState === 'intact') {
        ctx.fillStyle = badgeBorder;
        ctx.font = 'bold 16px system-ui';
        ctx.fillText('✓', badgeX + 45, badgeY);
      } else if (badgeState === 'warning') {
        ctx.fillStyle = badgeBorder;
        ctx.font = 'bold 16px system-ui';
        ctx.fillText('?', badgeX + 45, badgeY);
      }
    }

    // Additional info based on step
    ctx.fillStyle = '#6b7280';
    ctx.font = '14px system-ui';
    ctx.textAlign = 'center';

    if (currentStep >= 4 && currentStep < 7) {
      ctx.fillText('a is even!', centerX + 40, centerY + 70);
    }
    if (currentStep >= 7 && currentStep < 9) {
      ctx.fillText('Both a and b are even!', centerX + 40, centerY + 70);
    }
    if (currentStep >= 9) {
      ctx.fillText('√2 cannot be a fraction!', centerX + 40, centerY + 70);
    }
  }, [currentStep, currentProofStep.badgeState]);

  useEffect(() => {
    drawFraction();
  }, [drawFraction]);

  const handleNext = () => {
    if (currentStep < PROOF_STEPS.length - 1) {
      setAcknowledged((prev) => {
        const newAck = [...prev];
        newAck[currentStep] = true;
        return newAck;
      });
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setAcknowledged(new Array(PROOF_STEPS.length).fill(false));
  };

  const isComplete = currentStep === PROOF_STEPS.length - 1 && acknowledged[currentStep - 1];

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        The √2 Irrationality Proof
      </h3>
      <p className="text-muted-foreground mb-4">
        This classic proof shows that √2 cannot be written as a fraction. Watch the &quot;lowest
        terms&quot; badge as we progress!
      </p>

      {/* Progress indicator */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm text-muted-foreground mb-1">
          <span>Step {currentStep + 1} of {PROOF_STEPS.length}</span>
          <span>{currentProofStep.title}</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-rose-500 transition-all duration-300"
            style={{ width: `${((currentStep + 1) / PROOF_STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Canvas visualization */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border mb-4">
        <canvas ref={canvasRef} width={450} height={160} className="w-full" />
      </div>

      {/* Current step content */}
      <div
        className={`p-4 rounded-lg border mb-4 ${
          currentProofStep.badgeState === 'broken'
            ? 'bg-red-50 dark:bg-red-950 border-red-300 dark:border-red-800'
            : currentProofStep.badgeState === 'cracked'
              ? 'bg-orange-50 dark:bg-orange-950 border-orange-300 dark:border-orange-800'
              : 'bg-blue-50 dark:bg-blue-950 border-blue-300 dark:border-blue-800'
        }`}
      >
        <h4
          className={`font-bold mb-2 ${
            currentProofStep.badgeState === 'broken'
              ? 'text-red-800 dark:text-red-200'
              : currentProofStep.badgeState === 'cracked'
                ? 'text-orange-800 dark:text-orange-200'
                : 'text-blue-800 dark:text-blue-200'
          }`}
        >
          {currentProofStep.title}
        </h4>
        <p
          className={`mb-2 ${
            currentProofStep.badgeState === 'broken'
              ? 'text-red-700 dark:text-red-300'
              : currentProofStep.badgeState === 'cracked'
                ? 'text-orange-700 dark:text-orange-300'
                : 'text-blue-700 dark:text-blue-300'
          }`}
        >
          {currentProofStep.content}
        </p>
        {currentProofStep.math && (
          <div className="font-mono text-lg bg-card p-2 rounded text-center border border-border">
            {currentProofStep.math}
          </div>
        )}
        {currentProofStep.insight && (
          <p className="mt-2 text-sm italic text-muted-foreground">
            {currentProofStep.insight}
          </p>
        )}
      </div>

      {/* Controls */}
      <div className="flex gap-2">
        {currentStep < PROOF_STEPS.length - 1 ? (
          <ActionButton primary tone="rose" size="default" onClick={handleNext} className="gap-2">
            <span>I understand, continue</span>
            <ChevronRight className="w-4 h-4" />
          </ActionButton>
        ) : (
          <ActionButton
            primary
            tone="emerald"
            size="default"
            onClick={() => {
              setAcknowledged((prev) => {
                const newAck = [...prev];
                newAck[currentStep] = true;
                return newAck;
              });
            }}
            disabled={acknowledged[currentStep]}
            className="gap-2"
          >
            <Check className="w-4 h-4" />
            <span>{acknowledged[currentStep] ? 'Proof Complete!' : 'Got it!'}</span>
          </ActionButton>
        )}

        <ActionButton onClick={handleReset} size="default" className="gap-2">
          <RotateCcw className="w-4 h-4" />
          <span>Start Over</span>
        </ActionButton>
      </div>

      {/* Step indicators */}
      <div className="mt-4 flex flex-wrap gap-1">
        {PROOF_STEPS.map((step, index) => (
          <button
            key={step.id}
            onClick={() => setCurrentStep(index)}
            className={`w-8 h-8 rounded-full text-xs font-medium transition-colors ${
              index === currentStep
                ? 'bg-rose-600 text-white'
                : index < currentStep
                  ? 'bg-rose-200 dark:bg-rose-800 text-rose-800 dark:text-rose-200'
                  : 'bg-muted text-muted-foreground'
            }`}
          >
            {index + 1}
          </button>
        ))}
      </div>

      {/* Key insight */}
      {isComplete && (
        <div className="mt-4 p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-semibold text-green-800 dark:text-green-200 mb-1">
            Proof Complete!
          </h4>
          <p className="text-sm text-green-700 dark:text-green-300">
            The &quot;lowest terms&quot; assumption was broken by showing both numerator and
            denominator must be even. This contradiction proves √2 is irrational. This proof has
            been celebrated for over 2000 years!
          </p>
        </div>
      )}
    </div>
  );
}
