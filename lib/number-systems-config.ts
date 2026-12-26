export interface NumberSystemsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const NUMBER_SYSTEMS_PAGES: NumberSystemsPageInfo[] = [
  { slug: 'what-is-a-number', title: 'What Is a Number?', shortTitle: 'What Is a Number?', description: 'Climb a tower of number systems with a wish in hand, find the smallest home of every quadratic equation, and compare two herds without counting', demoCount: 3 },
  { slug: 'writing-numbers-down', title: 'Writing Numbers Down', shortTitle: 'Writing Them Down', description: 'Write any number in six old scripts, calculate in each of them, and read the square root of two off a clay tablet', demoCount: 3 },
  { slug: 'starting-from-one-rule', title: 'Starting from One Rule', shortTitle: 'One Rule', description: 'Draw what comes next as arrows until you have the counting numbers, climb from adding to towers of powers, and make a row of dominoes fall or fail', demoCount: 3 },
  { slug: 'debts-and-directions', title: 'Debts and Directions', shortTitle: 'Debts', description: 'Turn pairs into negative numbers by sliding them along a line, change the rule of signs and see what breaks, and multiply areas that can turn over', demoCount: 3 },
  { slug: 'sharing', title: 'Sharing', shortTitle: 'Sharing', description: 'See every fraction as a line through a grid, type a rule for fractions and have it caught out, and share loaves as the Egyptians did', demoCount: 3 },
  { slug: 'the-holes-in-the-line', title: 'The Holes in the Line', shortTitle: 'Holes in the Line', description: 'Zoom into the number line for two hundred places, cut a real number out of the fractions by hand, and settle the matter of 0.999…', demoCount: 3 },
  { slug: 'digits-and-strange-bases', title: 'Digits in Strange Bases', shortTitle: 'Strange Bases', description: 'Count in base minus two, in the golden ratio and in a complex number, grow a dragon out of digits, and weigh anything with powers of three', demoCount: 3 },
  { slug: 'algebraic-and-transcendental', title: 'Algebraic and Transcendental', shortTitle: 'Algebraic?', description: 'Build exact lengths with ruler and compass, fold a sheet to get a cube root, and see every root of every small equation at once', demoCount: 3 },
  { slug: 'the-square-root-of-minus-one', title: 'The Square Root of Minus One', shortTitle: 'Root of −1', description: 'Choose where i squared goes and see the plane change its nature, multiply by turning and stretching, and try to put the plane in order', demoCount: 3 },
  { slug: 'every-polynomial-has-a-root', title: 'Every Polynomial Has a Root', shortTitle: 'Every Root', description: 'Lead a coefficient round a loop and watch the roots change places, trap a root by winding, and roll a ball over a landscape without false bottoms', demoCount: 3 },
  { slug: 'numbers-that-turn-space', title: 'Numbers That Turn Space', shortTitle: 'Turning Space', description: 'Steer a craft with one number, do two turns in both orders, lose an axis to gimbal lock, and undo a twisted belt', demoCount: 4 },
  { slug: 'the-last-of-the-family', title: 'The Last of the Family', shortTitle: 'Octonions', description: 'Multiply octonions on seven points and seven lines, find where the brackets matter among 343 triples, and see how much of the law survives', demoCount: 3 },
  { slug: 'why-it-stops-at-eight', title: 'Why It Stops at Eight', shortTitle: 'Stops at Eight', description: 'Keep doubling and watch one law go at a time, hunt for two numbers whose product is nothing, and multiply sums of squares', demoCount: 3 },
  { slug: 'clock-numbers-and-finite-worlds', title: 'Clock Numbers and Finite Worlds', shortTitle: 'Finite Worlds', description: 'Find the clocks on which you can always divide, run through every number of a finite complex plane, and draw lines and circles among a few points', demoCount: 3 },
  { slug: 'another-way-to-be-close', title: 'Another Way to Be Close', shortTitle: 'Another Closeness', description: 'Add one to an endless row of nines, hunt for a square root one digit at a time from the wrong end, and measure one distance with every ruler at once', demoCount: 3 },
  { slug: 'infinitely-small', title: 'Infinitely Small', shortTitle: 'Infinitely Small', description: 'Let a number whose square is zero do your calculus, turn, slide and squeeze three planes, and look at infinite numbers through a microscope', demoCount: 3 },
  { slug: 'surreal-numbers', title: 'Surreal Numbers', shortTitle: 'Surreals', description: 'Grow a tree that holds every number, make new numbers out of two sets of old ones, and calculate with infinity minus one', demoCount: 3 },
  { slug: 'numbers-in-a-computer', title: 'What Your Computer Calls a Number', shortTitle: 'In a Computer', description: 'Put floating point under a magnifier, watch rounding lead a calculation to the wrong limit, and design a number format of your own', demoCount: 3 },
];

export function getNumberSystemsPageInfo(slug: string): NumberSystemsPageInfo | undefined {
  return NUMBER_SYSTEMS_PAGES.find((page) => page.slug === slug);
}

export function getPreviousNumberSystemsPage(currentSlug: string): NumberSystemsPageInfo | null {
  const index = NUMBER_SYSTEMS_PAGES.findIndex((page) => page.slug === currentSlug);
  return index > 0 ? NUMBER_SYSTEMS_PAGES[index - 1] : null;
}

export function getNextNumberSystemsPage(currentSlug: string): NumberSystemsPageInfo | null {
  const index = NUMBER_SYSTEMS_PAGES.findIndex((page) => page.slug === currentSlug);
  return index >= 0 && index < NUMBER_SYSTEMS_PAGES.length - 1 ? NUMBER_SYSTEMS_PAGES[index + 1] : null;
}
