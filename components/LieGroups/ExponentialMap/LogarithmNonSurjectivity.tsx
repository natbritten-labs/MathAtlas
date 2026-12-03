'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

/**
 * Logarithm Non-Surjectivity on SO(3)
 * Click to place a target rotation in the SO(3) ball. Compute log.
 * Near rotation-by-π (boundary), show two candidate logarithm points
 * (antipodal) and the fold seam that glows on the boundary.
 */
export function LogarithmNonSurjectivity() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [targetX, setTargetX] = useState(0.3);
  const [targetY, setTargetY] = useState(-0.2);
  const [targetZ, setTargetZ] = useState(0.1);

  const WIDTH = 550;
  const HEIGHT = 380;
  const ballCX = WIDTH * 0.38;
  const ballCY = HEIGHT * 0.5;
  const ballR = 130;

  // The target point is in the ball of radius π (axis-angle)
  // Compute distance from center = rotation angle
  const rotAngle = Math.sqrt(targetX * targetX + targetY * targetY + targetZ * targetZ) * Math.PI;
  const isNearBoundary = rotAngle > Math.PI * 0.75;
  const isVeryNearPi = rotAngle > Math.PI * 0.9;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // --- SO(3) ball ---
      // Volume rendering
      for (let layer = 25; layer >= 0; layer--) {
        const r = (layer / 25) * ballR;
        const norm = layer / 25;
        const red = Math.floor(30 + norm * 150);
        const green = Math.floor(40 + (1 - norm) * 60);
        const blue = Math.floor(70 + (1 - norm) * 100);
        const alpha = 0.03 + norm * 0.015;
        ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(ballCX, ballCY, r, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Ball outline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ballCX, ballCY, ballR, 0, 2 * Math.PI);
      ctx.stroke();

      // --- The "fold" seam at boundary (rotation by π) ---
      // Glowing ring at the boundary where log is non-unique
      const seamGlow = 0.3 + 0.2 * Math.sin(time * 2);
      for (let k = 0; k < 3; k++) {
        const r = ballR - k * 2;
        ctx.strokeStyle = `rgba(244, 63, 94, ${seamGlow * (1 - k * 0.25)})`;
        ctx.lineWidth = 3 - k;
        ctx.beginPath();
        ctx.arc(ballCX, ballCY, r, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // Shimmer points along boundary seam
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 2 * Math.PI + time * 0.3;
        const sx = ballCX + ballR * Math.cos(a);
        const sy = ballCY + ballR * Math.sin(a);
        const shimmerAlpha = 0.15 + 0.1 * Math.sin(time * 3 + i * 0.8);
        const grd = ctx.createRadialGradient(sx, sy, 0, sx, sy, 8);
        grd.addColorStop(0, `rgba(244, 63, 94, ${shimmerAlpha})`);
        grd.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(sx, sy, 8, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Boundary label
      ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.font = '10px monospace';
      ctx.fillText('θ = π (boundary)', ballCX + ballR + 5, ballCY - 8);
      ctx.fillText('antipodal ≡ same rotation', ballCX + ballR + 5, ballCY + 8);

      // Identity
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(ballCX, ballCY, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.fillText('I', ballCX + 8, ballCY - 5);

      // --- Target rotation point ---
      const tNorm = Math.sqrt(targetX * targetX + targetY * targetY + targetZ * targetZ);
      const tpx = ballCX + targetX * ballR;
      const tpy = ballCY - targetY * ballR;

      // Target glow
      const targetGlowColor = isNearBoundary
        ? `rgba(244, 63, 94, ${0.5 + 0.2 * Math.sin(time * 4)})`
        : 'rgba(96, 165, 250, 0.5)';
      const tGrd = ctx.createRadialGradient(tpx, tpy, 0, tpx, tpy, 18);
      tGrd.addColorStop(0, targetGlowColor);
      tGrd.addColorStop(1, isNearBoundary ? 'rgba(244, 63, 94, 0)' : 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = tGrd;
      ctx.beginPath();
      ctx.arc(tpx, tpy, 18, 0, 2 * Math.PI);
      ctx.fill();

      // Target dot
      ctx.fillStyle = isNearBoundary ? '#f43f5e' : '#60a5fa';
      ctx.beginPath();
      ctx.arc(tpx, tpy, 6, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.font = '11px monospace';
      ctx.fillText('R (target)', tpx + 10, tpy - 8);

      // --- Logarithm result(s) ---
      // log(R) = the algebra element. For the ball, log is just the identity map
      // when |θ| < π. But near π, there are two candidates (antipodal).

      // Primary log (same point — log is identity for axis-angle)

      // Draw the log line from identity to the log point
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(ballCX, ballCY);
      ctx.lineTo(tpx, tpy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Log label
      ctx.fillStyle = 'rgba(74, 222, 128, 0.7)';
      ctx.font = 'italic 12px serif';
      const midLX = (ballCX + tpx) / 2;
      const midLY = (ballCY + tpy) / 2;
      ctx.fillText('log(R)', midLX + 8, midLY - 8);

      if (isNearBoundary && tNorm > 0.01) {
        // --- Near π: show the antipodal candidate ---
        // The antipodal point represents the same rotation (π about -axis = π about axis)
        // but is a different algebra element: (2π - θ) * (-axis/|axis|)
        // In the ball visualization: flip through the boundary
        const antiScale = -(2 * Math.PI / (tNorm * Math.PI) - 1);
        const antiX = targetX * antiScale;
        const antiY = targetY * antiScale;

        const apx = ballCX + antiX * ballR;
        const apy = ballCY - antiY * ballR;

        // Antipodal glow (pulsing more intensely when very near π)
        const antiPulse = isVeryNearPi ? 0.6 + 0.3 * Math.sin(time * 5) : 0.3 + 0.15 * Math.sin(time * 3);
        const aGrd = ctx.createRadialGradient(apx, apy, 0, apx, apy, 16);
        aGrd.addColorStop(0, `rgba(192, 132, 252, ${antiPulse})`);
        aGrd.addColorStop(1, 'rgba(192, 132, 252, 0)');
        ctx.fillStyle = aGrd;
        ctx.beginPath();
        ctx.arc(apx, apy, 16, 0, 2 * Math.PI);
        ctx.fill();

        // Antipodal dot
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(apx, apy, 5, 0, 2 * Math.PI);
        ctx.fill();

        // Line from identity to antipodal
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(ballCX, ballCY);
        ctx.lineTo(apx, apy);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(192, 132, 252, 0.7)';
        ctx.font = 'italic 12px serif';
        ctx.fillText('log\'(R)', apx + 10, apy - 8);

        // Connection between the two candidates (through boundary)
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.15 + 0.1 * Math.sin(time * 2)})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(tpx, tpy);
        ctx.lineTo(apx, apy);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // --- Info panel (right side) ---
      const infoX = WIDTH * 0.65;

      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('Logarithm on SO(3)', infoX, 24);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px sans-serif';
      ctx.fillText('log: SO(3) → so(3)', infoX, 44);
      ctx.fillText('Not always well-defined!', infoX, 60);

      // Rotation info
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText(`Rotation angle:`, infoX, 90);
      ctx.fillStyle = isNearBoundary ? '#f43f5e' : '#60a5fa';
      ctx.fillText(`  θ = ${(rotAngle * 180 / Math.PI).toFixed(1)}° (${rotAngle.toFixed(3)} rad)`, infoX, 108);

      // Distance to boundary
      const distToPi = Math.PI - rotAngle;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText(`Distance to π:`, infoX, 135);
      ctx.fillStyle = distToPi < 0.3 ? '#f43f5e' : 'rgba(255, 255, 255, 0.6)';
      ctx.fillText(`  ${distToPi.toFixed(3)} rad`, infoX, 153);

      // Status
      const statusY = 185;
      if (isVeryNearPi) {
        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('NON-UNIQUE', infoX, statusY);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
        ctx.font = '11px sans-serif';
        ctx.fillText('Two candidate logarithms!', infoX, statusY + 18);
        ctx.fillText('The log map is multivalued', infoX, statusY + 34);
        ctx.fillText('near rotation by π.', infoX, statusY + 50);

        // Draw the two candidates' info
        ctx.fillStyle = 'rgba(74, 222, 128, 0.7)';
        ctx.font = '11px monospace';
        ctx.fillText('log(R):', infoX, statusY + 78);
        ctx.fillText(`  angle = ${(rotAngle * 180 / Math.PI).toFixed(1)}°`, infoX, statusY + 94);

        ctx.fillStyle = 'rgba(192, 132, 252, 0.7)';
        ctx.fillText('log\'(R):', infoX, statusY + 116);
        const antiAngle = 2 * Math.PI - rotAngle;
        ctx.fillText(`  angle = ${(antiAngle * 180 / Math.PI).toFixed(1)}°`, infoX, statusY + 132);
        ctx.fillText('  (opposite axis)', infoX, statusY + 148);
      } else if (isNearBoundary) {
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('APPROACHING π', infoX, statusY);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
        ctx.font = '11px sans-serif';
        ctx.fillText('Log exists but is becoming', infoX, statusY + 18);
        ctx.fillText('ill-conditioned near the', infoX, statusY + 34);
        ctx.fillText('boundary fold.', infoX, statusY + 50);
      } else {
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('UNIQUE LOG', infoX, statusY);
        ctx.fillStyle = 'rgba(74, 222, 128, 0.6)';
        ctx.font = '11px sans-serif';
        ctx.fillText('The logarithm is unique', infoX, statusY + 18);
        ctx.fillText('and well-defined in this', infoX, statusY + 34);
        ctx.fillText('neighborhood of the identity.', infoX, statusY + 50);
      }

      // Radius indicator rings
      const rings = [
        { r: 0.25, label: 'π/4' },
        { r: 0.5, label: 'π/2' },
        { r: 0.75, label: '3π/4' },
      ];
      for (const ring of rings) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 6]);
        ctx.beginPath();
        ctx.arc(ballCX, ballCY, ring.r * ballR, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.font = '8px monospace';
        ctx.fillText(ring.label, ballCX + ring.r * ballR + 3, ballCY - 3);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [targetX, targetY, targetZ, rotAngle, isNearBoundary, isVeryNearPi]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    // Only register clicks within the ball
    const dx = mx - ballCX;
    const dy = my - ballCY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < ballR) {
      // Map click position to the ball coordinates [−1, 1]
      const nx = dx / ballR;
      const ny = -dy / ballR;
      // Clamp so we stay inside the ball
      const norm = Math.sqrt(nx * nx + ny * ny);
      const clampedNorm = Math.min(norm, 0.98);
      const scale = clampedNorm / (norm || 1);
      setTargetX(nx * scale);
      setTargetY(ny * scale);
      // Small z component for 3D feel
      setTargetZ(0.1 * Math.sin(mx * 0.01));
    }
  }, []);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
      />
      <div className="p-3 flex items-center justify-between text-sm">
        <span className="text-gray-400">Click inside the ball to place a target rotation</span>
        <span className={`font-mono text-xs ${isVeryNearPi ? 'text-rose-400' : isNearBoundary ? 'text-amber-400' : 'text-green-400'}`}>
          {isVeryNearPi ? 'Non-unique region' : isNearBoundary ? 'Near boundary' : 'Unique log'}
        </span>
      </div>
    </div>
  );
}
