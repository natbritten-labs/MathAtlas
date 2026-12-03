'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type PresetPath = 'contractible' | 'single' | 'double';

const PRESETS: Record<PresetPath, { label: string; angles: number[]; description: string }> = {
  contractible: {
    label: 'Contractible loop',
    angles: [0, 0.3, 0.5, 0.3, 0],
    description: 'A small back-and-forth arc that does not wind around the circle',
  },
  single: {
    label: 'Single generator',
    angles: (() => {
      const pts: number[] = [];
      for (let i = 0; i <= 40; i++) pts.push((i / 40) * Math.PI * 2);
      return pts;
    })(),
    description: 'Goes around the circle once — generator of pi_1(S^1) = Z',
  },
  double: {
    label: 'Double loop',
    angles: (() => {
      const pts: number[] = [];
      for (let i = 0; i <= 80; i++) pts.push((i / 80) * Math.PI * 4);
      return pts;
    })(),
    description: 'Goes around twice — represents 2 in pi_1(S^1) = Z',
  },
};

/**
 * Demo: Path Lifting Visualizer
 * Interactive path lifting demo with dual viewports.
 * Bottom: base space (circle). Top: covering space (helix).
 * User clicks to place waypoints or uses presets.
 */
export function PathLiftingVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pathAngles, setPathAngles] = useState<number[]>([]);
  const [liftResult, setLiftResult] = useState<string | null>(null);
  const [liftIsLoop, setLiftIsLoop] = useState<boolean | null>(null);
  const [activePreset, setActivePreset] = useState<PresetPath | null>(null);
  const [, setAnimIdx] = useState(0);
  const animRef = useRef<number>(0);
  const isAnimatingRef = useRef(false);

  const W = 500;
  const H = 450;
  const baseCx = W / 2;
  const baseY = H * 0.78;
  const circleR = 70;
  const helixBaseY = H * 0.45;
  const helixHeight = 160;

  const angleToBase = useCallback((angle: number) => ({
    x: baseCx + circleR * Math.cos(angle - Math.PI / 2),
    y: baseY + circleR * Math.sin(angle - Math.PI / 2) * 0.35,
  }), []);

  const angleToHelix = useCallback((cumAngle: number) => {
    const winding = cumAngle / (Math.PI * 2);
    return {
      x: baseCx + circleR * Math.cos(cumAngle - Math.PI / 2),
      y: helixBaseY - winding * (helixHeight / 4) + circleR * Math.sin(cumAngle - Math.PI / 2) * 0.35,
    };
  }, []);

  const computeWindingNumber = useCallback((angles: number[]) => {
    if (angles.length < 2) return 0;
    let totalWinding = 0;
    for (let i = 1; i < angles.length; i++) {
      totalWinding += angles[i] - angles[i - 1];
    }
    return totalWinding / (Math.PI * 2);
  }, []);

  const loadPreset = useCallback((key: PresetPath) => {
    setActivePreset(key);
    const preset = PRESETS[key];
    setPathAngles([]);
    setLiftResult(null);
    setLiftIsLoop(null);
    isAnimatingRef.current = true;
    setAnimIdx(0);

    let idx = 0;
    const step = () => {
      if (idx <= preset.angles.length) {
        setPathAngles(preset.angles.slice(0, idx));
        setAnimIdx(idx);
        idx++;
        animRef.current = requestAnimationFrame(() => setTimeout(step, 30));
      } else {
        isAnimatingRef.current = false;
        const winding = Math.round(computeWindingNumber(preset.angles) * 100) / 100;
        const isLoop = Math.abs(winding) < 0.01;
        setLiftIsLoop(isLoop);
        if (isLoop) {
          setLiftResult('Loop lifts to loop \u2713');
        } else {
          setLiftResult(`Ends on different sheet! (winding = ${Math.round(winding)})`);
        }
      }
    };
    step();
  }, [computeWindingNumber]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isAnimatingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    // Check if click is near the base circle
    const dx = mx - baseCx;
    const dy = (my - baseY) / 0.35;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < circleR + 30 && dist > circleR - 30 && my > H * 0.55) {
      const clickAngle = Math.atan2(dy, dx) + Math.PI / 2;
      const normalizedAngle = clickAngle < 0 ? clickAngle + Math.PI * 2 : clickAngle;

      setPathAngles((prev) => {
        // Calculate cumulative angle (track winding)
        if (prev.length === 0) return [normalizedAngle];
        const lastAngle = prev[prev.length - 1];
        let diff = normalizedAngle - (lastAngle % (Math.PI * 2));
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        const newCumAngle = lastAngle + diff;

        const newAngles = [...prev, newCumAngle];
        // Check winding
        const winding = Math.round(computeWindingNumber(newAngles) * 100) / 100;
        const startAngle = newAngles[0] % (Math.PI * 2);
        const endAngle = newCumAngle % (Math.PI * 2);
        const angleDiff = Math.abs(startAngle - endAngle);
        const isLoop = angleDiff < 0.3 && Math.abs(winding) < 0.1 && newAngles.length > 3;

        if (isLoop) {
          setLiftIsLoop(true);
          setLiftResult('Loop lifts to loop \u2713');
        } else if (newAngles.length > 3 && Math.abs(winding) >= 0.8) {
          setLiftIsLoop(false);
          setLiftResult(`Ends on different sheet! (winding \u2248 ${Math.round(winding)})`);
        } else {
          setLiftResult(null);
          setLiftIsLoop(null);
        }
        return newAngles;
      });
      setActivePreset(null);
    }
  }, [computeWindingNumber]);

  const reset = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    isAnimatingRef.current = false;
    setPathAngles([]);
    setLiftResult(null);
    setLiftIsLoop(null);
    setActivePreset(null);
  }, []);

  // Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);

    // Background
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(255, 241, 242, 0.3)');
    grad.addColorStop(1, 'rgba(252, 231, 243, 0.3)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Separator line
    ctx.beginPath();
    ctx.moveTo(30, H * 0.6);
    ctx.lineTo(W - 30, H * 0.6);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.15)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#9f1239';
    ctx.textAlign = 'center';
    ctx.fillText('Covering space (helix \u211D)', baseCx, 18);
    ctx.fillText('Base space S\u00B9', baseCx, baseY + circleR + 30);

    // Draw base circle
    ctx.beginPath();
    ctx.ellipse(baseCx, baseY, circleR, circleR * 0.35, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Base point marker
    const bp = angleToBase(0);
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#881337';
    ctx.fill();
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#881337';
    ctx.textAlign = 'left';
    ctx.fillText('x\u2080', bp.x + 8, bp.y + 4);

    // Draw helix (covering)
    ctx.beginPath();
    const helixSteps = 200;
    const helixTurns = 3;
    for (let i = 0; i <= helixSteps; i++) {
      const t = i / helixSteps;
      const angle = t * helixTurns * Math.PI * 2;
      const pt = angleToHelix(angle);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw path on base
    if (pathAngles.length > 1) {
      ctx.beginPath();
      for (let i = 0; i < pathAngles.length; i++) {
        const baseAngle = pathAngles[i] % (Math.PI * 2);
        const pt = angleToBase(baseAngle);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Start point on base path
      const startBase = angleToBase(pathAngles[0] % (Math.PI * 2));
      ctx.beginPath();
      ctx.arc(startBase.x, startBase.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#f43f5e';
      ctx.fill();

      // End point on base path
      const endBase = angleToBase(pathAngles[pathAngles.length - 1] % (Math.PI * 2));
      ctx.beginPath();
      ctx.arc(endBase.x, endBase.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#be123c';
      ctx.fill();
    }

    // Path waypoints on base
    for (const angle of pathAngles) {
      const baseAngle = angle % (Math.PI * 2);
      const pt = angleToBase(baseAngle);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
      ctx.fill();
    }

    // Draw lifted path on helix
    if (pathAngles.length > 1) {
      // Glowing thread
      ctx.save();
      ctx.shadowColor = 'rgba(244, 63, 94, 0.6)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      for (let i = 0; i < pathAngles.length; i++) {
        const cumAngle = pathAngles[i];
        const pt = angleToHelix(cumAngle);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // Outer glow layer
      ctx.beginPath();
      for (let i = 0; i < pathAngles.length; i++) {
        const cumAngle = pathAngles[i];
        const pt = angleToHelix(cumAngle);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.3)';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Start point on helix
      const startH = angleToHelix(pathAngles[0]);
      ctx.beginPath();
      ctx.arc(startH.x, startH.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#f43f5e';
      ctx.fill();

      // End point on helix
      const endH = angleToHelix(pathAngles[pathAngles.length - 1]);
      ctx.beginPath();
      ctx.arc(endH.x, endH.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#be123c';
      ctx.fill();
    }

    // Click hint
    if (pathAngles.length === 0) {
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(159, 18, 57, 0.5)';
      ctx.textAlign = 'center';
      ctx.fillText('Click on the base circle to add path points', baseCx, baseY - circleR - 10);
    }
  }, [pathAngles, angleToBase, angleToHelix]);

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <div className="bg-card rounded-xl shadow-lg border border-rose-100 dark:border-rose-900/30 overflow-hidden">
      {/* Controls */}
      <div className="p-4 border-b border-rose-100 dark:border-rose-800/30">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">Presets:</span>
          {(Object.keys(PRESETS) as PresetPath[]).map((key) => (
            <ToggleButton
              pressed={activePreset === key}
              onPressedChange={() => loadPreset(key)}
              size="default"
              key={key}
            >
              <MathText>{PRESETS[key].label}</MathText>
            </ToggleButton>
          ))}
          <ActionButton onClick={reset} title="Reset" className="ml-auto">
            <RotateCcw className="w-4 h-4" />
          </ActionButton>
        </div>
        {activePreset && (
          <p className="text-xs text-muted-foreground mt-2"><MathText>{PRESETS[activePreset].description}</MathText></p>
        )}
      </div>

      {/* Result indicator */}
      {liftResult && (
        <div className={`px-4 py-2 text-sm font-medium ${
          liftIsLoop
            ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
            : 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300'
        }`}>
          <MathText>{liftResult}</MathText>
        </div>
      )}

      {/* Canvas */}
      <div className="flex justify-center p-4 bg-gradient-to-b from-rose-50/50 to-pink-50/50 dark:from-rose-950/30 dark:to-pink-950/30">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onClick={handleCanvasClick}
          className="rounded-lg cursor-crosshair"
          style={{ maxWidth: '100%', height: 'auto' }}
        />
      </div>
    </div>
  );
}
