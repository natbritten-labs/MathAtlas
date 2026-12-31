/**
 * Where the sprig sits in each of the seventeen patterns, in the order of WALLPAPER_GROUPS. A search outside the site chose
 * these: it covers as much of the wall as it can without hiding birds and flowers, and then puts small plants in the gaps.
 */

/** The share of the wall that belongs to each copy. The sprig is about 2.5 long. */
export const AREA = 2.1;

interface Setting {
  /** x, y and turn */
  place: [number, number, number];
  /** Which small plant, x, y, turn and size */
  ground: [number, number, number, number, number][];
}

export const SETTINGS: Setting[] = [
  { place: [0.43,1.276,0.004], ground: [[2,0.583,1.426,5.245,0.662],[2,0.284,0.873,0.484,0.529],[2,1.586,1.213,6.226,0.529]] },
  { place: [0.312,0.599,-1.573], ground: [[2,0.67,1.105,0.559,0.662]] },
  { place: [1.513,1.508,-0.283], ground: [[2,0.112,0.652,4.474,0.662],[2,1.14,1.101,3.779,0.529],[2,0.067,0.157,5.732,0.473],[2,0.067,0.966,4.867,0.473]] },
  { place: [1.545,0.912,-0.397], ground: [[2,0.022,1.146,3.403,0.529]] },
  { place: [0.314,0.726,-0.368], ground: [[2,-0.069,0.372,4.702,0.489]] },
  { place: [2.109,2.036,0.022], ground: [] },
  { place: [1.999,1.022,3.156], ground: [[3,1.01,0.201,1.381,0.675]] },
  { place: [0.052,1.546,1.465], ground: [] },
  { place: [0.72,3.249,-2.257], ground: [[2,-1.731,2.172,0.894,0.662]] },
  { place: [2.661,1.483,-3.197], ground: [] },
  { place: [1.059,3.312,-0.927], ground: [[3,3.896,0.023,3.384,0.764],[2,1.734,1.914,3.67,0.794]] },
  { place: [2.246,2.88,1.602], ground: [[2,0.023,3.085,3.48,0.662]] },
  { place: [1.179,1.577,2.094], ground: [[2,0.775,0.409,5.708,0.529]] },
  { place: [0.959,3.235,2.096], ground: [[3,2.165,1.108,3.311,0.74],[2,0.191,2.196,5.202,0.634],[2,1.133,1.418,5.934,0.529]] },
  { place: [-0.619,3.316,-3.14], ground: [[3,2.569,0.019,2.544,0.787],[2,3.691,0.019,5.821,0.529]] },
  { place: [2.86,0.472,2.095], ground: [] },
  { place: [1.135,3.665,-3.141], ground: [[3,0.124,0.448,2.798,0.675],[2,-1.315,2.472,2.053,0.662],[2,-0.281,0.837,1.151,0.529],[2,-2.102,4.224,1.83,0.529]] },
];
