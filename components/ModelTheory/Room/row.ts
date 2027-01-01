/** Space between two ordinary numbers, and how high their lanterns hang */
export const SPACE = 2.05;
export const HEIGHT = 1.75;
const SWING = 1.9;
const WAVE = 0.19;

/** How far along its wave the row is at a number. It follows the numbers at first, and ever more slowly far out. */
const phaseAt = (n: number) => WAVE * (n < 60 ? n : 60 * (1 + Math.log(n / 60)));

/** The row as seen from number `at`, which may lie between two: that place is always at x = 0 and z = 0 */
export function rowFrom(at: number) {
  const phase = phaseAt(Math.max(0, at));
  return {
    first: -Math.floor(at), part: at - Math.floor(at), phase: phase % (2 * Math.PI),
    /** How far to the side the row is, `ahead` lanterns further on */
    side: (ahead: number) => SWING * (Math.sin(phase + WAVE * ahead) - Math.sin(phase)),
  };
}

export const ROW = /* glsl */ `
  uniform vec4 uRow;   // part of a step, number of the first lantern counted from here, phase of the wave, how fast we go in steps per picture
  float side(float ahead) { return ${SWING.toFixed(2)} * (sin(uRow.z + ${WAVE.toFixed(2)} * ahead) - sin(uRow.z)); }
  const float SPACE = ${SPACE.toFixed(3)};
  const float HIGH = ${HEIGHT.toFixed(3)};
`;
