/**
 * Error-Correcting Codes Module Configuration
 *
 * How a message survives being damaged: add structure, so that every damaged version is still closest to
 * one real message. The module runs from repetition and check digits through Hamming, distance, linear
 * codes, checksums and finite fields to Reed–Solomon, a complete QR code, compact discs, spacecraft, the
 * Shannon limit, iterative decoding, storage, quantum codes and puzzles that are codes in disguise.
 */
import type { LessonInfo } from './lesson-navigation';

export const ERROR_CORRECTING_CODES_PAGES: LessonInfo[] = [
  {
    slug: 'messages-that-heal',
    title: 'Messages That Heal',
    shortTitle: 'Messages That Heal',
    description: 'Send a picture through a noisy line with and without protection, see what saying it three times costs, and find eight bits that do what repeating yourself cannot',
    demoCount: 3,
  },
  {
    slug: 'check-digits',
    title: 'Check Digits',
    shortTitle: 'Check Digits',
    description: 'The last digit of a book number, a card number or a bank account catches slips of the pen. Try every wrong digit and every swap on each scheme, then design your own',
    demoCount: 3,
  },
  {
    slug: 'parity-and-hamming',
    title: 'Parity and Hamming’s Idea',
    shortTitle: 'Parity and Hamming',
    description: 'Find a flipped bit from two failed checks, arrange overlapping circles so no two bits look alike, and watch eight spare bits guard a computer’s memory',
    demoCount: 3,
  },
  {
    slug: 'distance',
    title: 'Keeping Words Apart',
    shortTitle: 'Distance',
    description: 'Codewords must be hard to mistake for each other. Pack them yourself, choose between correcting and refusing, and search for the codes that waste nothing',
    demoCount: 3,
  },
  {
    slug: 'linear-codes',
    title: 'Linear Codes',
    shortTitle: 'Linear Codes',
    description: 'A few rows of bits generate a whole code. Build one, learn its damage by experiment, and predict how often an error slips past from nothing but a count of weights',
    demoCount: 3,
  },
  {
    slug: 'checksums',
    title: 'Checksums',
    shortTitle: 'Checksums',
    description: 'Long division with no carrying guards every network packet. Work one through, hunt for the bursts it misses, and forge a message that passes',
    demoCount: 3,
  },
  {
    slug: 'clock-arithmetic-for-bytes',
    title: 'Clock Arithmetic for Bytes',
    shortTitle: 'Arithmetic for Bytes',
    description: 'Ordinary clocks cannot divide by every number. Build a world of 4, 16 or 256 numbers where you always can, and calculate in the one QR codes use',
    demoCount: 3,
  },
  {
    slug: 'reed-solomon',
    title: 'Reed–Solomon Codes',
    shortTitle: 'Reed–Solomon',
    description: 'Any few points fix a curve, so spare points can outvote bad ones. Drag points, damage a message, open the decoder, and see how often it is confidently wrong',
    demoCount: 4,
  },
  {
    slug: 'inside-a-qr-code',
    title: 'Inside a QR Code',
    shortTitle: 'Inside a QR Code',
    description: 'Take a working QR code apart, scribble on it while a real decoder repairs each block, cut a hole for a logo, and see why eight different masks are tried',
    demoCount: 4,
  },
  {
    slug: 'discs-and-bursts',
    title: 'Discs and Bursts',
    shortTitle: 'Discs and Bursts',
    description: 'A scratch destroys thousands of bits in a row. Shuffle them so the damage lands thinly, run the compact disc’s own code, and drill a hole through the music',
    demoCount: 3,
  },
  {
    slug: 'talking-to-spacecraft',
    title: 'Talking to Spacecraft',
    shortTitle: 'Spacecraft',
    description: 'Receive a Mariner 9 picture of Mars through noise, decode it with a fast transform, follow a Viterbi decoder’s paths, and measure what each code is worth',
    demoCount: 4,
  },
  {
    slug: 'the-shannon-limit',
    title: 'The Shannon Limit',
    shortTitle: 'The Shannon Limit',
    description: 'In 1948 Shannon found how far codes can go, without saying how. Plot real codes against the wall, try random ones, and see why they were no use in practice',
    demoCount: 3,
  },
  {
    slug: 'codes-that-listen-to-each-other',
    title: 'Codes That Listen to Each Other',
    shortTitle: 'Iterative Codes',
    description: 'Bits and checks pass opinions around a graph until they agree. Step through the message passing, pit two turbo decoders against noise, and split a channel in two',
    demoCount: 4,
  },
  {
    slug: 'storing-the-worlds-data',
    title: 'Storing the World’s Data',
    shortTitle: 'Storage',
    description: 'Disks fail every day in a large data centre. Lose some and rebuild them, compare what each scheme reads to repair itself, and fill a bucket from a fountain of data',
    demoCount: 3,
  },
  {
    slug: 'protecting-a-qubit',
    title: 'Protecting a Qubit',
    shortTitle: 'Qubits',
    description: 'A quantum state cannot be copied or looked at, yet it can be repaired. Run the three-qubit and nine-qubit codes, decode a surface code, and measure its threshold',
    demoCount: 4,
  },
  {
    slug: 'codes-and-other-maths',
    title: 'Codes in Disguise',
    shortTitle: 'Codes in Disguise',
    description: 'The same codes win a guessing game about hats, find one bad sample with a handful of tests, and explain when a sudoku has only one answer',
    demoCount: 4,
  },
];
