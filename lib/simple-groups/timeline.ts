/**
 * Key milestones in the classification proof.
 */
interface HistoryEvent {
  year: number;
  event: string;
  people: string[];
  significance: string;
}

export const CLASSIFICATION_TIMELINE: HistoryEvent[] = [
  { year: 1832, event: 'Galois introduces normal subgroups and simple groups', people: ['Évariste Galois'], significance: 'The concept of simplicity is born, though Galois died before publishing.' },
  { year: 1861, event: 'First sporadic groups M₁₁ and M₁₂ discovered', people: ['Émile Mathieu'], significance: 'The first hint that the classification would not be clean.' },
  { year: 1873, event: 'M₂₂, M₂₃, M₂₄ discovered', people: ['Émile Mathieu'], significance: 'Five sporadic groups now known. Then silence for 90 years.' },
  { year: 1892, event: 'Hölder poses the classification problem', people: ['Otto Hölder'], significance: 'First explicit statement that simple groups should be classified.' },
  { year: 1963, event: 'Feit-Thompson Odd Order Theorem', people: ['Walter Feit', 'John G. Thompson'], significance: 'Every group of odd order is solvable. 255-page proof — a watershed moment.' },
  { year: 1965, event: 'Janko discovers J₁', people: ['Zvonimir Janko'], significance: 'First new sporadic group in 90 years! Opens the floodgates.' },
  { year: 1968, event: 'Conway discovers Co₁, Co₂, Co₃ from the Leech lattice', people: ['John Conway'], significance: 'The Leech lattice yields three new sporadic groups plus connections to many others.' },
  { year: 1972, event: 'Gorenstein announces the classification program', people: ['Daniel Gorenstein'], significance: 'A 16-step master plan to classify all finite simple groups.' },
  { year: 1973, event: 'The Monster is predicted', people: ['Bernd Fischer', 'Robert Griess'], significance: 'Existence predicted from character theory before it was constructed.' },
  { year: 1979, event: 'Moonshine conjecture', people: ['John Conway', 'Simon Norton'], significance: 'The Monster\'s character degrees match coefficients of the j-function. "Moonshine" — too beautiful to be coincidence.' },
  { year: 1982, event: 'Griess constructs the Monster', people: ['Robert Griess'], significance: 'The "Friendly Giant" is built explicitly in 196,884 dimensions.' },
  { year: 1983, event: 'Classification announced complete', people: ['Daniel Gorenstein'], significance: 'The enormous theorem: every finite simple group is cyclic, alternating, Lie type, or one of 26 sporadic groups.' },
  { year: 1992, event: 'Borcherds proves Monstrous Moonshine', people: ['Richard Borcherds'], significance: 'Fields Medal-winning proof connecting the Monster to string theory and vertex algebras.' },
  { year: 2004, event: 'Aschbacher-Smith close the quasithin gap', people: ['Michael Aschbacher', 'Stephen Smith'], significance: 'The last known gap in the original proof is filled. 1,200 pages.' },
];
