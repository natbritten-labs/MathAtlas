/** Everyday logarithmic scales: each turns a ratio into a difference. */
export interface LogScale {
  id: 'decibel' | 'ph' | 'magnitude' | 'octave';
  name: string;
  unit: string;
  /** What one scale unit multiplies the quantity by. */
  perUnit: number;
  quantity: string;
  min: number;
  max: number;
  step: number;
  landmarks: readonly { at: number; label: string }[];
}

export const LOG_SCALES: readonly LogScale[] = [
  {
    id: 'decibel',
    name: 'Sound level',
    unit: 'dB',
    perUnit: 10 ** 0.1,
    quantity: 'sound intensity',
    min: 0,
    max: 140,
    step: 1,
    landmarks: [
      { at: 0, label: 'threshold of hearing' },
      { at: 30, label: 'whisper' },
      { at: 60, label: 'conversation' },
      { at: 100, label: 'loud concert' },
      { at: 130, label: 'pain' },
    ],
  },
  {
    id: 'ph',
    name: 'Acidity',
    unit: 'pH',
    perUnit: 0.1,
    quantity: 'hydrogen-ion concentration',
    min: 0,
    max: 14,
    step: 0.1,
    landmarks: [
      { at: 2, label: 'lemon juice' },
      { at: 5, label: 'black coffee' },
      { at: 7, label: 'pure water' },
      { at: 8.1, label: 'sea water' },
      { at: 12.5, label: 'bleach' },
    ],
  },
  {
    id: 'magnitude',
    name: 'Earthquake magnitude',
    unit: 'Mw',
    perUnit: 10 ** 1.5,
    quantity: 'energy released',
    min: 2,
    max: 10,
    step: 0.1,
    landmarks: [
      { at: 3, label: 'often felt' },
      { at: 7, label: 'Haiti 2010' },
      { at: 9.1, label: 'Japan 2011' },
      { at: 9.5, label: 'Chile 1960' },
    ],
  },
  {
    id: 'octave',
    name: 'Musical pitch',
    unit: 'octaves above A1',
    perUnit: 2,
    quantity: 'frequency',
    min: 0,
    max: 7,
    step: 1 / 12,
    landmarks: [
      { at: 0, label: '55 Hz' },
      { at: 2.25, label: 'middle C' },
      { at: 3, label: 'A 440' },
      { at: 6.25, label: 'top of a piano' },
    ],
  },
];

/** How many times more of the quantity there is at `b` than at `a`. */
export const ratioBetween = (scale: LogScale, a: number, b: number) => scale.perUnit ** (b - a);

/** The difference in scale units made by multiplying the quantity by `ratio`. */
export const differenceFor = (scale: LogScale, ratio: number) => Math.log(ratio) / Math.log(scale.perUnit);

/** Concentration of hydrogen ions, mol/L. */
export const hydrogenIons = (pH: number) => 10 ** -pH;

/** Combined level of several sounds: intensities add, decibels do not. */
export const combineDecibels = (levels: readonly number[]) => 10 * Math.log10(levels.reduce((s, l) => s + 10 ** (l / 10), 0));
