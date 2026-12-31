/**
 * Light thrown by a ball of glass. A wide even beam falls on the ball, bends going in and coming out, and
 * is gathered behind it. Everything is worked out ray by ray with Snell’s law and Fresnel’s, for a ball of
 * radius 1 and distances measured from its centre.
 */

/** Where a ray at distance b from the axis leaves the ball, which way it goes then, and the share of its light that gets through */
export function throughBall(b: number, index: number): { along: number; off: number; angle: number; passed: number } {
  const into = Math.asin(b);
  const inside = Math.asin(b / index);
  // Seen from the centre the ray comes in at angle π − into, and leaves 2(into − inside) further round than straight on
  const out = 2 * inside - into;
  const parallel = (Math.cos(inside) - index * Math.cos(into)) / (Math.cos(inside) + index * Math.cos(into));
  const across = (Math.cos(into) - index * Math.cos(inside)) / (Math.cos(into) + index * Math.cos(inside));
  const lost = (parallel ** 2 + across ** 2) / 2;
  return { along: Math.cos(out), off: Math.sin(out), angle: 2 * (into - inside), passed: (1 - lost) ** 2 };
}

/**
 * Brightness of the light that has come through the ball, as a multiple of the open beam. Row j is the plane at distance
 * far · (j + ½)/rows beyond the centre, column i the ring at distance wide · (i + ½)/columns from the axis.
 */
export function lightBehind(index: number, columns: number, rows: number, wide: number, far: number, rays = 6000): Float32Array {
  const out = new Float32Array(columns * rows);
  for (let k = 0; k < rays; k++) {
    // Equal areas of the beam, so that every ray carries the same light
    const { along, off, angle, passed } = throughBall(Math.sqrt((k + 0.5) / rays), index);
    for (let j = 0; j < rows; j++) {
      const r = Math.abs(off - (far * ((j + 0.5) / rows) - along) * Math.tan(angle)) / wide * columns - 0.5;
      const i = Math.floor(r);
      if (i >= 0 && i < columns) out[j * columns + i] += passed * (1 - (r - i));
      if (i + 1 >= 0 && i + 1 < columns) out[j * columns + i + 1] += passed * (i < 0 ? 1 : r - i);
    }
  }
  const cell = wide / columns;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const area = cell * cell * (2 * i + 1);
      out[j * columns + i] /= rays * area;
    }
  }
  return out;
}
