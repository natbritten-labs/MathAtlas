/**
 * Real Analysis - Visualization Utilities
 * Canvas drawing functions for sequences and limits
 */

import { PlotBounds, CanvasDimensions, AxisConfig, ColorScheme, SequenceTerm } from './types';

// ============================================
// Default Color Schemes
// ============================================

const LIGHT_COLOR_SCHEME: ColorScheme = {
  primary: '#10b981', // emerald-500
  primaryDark: '#059669', // emerald-600
  primaryLight: '#d1fae5', // emerald-100
  epsilonBand: 'rgba(16, 185, 129, 0.2)', // Transparent emerald
  withinEpsilon: '#22c55e', // green-500
  outsideEpsilon: '#f97316', // orange-500
  nMarker: '#dc2626', // red-600
  gridLines: '#e5e7eb', // gray-200
  axis: '#374151', // gray-700
  text: '#1f2937', // gray-800
  background: '#ffffff', // white
};

const DARK_COLOR_SCHEME: ColorScheme = {
  primary: '#34d399', // emerald-400
  primaryDark: '#10b981', // emerald-500
  primaryLight: '#064e3b', // emerald-900
  epsilonBand: 'rgba(52, 211, 153, 0.2)', // Transparent emerald
  withinEpsilon: '#4ade80', // green-400
  outsideEpsilon: '#fb923c', // orange-400
  nMarker: '#f87171', // red-400
  gridLines: '#374151', // gray-700
  axis: '#d1d5db', // gray-300
  text: '#f3f4f6', // gray-100
  background: '#1f2937', // gray-800
};

// ============================================
// Coordinate Transformations
// ============================================

/**
 * Convert value coordinates to pixel coordinates
 */
export function valueToPixel(
  n: number,
  value: number,
  bounds: PlotBounds,
  canvas: CanvasDimensions,
  padding: { left: number; right: number; top: number; bottom: number } = {
    left: 50,
    right: 20,
    top: 20,
    bottom: 40,
  }
): { x: number; y: number } {
  const plotWidth = canvas.width - padding.left - padding.right;
  const plotHeight = canvas.height - padding.top - padding.bottom;

  const x = padding.left + ((n - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotWidth;
  const y = padding.top + ((bounds.yMax - value) / (bounds.yMax - bounds.yMin)) * plotHeight;

  return { x, y };
}

// ============================================
// Drawing Functions
// ============================================

/**
 * Clear the canvas with background color
 */
export function clearCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: CanvasDimensions,
  backgroundColor: string = '#ffffff'
): void {
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

/**
 * Draw axes and grid
 */
export function drawAxes(
  ctx: CanvasRenderingContext2D,
  bounds: PlotBounds,
  canvas: CanvasDimensions,
  config: AxisConfig = {},
  colors: ColorScheme = LIGHT_COLOR_SCHEME
): void {
  const {
    showGrid = true,
    gridSpacing = 10,
    tickSize = 5,
    labelFont = '11px sans-serif',
  } = config;

  const padding = { left: 50, right: 20, top: 20, bottom: 40 };

  // Draw grid
  if (showGrid) {
    ctx.strokeStyle = colors.gridLines;
    ctx.lineWidth = 1;

    // Vertical grid lines (for x/n values)
    const xStep = Math.ceil((bounds.xMax - bounds.xMin) / gridSpacing);
    for (let n = Math.ceil(bounds.xMin); n <= bounds.xMax; n += Math.max(1, Math.floor(xStep / 10))) {
      const { x } = valueToPixel(n, 0, bounds, canvas, padding);
      if (x >= padding.left && x <= canvas.width - padding.right) {
        ctx.beginPath();
        ctx.moveTo(x, padding.top);
        ctx.lineTo(x, canvas.height - padding.bottom);
        ctx.stroke();
      }
    }

    // Horizontal grid lines (for y values)
    const yRange = bounds.yMax - bounds.yMin;
    const yStep = Math.pow(10, Math.floor(Math.log10(yRange))) / 2;
    for (let y = Math.ceil(bounds.yMin / yStep) * yStep; y <= bounds.yMax; y += yStep) {
      const { y: py } = valueToPixel(1, y, bounds, canvas, padding);
      if (py >= padding.top && py <= canvas.height - padding.bottom) {
        ctx.beginPath();
        ctx.moveTo(padding.left, py);
        ctx.lineTo(canvas.width - padding.right, py);
        ctx.stroke();
      }
    }
  }

  // Draw main axes
  ctx.strokeStyle = colors.axis;
  ctx.lineWidth = 2;

  // X-axis
  const xAxisY = Math.min(
    Math.max(padding.top, valueToPixel(1, 0, bounds, canvas, padding).y),
    canvas.height - padding.bottom
  );
  ctx.beginPath();
  ctx.moveTo(padding.left, xAxisY);
  ctx.lineTo(canvas.width - padding.right, xAxisY);
  ctx.stroke();

  // Y-axis
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, canvas.height - padding.bottom);
  ctx.stroke();

  // Draw axis labels
  ctx.fillStyle = colors.text;
  ctx.font = labelFont;
  ctx.textAlign = 'center';

  // X-axis labels
  const xLabelStep = Math.max(1, Math.ceil((bounds.xMax - bounds.xMin) / 10));
  for (let n = Math.ceil(bounds.xMin); n <= bounds.xMax; n += xLabelStep) {
    const { x } = valueToPixel(n, 0, bounds, canvas, padding);
    if (x >= padding.left && x <= canvas.width - padding.right) {
      ctx.fillText(n.toString(), x, canvas.height - padding.bottom + 15);

      // Tick mark
      ctx.beginPath();
      ctx.moveTo(x, canvas.height - padding.bottom);
      ctx.lineTo(x, canvas.height - padding.bottom + tickSize);
      ctx.stroke();
    }
  }

  // Y-axis labels
  ctx.textAlign = 'right';
  const yRange = bounds.yMax - bounds.yMin;
  const yLabelStep = Math.pow(10, Math.floor(Math.log10(yRange)));
  for (let y = Math.ceil(bounds.yMin / yLabelStep) * yLabelStep; y <= bounds.yMax; y += yLabelStep) {
    const { y: py } = valueToPixel(1, y, bounds, canvas, padding);
    if (py >= padding.top && py <= canvas.height - padding.bottom) {
      const label = Math.abs(y) < 0.001 ? '0' : y.toFixed(Math.max(0, -Math.floor(Math.log10(yLabelStep))));
      ctx.fillText(label, padding.left - 8, py + 4);

      // Tick mark
      ctx.beginPath();
      ctx.moveTo(padding.left - tickSize, py);
      ctx.lineTo(padding.left, py);
      ctx.stroke();
    }
  }

  // Axis labels
  ctx.fillStyle = colors.text;
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('n', canvas.width - padding.right + 15, xAxisY + 4);
  ctx.fillText('aₙ', padding.left, padding.top - 8);
}

/**
 * Draw epsilon band around limit
 */
export function drawEpsilonBand(
  ctx: CanvasRenderingContext2D,
  epsilon: number,
  limit: number,
  bounds: PlotBounds,
  canvas: CanvasDimensions,
  colors: ColorScheme = LIGHT_COLOR_SCHEME
): void {
  const padding = { left: 50, right: 20, top: 20, bottom: 40 };

  const upperBound = limit + epsilon;
  const lowerBound = limit - epsilon;

  const { y: upperY } = valueToPixel(1, upperBound, bounds, canvas, padding);
  const { y: lowerY } = valueToPixel(1, lowerBound, bounds, canvas, padding);

  // Fill the epsilon band
  ctx.fillStyle = colors.epsilonBand;
  ctx.fillRect(
    padding.left,
    Math.max(padding.top, upperY),
    canvas.width - padding.left - padding.right,
    Math.min(canvas.height - padding.bottom, lowerY) - Math.max(padding.top, upperY)
  );

  // Draw limit line
  const { y: limitY } = valueToPixel(1, limit, bounds, canvas, padding);
  ctx.strokeStyle = colors.primary;
  ctx.lineWidth = 2;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(padding.left, limitY);
  ctx.lineTo(canvas.width - padding.right, limitY);
  ctx.stroke();

  // Draw epsilon boundaries
  ctx.strokeStyle = colors.primary;
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 5]);

  // Upper bound (L + ε)
  if (upperY >= padding.top) {
    ctx.beginPath();
    ctx.moveTo(padding.left, upperY);
    ctx.lineTo(canvas.width - padding.right, upperY);
    ctx.stroke();
  }

  // Lower bound (L - ε)
  if (lowerY <= canvas.height - padding.bottom) {
    ctx.beginPath();
    ctx.moveTo(padding.left, lowerY);
    ctx.lineTo(canvas.width - padding.right, lowerY);
    ctx.stroke();
  }

  ctx.setLineDash([]);
}

/**
 * Draw N marker (vertical line)
 */
export function drawNMarker(
  ctx: CanvasRenderingContext2D,
  N: number,
  bounds: PlotBounds,
  canvas: CanvasDimensions,
  colors: ColorScheme = LIGHT_COLOR_SCHEME
): void {
  const padding = { left: 50, right: 20, top: 20, bottom: 40 };
  const { x } = valueToPixel(N, 0, bounds, canvas, padding);

  ctx.strokeStyle = colors.nMarker;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 4]);

  ctx.beginPath();
  ctx.moveTo(x, padding.top);
  ctx.lineTo(x, canvas.height - padding.bottom);
  ctx.stroke();

  ctx.setLineDash([]);

  // Label
  ctx.fillStyle = colors.nMarker;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`N = ${N}`, x, padding.top - 5);
}

/**
 * Draw sequence points
 */
export function drawSequencePoints(
  ctx: CanvasRenderingContext2D,
  terms: SequenceTerm[],
  bounds: PlotBounds,
  canvas: CanvasDimensions,
  options: {
    limit?: number;
    epsilon?: number;
    N?: number;
    pointRadius?: number;
    showConnections?: boolean;
    highlightIndex?: number;
  } = {},
  colors: ColorScheme = LIGHT_COLOR_SCHEME
): void {
  const {
    limit,
    epsilon,
    N,
    pointRadius = 4,
    showConnections = false,
    highlightIndex,
  } = options;

  const padding = { left: 50, right: 20, top: 20, bottom: 40 };

  // Draw connection lines if enabled
  if (showConnections && terms.length > 1) {
    ctx.strokeStyle = `${colors.primary}60`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const first = valueToPixel(terms[0].n, terms[0].value, bounds, canvas, padding);
    ctx.moveTo(first.x, first.y);

    for (let i = 1; i < terms.length; i++) {
      const pos = valueToPixel(terms[i].n, terms[i].value, bounds, canvas, padding);
      ctx.lineTo(pos.x, pos.y);
    }
    ctx.stroke();
  }

  // Draw points
  for (const term of terms) {
    const { x, y } = valueToPixel(term.n, term.value, bounds, canvas, padding);

    // Skip if outside canvas
    if (x < padding.left || x > canvas.width - padding.right) continue;
    if (y < padding.top || y > canvas.height - padding.bottom) continue;

    // Determine color based on epsilon-N
    let pointColor = colors.primary;
    if (limit !== undefined && epsilon !== undefined) {
      const isWithin = Math.abs(term.value - limit) < epsilon;
      if (N !== undefined && term.n > N) {
        pointColor = isWithin ? colors.withinEpsilon : colors.outsideEpsilon;
      } else {
        pointColor = isWithin ? colors.withinEpsilon : colors.outsideEpsilon;
      }
    }

    // Highlight specific index
    const radius = term.n === highlightIndex ? pointRadius * 1.5 : pointRadius;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = pointColor;
    ctx.fill();

    // Add border to highlighted point
    if (term.n === highlightIndex) {
      ctx.strokeStyle = colors.text;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

/**
 * Draw an interval (for Bolzano-Weierstrass bisection)
 */
export function drawInterval(
  ctx: CanvasRenderingContext2D,
  interval: { min: number; max: number },
  bounds: PlotBounds,
  canvas: CanvasDimensions,
  colors: ColorScheme = LIGHT_COLOR_SCHEME,
  alpha: number = 0.3
): void {
  const padding = { left: 50, right: 20, top: 20, bottom: 40 };

  const { y: upperY } = valueToPixel(1, interval.max, bounds, canvas, padding);
  const { y: lowerY } = valueToPixel(1, interval.min, bounds, canvas, padding);

  // Fill interval
  ctx.fillStyle = `${colors.primary}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;
  ctx.fillRect(
    padding.left,
    Math.max(padding.top, upperY),
    canvas.width - padding.left - padding.right,
    Math.min(canvas.height - padding.bottom, lowerY) - Math.max(padding.top, upperY)
  );

  // Draw boundary lines
  ctx.strokeStyle = colors.primaryDark;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(padding.left, upperY);
  ctx.lineTo(canvas.width - padding.right, upperY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(padding.left, lowerY);
  ctx.lineTo(canvas.width - padding.right, lowerY);
  ctx.stroke();
}

/**
 * Draw midpoint line (for bisection)
 */
export function drawMidpointLine(
  ctx: CanvasRenderingContext2D,
  midpoint: number,
  bounds: PlotBounds,
  canvas: CanvasDimensions,
  colors: ColorScheme = LIGHT_COLOR_SCHEME
): void {
  const padding = { left: 50, right: 20, top: 20, bottom: 40 };
  const { y } = valueToPixel(1, midpoint, bounds, canvas, padding);

  ctx.strokeStyle = colors.nMarker;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);

  ctx.beginPath();
  ctx.moveTo(padding.left, y);
  ctx.lineTo(canvas.width - padding.right, y);
  ctx.stroke();

  ctx.setLineDash([]);
}

/**
 * Get appropriate color scheme based on dark mode
 */
export function getColorScheme(isDarkMode: boolean): ColorScheme {
  return isDarkMode ? DARK_COLOR_SCHEME : LIGHT_COLOR_SCHEME;
}
