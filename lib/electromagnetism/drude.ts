/**
 * A metal as a pinball table: electrons fly between round ions in two dimensions, pushed by a
 * steady field, and leave each collision in a random direction with a fresh thermal speed (Drude,
 * 1900). Scaled units: ion spacing 1, thermal speed 1 at temperature 1, mass and charge 1.
 */

export interface Metal {
  nx: number;
  ny: number;
  /** Target radius of each ion: grows with temperature, larger still for a foreign atom. */
  radius: Float32Array;
  foreign: Uint8Array;
  /** x, y, vx, vy of every electron. */
  e: Float32Array;
  temperature: number;
  random: () => number;
  /** Net distance travelled along x by all the electrons, for the current. */
  carried: number;
  collisions: number;
}

const RADIUS = 0.12;
const FOREIGN = 0.3;

function gauss(r: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
}

export function makeMetal(nx: number, ny: number, electrons: number, temperature: number, impurity: number, random: () => number): Metal {
  const m: Metal = { nx, ny, radius: new Float32Array(nx * ny), foreign: new Uint8Array(nx * ny), e: new Float32Array(4 * electrons), temperature, random, carried: 0, collisions: 0 };
  for (let k = 0; k < nx * ny; k++) m.foreign[k] = random() < impurity ? 1 : 0;
  setTemperature(m, temperature);
  for (let i = 0; i < electrons; i++) {
    m.e[4 * i] = random() * nx;
    m.e[4 * i + 1] = Math.floor(random() * ny);
    m.e[4 * i + 2] = gauss(random);
    m.e[4 * i + 3] = gauss(random);
  }
  return m;
}

export function setTemperature(m: Metal, temperature: number): void {
  m.temperature = temperature;
  // A vibrating ion is a wider target: in a flat world its width takes the place of its area.
  for (let k = 0; k < m.radius.length; k++) m.radius[k] = m.foreign[k] ? FOREIGN : RADIUS * temperature;
}

export function stepMetal(m: Metal, field: number, dt: number): void {
  const { nx, ny, e, radius, random } = m;
  for (let i = 0; i < e.length; i += 4) {
    e[i + 2] += field * dt;
    const x = e[i] + e[i + 2] * dt;
    let y = e[i + 1] + e[i + 3] * dt;
    y = ((y % ny) + ny) % ny;
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    const k = (((cy % ny) + ny) % ny) * nx + (((cx % nx) + nx) % nx);
    const dx = x - cx - 0.5;
    const dy = y - cy - 0.5;
    if (dx * dx + dy * dy < radius[k] ** 2 && dx * e[i + 2] + dy * e[i + 3] < 0) {
      // Out in a random direction on the near side, with a new thermal speed.
      const a = Math.atan2(dy, dx) + (random() - 0.5) * Math.PI;
      const v = Math.hypot(gauss(random), gauss(random));
      e[i + 2] = v * Math.cos(a);
      e[i + 3] = v * Math.sin(a);
      m.collisions++;
    }
    m.carried += x - e[i];
    e[i] = ((x % nx) + nx) % nx;
    e[i + 1] = y;
  }
}
