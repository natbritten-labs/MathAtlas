import { STARS, halfDay, midnightDay, OBLIQUITY } from '@/lib/geometry/astrolabe';

/** When each part of the opening begins, in seconds */
export const TIMES = { globe: 7.5, lines: 15.5, circles: 23.5, brass: 30.5, turn: 37.5, over: 46 };

export const INVITE = 'Turn the brass, and the sky turns with it. Tap a star for its name and its height above the horizon.';

export const OPENING: [number, string][] = [
  [0.8, 'Night, looking south-east over the sea. The stars drift slowly westwards, all together, as if they were fixed to one great globe.'],
  [TIMES.globe, 'Here is that globe from outside, with the horizon, the equator, and the path on which the Sun goes round in a year.'],
  [TIMES.lines, 'From its lowest point, the south pole of the sky, draw a straight line to each star. Where it crosses this flat plane, set the star down.'],
  [TIMES.circles, 'A circle on the globe lands as a perfect circle, unless it passes through that lowest point. Watch the Sun’s path and the horizon.'],
  [TIMES.brass, 'Cut the drawing in brass, and it is an astrolabe. The plate holds the horizon. In the lacework above it, the tips of 31 leaves mark bright stars.'],
  [TIMES.turn, 'Turn the lacework, and the stars rise and set over the plate as they do in the sky. Here comes Sirius, up from the sea.'],
  [TIMES.over, INVITE],
];

/** Half a sentence on a name, where there is something to tell */
const NAMES: Record<string, string> = {
  Sirius: 'the brightest star of the night sky',
  Arcturus: 'Greek for the guardian of the bear',
  Vega: 'from Arabic, the swooping eagle',
  Altair: 'from Arabic, the flying eagle',
  Capella: 'Latin for the little she-goat',
  Rigel: 'from Arabic, the foot of the giant Orion',
  Procyon: 'Greek for before the dog',
  Aldebaran: 'from Arabic, the follower',
  Spica: 'Latin for an ear of grain',
  Antares: 'Greek for the rival of Mars',
  Fomalhaut: 'from Arabic, the mouth of the fish',
  Deneb: 'from Arabic, the tail of the bird',
  Regulus: 'Latin for the little king',
  Denebola: 'from Arabic, the tail of the lion',
  Algol: 'from Arabic, the head of the ghoul',
  Betelgeuse: 'the red star on the shoulder of Orion',
  Rasalhague: 'from Arabic, the head of the serpent bearer',
  Enif: 'from Arabic, the nose of the winged horse',
  Polaris: 'which stands almost still at the pole',
};

const degrees = (n: number) => `${Math.abs(Math.round(n))}°`;

export function tellStar(index: number, high: number, latitude: number): string {
  const { name, dec } = STARS[index];
  const about = NAMES[name] ? `${name}, ${NAMES[name]}` : name;
  if (Math.abs(high) < 0.5) return `${about}. It is on the horizon now${dec < -OBLIQUITY ? '' : ', and its place on the brass touches the horizon line'}.`;
  if (high > 0) {
    const place = dec < -OBLIQUITY
      ? '. It lies too far south to have a place on the brass.'
      : ', the height of the bright circle on the plate.';
    return `${about}. It stands ${degrees(high)} above the horizon${place}`;
  }
  const never = halfDay(dec, latitude) === null;
  return `${about}. ${never ? `At this latitude it never rises.` : `It is ${degrees(high)} below the horizon now. Turn the brass until it rises.`}`;
}

/** What a tap on the plain brass tells, one after the other */
export const FACTS = [
  'On the plate are circles of equal height, drawn round the point overhead. The outermost is the horizon.',
  'The idea of this projection is Greek. It is often credited to Hipparchus, and Ptolemy wrote about it in the second century.',
  'Astrolabes were developed above all in the Islamic world, from the eighth and ninth centuries on, and later spread through Europe.',
  'Measure how high one star stands, and turn its place on the brass to that circle. With the date, the brass then gives the hour of the night.',
  'The ring inside the lacework is the Sun’s path through the year, in twelve parts with Latin names. It touches both tropics.',
];

/** Without the number, so that the line stays still while the slider moves */
export const LATITUDE = 'The pole of the sky stands as many degrees high as your latitude. Each latitude needs its own plate, so many astrolabes came with several.';

export const GLOBE = 'The globe again, with the brass inside it. Every thread runs from a star, through its place on the brass, to the south pole of the sky.';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function midnight(turn: number): string {
  const d = new Date(Date.UTC(2027, 0, 1 + midnightDay(turn)));
  return `The midnight sky of about ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
