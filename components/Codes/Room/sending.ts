import { MARS, MARS_WIDTH } from '@/lib/codes/mars';
import { FLASHES, flash, receivePhotograph, type Way } from '@/lib/codes/photograph';
import { BARE, CODED, FIRST_NOISE } from './words';

export const DOTS = MARS.length;
/** Seconds a flash is on its way */
export const FLIGHT = 2.8;
/** Seconds the last stretch takes, for a flash that is drawn only as it comes down */
export const FALL = 0.9;
/** Flashes drawn at once */
export const ROOM = 8192;
/** One lamp in this many has its flashes drawn as they come down. All the others are sent and read unseen. */
const SEEN = 9;
/** And one in this many while the whole coded picture comes down, or they would hide it */
const SEEN_SWEEPING = 25;
/** Seconds between the flashes of a falling thread */
const BEAD = 0.026;
const WAYS: Way[] = ['plain', 'repeat', 'code'];
/** Rows sent in a second: the bare picture, the coded one, and the resting rate */
const [QUICK, STEADY, REST] = [12.5, 7.2, 1.3];

/**
 * Sends the photograph again and again, a dot at a time. A lamp changes only when the last of its
 * flashes has landed, and then shows what those flashes are read as.
 */
export function createSending(calm: boolean) {
  const reception = receivePhotograph(20);
  /** Four numbers for each flash drawn: when it lands, on which lamp, which kind and way, and its luck */
  const air = new Float32Array(ROOM * 4).fill(-1e6);
  const grey = new Int16Array(DOTS).fill(-1); // −1: nothing has reached this lamp yet
  const wrong: Record<Way, number> = { plain: 0, repeat: 0, code: 0 };
  const bad: Record<Way, Uint8Array> = { plain: new Uint8Array(DOTS), repeat: new Uint8Array(DOTS), code: new Uint8Array(DOTS) };
  const ways = new Array<Way>(DOTS).fill('plain');
  let landing: { dot: number; way: Way; at: number }[] = [];
  let slot = 0;
  let [dot, part, owed] = [0, 0, 0];
  let way: Way = calm ? 'code' : 'plain';
  let noise = FIRST_NOISE;
  let single = false; // the very first flash goes alone
  let opening = !calm;
  let last = -1e6;
  const landed: number[] = []; // since the last look
  let watched = -1;

  const look = (i: number) => {
    for (const w of WAYS) {
      const g = reception.grey(i, w, noise);
      const b = g === MARS[i] ? 0 : 1;
      wrong[w] += b - bad[w][i];
      bad[w][i] = b;
      if (w === ways[i] && grey[i] >= 0) grey[i] = g;
    }
  };
  const put = (at: number, i: number, kind: number, luck: number) => {
    air.set([at, i, kind, luck], slot * 4);
    slot = (slot + 1) % ROOM;
  };
  const SWEPT = CODED + DOTS / MARS_WIDTH / STEADY;
  const sweeping = (at: number) => opening && at > CODED && at < SWEPT;
  const emit = (at: number) => {
    if (!part) reception.send(dot);
    last = at;
    if (opening && at < BARE) put(at + FLIGHT, dot, flash(MARS[dot], way, part), reception.luck(dot, part));
    if (++part === FLASHES[way]) {
      // Threads are spread over the row, and not in columns
      if (!(opening && at < BARE) && (dot * 5 + Math.floor(dot / MARS_WIDTH) * 4) % (sweeping(at) ? SEEN_SWEEPING : SEEN) === 0) {
        for (let j = 0; j < part; j++) put(at + FLIGHT - (part - 1 - j) * BEAD, dot, flash(MARS[dot], way, j) + 2, reception.luck(dot, j));
      }
      landing.push({ dot, way, at: at + FLIGHT });
      part = 0;
      dot = (dot + 1) % DOTS;
    }
  };
  const restart = () => { dot = part = owed = 0; };
  const pace = (now: number) => {
    // Once the coded picture has been sent, it is sent again at leisure
    if (!opening || now > SWEPT) return REST * MARS_WIDTH * FLASHES[way];
    if (now < 3.6) return 0;
    if (now < BARE) return Math.min(330, 5 * Math.exp((now - 3.6) * 0.72));
    if (now < CODED) return dot * FLASHES.plain + part >= DOTS * FLASHES.plain - 1 ? 0 : QUICK * MARS_WIDTH * FLASHES.plain;
    return STEADY * MARS_WIDTH * FLASHES.code;
  };

  if (calm) {
    grey.fill(0);
    ways.fill('code');
  }
  for (let i = 0; i < DOTS; i++) look(i);

  return {
    air, grey, wrong,
    get slot() { return slot; },
    get way() { return way; },
    get noise() { return noise; },
    /** The lamp last followed, until fresh flashes reach it */
    get watched() { return watched; },
    /** Lamps set since this was last emptied */
    landed,
    /** When the last flash left */
    get last() { return last; },
    /** Flashes sent in a second */
    pace,
    /** Send what is due between two moments, and land what has arrived */
    step(before: number, now: number) {
      if (opening && !single && now > 2.1) { single = true; emit(now); }
      if (opening && before < CODED && now >= CODED) { restart(); way = 'code'; }
      const due = pace(now) * (now - before);
      owed += due;
      const n = Math.floor(owed);
      owed -= n;
      for (let k = 0; k < n; k++) {
        // The bare picture is sent once, and then the air is quiet for a moment
        if (opening && way === 'plain' && dot === 0 && part === 0 && now > BARE) break;
        emit(before + ((k + 1) / n) * (now - before));
      }
      let k = 0;
      while (k < landing.length && landing[k].at <= now) {
        const l = landing[k++];
        ways[l.dot] = l.way;
        reception.arrive(l.dot);
        if (l.dot === watched) watched = -1;
        grey[l.dot] = 0;
        landed.push(l.dot);
        look(l.dot);
      }
      if (k) landing = landing.slice(k);
    },
    /** The opening is over: every lamp shows the coded picture */
    settle() {
      if (!opening) return;
      opening = false;
      if (way !== 'code' || grey.includes(-1) || ways.includes('plain')) this.choose('code');
    },
    choose(next: Way) {
      way = next;
      landing = [];
      air.fill(-1e6);
      ways.fill(next);
      grey.fill(0);
      restart();
      for (let i = 0; i < DOTS; i++) look(i);
    },
    setNoise(p: number) {
      noise = p;
      for (let i = 0; i < DOTS; i++) look(i);
    },
    /** Follow one lamp: its flashes as they last arrived, and what they were read as */
    follow(i: number) {
      watched = i;
      return { received: reception.received(i, way, noise), grey: reception.grey(i, way, noise) };
    },
    /** Send the flashes a lamp already has once more, slowly, to be watched. Nothing changes when they land. */
    replay(i: number, now: number, gap: number) {
      for (let j = 0; j < FLASHES[way]; j++) put(now + j * gap + FLIGHT, i, flash(MARS[i], way, j) + 4, reception.had(i, j));
    },
  };
}
