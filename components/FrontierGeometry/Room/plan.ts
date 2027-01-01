/** The plan of the corridor. Its width is 1, and `e` is the distance along an outer wall from the outer corner. */
export const PLAN = {
  /** How far each arm runs */
  long: 8,
  /** Height of the outer walls, and of the inner ones, which are cut low so that we can see over them */
  wall: 0.78,
  low: 0.1,
  thick: 0.07,
  alcove: { from: 2.16, to: 2.84, deep: 0.36 },
  lampHigh: 0.6,
  lampOut: 0.095,
};
/** Where the lamps hang, along each arm */
export const LAMP_PLACES = [0.56, 1.84, 3.04, 4.3, 5.7];
export const LAMPS = 2 * LAMP_PLACES.length;
/** The rooms: the first arm is −1, the second 1. Their numbers are the years of the story. */
export const DOORS = [
  { arm: -1, at: 3.58, number: '1966' },
  { arm: -1, at: 1.2, number: '1968' },
  { arm: 1, at: 1.2, number: '1992' },
  { arm: 1, at: 3.58, number: '2024' },
];
export const DOOR = { wide: 0.4, high: 0.66 };
