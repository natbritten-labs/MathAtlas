/**
 * Whom each source credited with the problem. The facts are from Table 3.1 and chapter 3 of Alexander Soifer,
 * The Mathematical Coloring Book (Springer, 2009); the wording is ours apart from the short quotations.
 */
export interface Credit {
  year: number;
  source: string;
  names: readonly string[];
  said: string;
}
export const CREDITS: readonly Credit[] = [
  { year: 1960, source: 'Gardner', names: ['L. Moser'], said: 'he writes that the problem came from Leo Moser. He never claimed it for himself.' },
  { year: 1961, source: 'Hadwiger', names: ['Nelson'], said: 'he thanks Victor Klee for the information that the problem is Nelson’s and the bounds are Isbell’s. Few readers seem to have noticed.' },
  { year: 1961, source: 'Erdős', names: [], said: '“I cannot trace the origin of this problem.”' },
  { year: 1967, source: 'Croft', names: ['Erdős'], said: '“A long standing open problem of Erdős.”' },
  { year: 1973, source: 'Woodall', names: ['Gardner'], said: 'he credits Martin Gardner, whose column was the first place it had been printed.' },
  { year: 1976, source: 'Simmons', names: ['Erdős', 'Harary', 'Tutte'], said: 'he names the three authors of a 1965 paper on a related subject.' },
  { year: 1980, source: 'Erdős', names: ['Hadwiger', 'Nelson'], said: 'nineteen years on, he names Hadwiger and Nelson.' },
  { year: 1991, source: 'Croft et al.', names: ['Nelson'], said: 'Croft, Falconer and Guy write “apparently due to E. Nelson”.' },
  { year: 1991, source: 'Klee, Wagon', names: ['Gardner', 'Hadwiger'], said: 'Klee, who had carried the problem to Hadwiger himself, writes with Stan Wagon that Gardner and Hadwiger posed it.' },
];
export const PEOPLE: readonly { short: string; did: string }[] = [
  { short: 'Nelson', did: 'Edward Nelson asked the question in 1950, at 18, as a student in Chicago. He was thinking about the four color problem. He also showed John Isbell that three colors are not enough.' },
  { short: 'L. Moser', did: 'Leo Moser passed the problem on to Gardner and to Erdős. With his brother William he published the seven-point spindle in 1961.' },
  { short: 'Hadwiger', did: 'Hugo Hadwiger had used the seven-color hexagons in 1945 for a question about covering the plane with equal sets. In 1961 he published both bounds and gave the credit to Nelson and Isbell.' },
  { short: 'Erdős', did: 'Paul Erdős said the problem was “unfortunately not mine”. He heard it from Leo Moser in 1958, and went on to pose it in many talks and papers.' },
  { short: 'Gardner', did: 'Martin Gardner put the question in print for the first time, in Scientific American in October 1960.' },
  { short: 'Harary', did: 'Frank Harary wrote with Erdős and Tutte in 1965 about the dimension of a graph. He neither posed this problem nor said he had.' },
  { short: 'Tutte', did: 'William Tutte was the third author of that 1965 paper. This problem was already fifteen years old.' },
];
