export interface PartialDifferentialEquationsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES: PartialDifferentialEquationsPageInfo[] = [
  { slug: 'laws-about-neighbours', title: 'Laws About Neighbours', shortTitle: 'Neighbours', description: 'Draw one shape and hand it to four laws at once, see what a point can know about its neighbours, and read a hidden law out of a film', demoCount: 3 },
  { slug: 'heat', title: 'Heat', shortTitle: 'Heat', description: 'Paint heat, ice, walls and copper on a plate, try to un-blur a message, and cook an egg so that yolk and white come out right together', demoCount: 3 },
  { slug: 'the-smoothing-machine', title: 'The Smoothing Machine', shortTitle: 'Smoothing', description: 'Build any start out of bells, ask how far warmth has got after a millionth of a second, and try to beat the maximum principle', demoCount: 3 },
  { slug: 'waves-on-a-string', title: 'Waves on a String', shortTitle: 'Strings', description: 'Split any pluck into two travelling halves, find out who can know what, and hide a joint so well that no wave notices it', demoCount: 3 },
  { slug: 'the-shape-of-a-drum', title: 'The Shape of a Drum', shortTitle: 'Drums', description: 'Draw a drum of any shape, strike it and hear it. Then meet two different drums that sound the same, and hear the area of one', demoCount: 3 },
  { slug: 'ripples-and-dimensions', title: 'Ripples and Dimensions', shortTitle: 'Ripples', description: 'Build walls and lenses in a wave tank, clap in one, two and three dimensions, and play a splash backwards until it stands again', demoCount: 3 },
  { slug: 'laplace-and-equilibrium', title: 'Laplace and Equilibrium', shortTitle: 'Equilibrium', description: 'Bend a wire and watch the sheet inside it settle, pull a sheet over obstacles, and paste a picture so that no seam shows', demoCount: 3 },
  { slug: 'random-walkers-solve-it', title: 'Random Walkers Solve It', shortTitle: 'Walkers', description: 'Let wanderers who know no calculus solve Laplace’s equation, escape from a maze by chance, and work in fifty dimensions', demoCount: 3 },
  { slug: 'point-sources', title: 'Point Sources', shortTitle: 'Point Sources', description: 'Replace walls by mirror images, swap a source with a listener, and find a gas leak from a few sensors', demoCount: 3 },
  { slug: 'three-families', title: 'Three Families', shortTitle: 'Three Families', description: 'Turn one equation from heat-like to wave-like and poke it, give each kind too much or too little to go on, and fly through the sound barrier', demoCount: 3 },
  { slug: 'separating-variables', title: 'Separating Variables', shortTitle: 'Separating', description: 'Heat a box one sine at a time, mix two notes of a square drum until its still lines come apart, and ring a ball', demoCount: 3 },
  { slug: 'traffic-and-shocks', title: 'Traffic Jams and Shocks', shortTitle: 'Traffic', description: 'Draw a road full of cars and see a jam form out of nothing, stop it at a red light, and rule out solutions no driver would follow', demoCount: 3 },
  { slug: 'solitons', title: 'Solitons', shortTitle: 'Solitons', description: 'Send a tall wave through a short one, break any hump into the solitons inside it, and twist a row of pendulums', demoCount: 3 },
  { slug: 'patterns-from-nothing', title: 'Patterns from Nothing', shortTitle: 'Patterns', description: 'Grow leopard spots out of nothing, put a coat on an animal, stretch the skin while it forms, and explore a map of living patterns', demoCount: 4 },
  { slug: 'fires-fronts-and-pulses', title: 'Fires, Fronts and Pulses', shortTitle: 'Fronts', description: 'Light a fire and time its front, break a wave into a spiral, and send a pulse down a nerve', demoCount: 3 },
  { slug: 'teaching-a-computer', title: 'Teaching a Computer', shortTitle: 'Computers', description: 'Step too far and watch a solver explode, build a mesh by hand, and type an equation of your own', demoCount: 3 },
  { slug: 'when-solutions-are-not-smooth', title: 'When Solutions Are Not Smooth', shortTitle: 'Not Smooth', description: 'Open a corner until the slope at its tip is endless, try to beat the least energy, and paint a material made of two', demoCount: 3 },
  { slug: 'does-a-solution-exist', title: 'Does a Solution Exist?', shortTitle: 'Existence', description: 'Tip a heap between dying out and blowing up, meet an equation with no solution at all, and visit the wider family', demoCount: 3 },
];

export function getPartialDifferentialEquationsPageInfo(slug: string): PartialDifferentialEquationsPageInfo | undefined {
  return PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES.find((page) => page.slug === slug);
}

export function getPreviousPartialDifferentialEquationsPage(currentSlug: string): PartialDifferentialEquationsPageInfo | null {
  const index = PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES.findIndex((page) => page.slug === currentSlug);
  return index > 0 ? PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES[index - 1] : null;
}

export function getNextPartialDifferentialEquationsPage(currentSlug: string): PartialDifferentialEquationsPageInfo | null {
  const index = PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES.findIndex((page) => page.slug === currentSlug);
  return index >= 0 && index < PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES.length - 1 ? PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES[index + 1] : null;
}
