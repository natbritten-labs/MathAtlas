/**
 * Mapping pointer positions onto a canvas.
 *
 * A canvas has two sizes: its drawing size (the `width` and `height`
 * attributes, or the logical size a demo draws in) and its displayed size,
 * which CSS sets (`w-full`, `max-width`, grid columns). `clientX - rect.left`
 * is in displayed CSS pixels, so using it directly as a drawing coordinate is
 * only right when the two sizes happen to match. Clicks then land in the
 * wrong place as soon as the canvas is stretched or shrunk.
 */

export interface CanvasPoint {
  x: number;
  y: number;
}

/**
 * Map a pointer's client coordinates to the canvas's drawing coordinates.
 *
 * By default the drawing space is the backing store (`canvas.width` and
 * `canvas.height`), which is right for any canvas drawn without a context
 * transform. A demo that sizes its backing store by `devicePixelRatio` and
 * then calls `ctx.scale(dpr, dpr)` draws in logical units instead: pass that
 * logical width and height so the result lands in the space the demo draws in.
 *
 * Assumes the canvas has no CSS border or padding, so its bounding box is its
 * drawing area.
 */
export function getCanvasPoint(
  event: { clientX: number; clientY: number },
  canvas: HTMLCanvasElement,
  drawingWidth: number = canvas.width,
  drawingHeight: number = canvas.height,
): CanvasPoint {
  const rect = canvas.getBoundingClientRect();
  const offsetX = event.clientX - rect.left;
  const offsetY = event.clientY - rect.top;
  // A canvas that is not laid out (display: none) has an empty box; fall back
  // to unscaled coordinates rather than dividing by zero.
  return {
    x: rect.width > 0 ? (offsetX * drawingWidth) / rect.width : offsetX,
    y: rect.height > 0 ? (offsetY * drawingHeight) / rect.height : offsetY,
  };
}
