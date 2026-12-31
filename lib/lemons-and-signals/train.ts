/**
 * The peacock’s train of the module’s opening picture: where its eyes go, and
 * what colour each part of an eye sends back.
 *
 * Where: seen face on, an eye at distance r and angle φ is put at a point of a
 * triangular lattice in the plane of (φ, ln r). Going out by one rank multiplies
 * the distance by a fixed amount and moves the eyes over by half a place, so the
 * eyes lie on two mirrored families of logarithmic spirals. Turning (φ, ln r)
 * into a place in the fan keeps angles, so the pattern is the same triangle
 * everywhere, and an eye in proportion to its distance never touches the next.
 * Real trains also have staggered rows and between about 150 and 170 eyes; that
 * the growth from rank to rank is exactly even is a simplification.
 */
export const RANKS = 8;
const PLACES = 21;                       // in every other rank, with one fewer between
const HALF_FAN = (103 * Math.PI) / 180;
/** Angle between neighbours of a rank */
export const PITCH = (2 * HALF_FAN) / (PLACES - 1);
const RANK_STEP = Math.exp((PITCH * Math.sqrt(3)) / 2);
/** Height unit of an eye, as a part of its distance from the middle. Its closed vane is within 0.72 of this. */
const EYE = 0.58 * PITCH;
export const VANE = 0.72;

export interface Feather {
  kind: 'eye' | 'fishtail' | 'scale';
  /** from straight up, clockwise as you face the bird */
  angle: number;
  /** from the middle of the fan to the eye; the outermost eyes are at 1 */
  reach: number;
  size: number;
  /** 0 for the outermost, and counting inwards */
  rank: number;
}

const rank = (k: number, kind: Feather['kind'], scale = 1): Feather[] => {
  const places = PLACES - (Math.abs(k) % 2);
  const reach = RANK_STEP ** -k;
  return Array.from({ length: places }, (_, i) => ({ kind, angle: (i - (places - 1) / 2) * PITCH, reach, size: EYE * reach * scale, rank: k }));
};

/** The long feathers, from the back of the fan to the front: the fishtails that frame it, then rank after rank of eyes */
export function longFeathers(): Feather[] {
  const rim = [...rank(-1, 'fishtail'), ...rank(0, 'fishtail').slice(1, -1)].map((f) => ({ ...f, reach: f.rank === 0 ? 1.085 : 1.12, size: EYE * 1.12 }));
  return [...rim, ...Array.from({ length: RANKS }, (_, k) => rank(k, 'eye')).flat()];
}

/** The golden scales of the back, which carry the same spirals on to the middle */
export function backScales(ranks = 10): Feather[] {
  return Array.from({ length: ranks }, (_, k) => rank(RANKS + k, 'scale')).flat();
}

// ---- colour

/**
 * Under the surface of a feather’s finest branches lie rows of melanin rods, a
 * hundred and some nanometres apart. Light sent back by one layer and by the
 * next adds up when the extra way, inside the feather, is one wavelength. For
 * layers `spacing` apart with mean refractive index N that is
 *
 *   λ = spacing · (√(N² − sin² in) + √(N² − sin² out)),
 *
 * which is the Bragg–Snell law when light leaves at the angle it came in. It
 * treats the lattice of rods as flat layers with one mean index. N is a round
 * figure, chosen so that the spacings measured by Zi and others in 2003 give
 * the colours they belong to.
 */
export const MEAN_INDEX = 1.7;

/** The wavelength sent back most strongly, in nanometres, for sines of the angles in air */
export function peakWavelength(spacing: number, sinIn: number, sinOut: number): number {
  const n2 = MEAN_INDEX ** 2;
  return spacing * (Math.sqrt(n2 - sinIn ** 2) + Math.sqrt(n2 - sinOut ** 2));
}

/** How wide a band comes back with it. Brown parts have fewer layers of rods, and so a wider band. */
export const bandwidth = (spacing: number) => 38 + 50 * Math.min(1, Math.max(0, (spacing - 162) / 24));

const lobe = (x: number, peak: number, below: number, above: number) => Math.exp(-0.5 * ((x - peak) / (x < peak ? below : above)) ** 2);
/** The CIE 1931 colour matching functions, in the fit of Wyman, Sloan and Shirley (2013) */
export function matching(nm: number): [number, number, number] {
  return [
    1.056 * lobe(nm, 599.8, 37.9, 31.0) + 0.362 * lobe(nm, 442.0, 16.0, 26.7) - 0.065 * lobe(nm, 501.1, 20.4, 26.2),
    0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1),
    1.217 * lobe(nm, 437.0, 11.8, 36.0) + 0.681 * lobe(nm, 459.0, 26.0, 13.8),
  ];
}

/** A band of light round `peak` as linear sRGB. Screens cannot show the purest colours, so what falls below 0 is cut off. */
export function bandColour(peak: number, width: number): [number, number, number] {
  let [x, y, z] = [0, 0, 0];
  for (let nm = 380; nm <= 720; nm += 5) {
    const s = Math.exp(-0.5 * ((nm - peak) / width) ** 2);
    const m = matching(nm);
    x += s * m[0]; y += s * m[1]; z += s * m[2];
  }
  const rgb = [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z];
  // The same light in every band, so that the eye alone decides which looks bright
  return rgb.map((c) => Math.max(0, (c * 5) / (width * 2.5066))) as [number, number, number];
}

/** An oval part of an eye, in units of the eye’s size: middle, half width and half height */
export interface Zone { name: string; y: number; w: number; h: number; spacing: number; light: number }

/** From the edge of the closed eye inwards. The heart has a notch where the shaft comes in. */
export const ZONES: Zone[] = [
  { name: 'violet edge', y: 0, w: 0.61, h: 0.71, spacing: 130, light: 0.13 },
  { name: 'gold-green ring', y: 0.005, w: 0.585, h: 0.683, spacing: 161, light: 0.62 },
  { name: 'bronze ring', y: 0.012, w: 0.5, h: 0.585, spacing: 189, light: 0.58 },
  { name: 'turquoise ring', y: -0.05, w: 0.33, h: 0.345, spacing: 146, light: 1.5 },
  { name: 'dark heart', y: -0.085, w: 0.215, h: 0.2, spacing: 131, light: 0.11 },
];
export const NOTCH = { deep: 0.62, wide: 0.42 };

/** What lies at a place in an eye, whose tip points up */
export function zoneAt(x: number, y: number): Zone | null {
  let found: Zone | null = null;
  for (const [i, z] of ZONES.entries()) {
    const [u, v] = [x / z.w, (y - z.y) / z.h];
    let edge = 1;
    if (i === ZONES.length - 1) edge -= NOTCH.deep * Math.exp(-((Math.atan2(u, -v) / NOTCH.wide) ** 2));
    if (Math.hypot(u, v) < edge) found = z;
  }
  return found;
}
