/** Example programs in the toy language, shared by the compiler demos. */
export interface Preset {
  id: string;
  label: string;
  source: string;
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'precedence',
    label: 'Precedence',
    source: 'x = 1 + 2 * 3;\ny = (1 + 2) * 3;\nprint(x - y);',
  },
  {
    id: 'sum',
    label: 'Sum 1 to 10',
    source: 'total = 0;\ni = 1;\nwhile (i <= 10) {\n  total = total + i;\n  i = i + 1;\n}\nprint(total);',
  },
  {
    id: 'collatz',
    label: 'Collatz steps',
    source: 'n = 27;\nsteps = 0;\nwhile (n != 1) {\n  if (n & 1) {\n    n = 3 * n + 1;\n  } else {\n    n = n >> 1;\n  }\n  steps = steps + 1;\n}\nprint(steps);',
  },
  {
    id: 'constants',
    label: 'Constants',
    source: 'seconds = 60 * 60 * 24;\nweek = seconds * 7;\nprint(week);\nprint(week - (100 + 20));',
  },
  {
    id: 'fib',
    label: 'Fibonacci',
    source: 'a = 0;\nb = 1;\ni = 0;\nwhile (i < 20) {\n  t = a + b;\n  a = b;\n  b = t;\n  i = i + 1;\n}\nprint(a);',
  },
];

export const presetById = (id: string) => PRESETS.find((p) => p.id === id) ?? PRESETS[0];
