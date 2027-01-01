import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LogicRoom } from '@/components/Logic/Room/LogicRoom';
import { LogicIcon } from '@/components/shared/ModuleIcons';
import { LOGIC_PAGES } from '@/lib/logic-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('logic'),
  description:
    'What is a proof, can a machine find them all, and what must every machine miss? Build checked proofs, fight a SAT solver and take Gödel’s theorems apart.',
  keywords: [
    'mathematical logic',
    'propositional logic',
    'predicate logic',
    'truth tables',
    'natural deduction',
    'proof assistant',
    'semantic tableaux',
    'knights and knaves',
    'SAT solver',
    'binary decision diagram',
    'Ehrenfeucht–Fraïssé game',
    'Curry–Howard',
    'modal logic',
    'muddy children puzzle',
    'completeness theorem',
    'Gödel',
    'incompleteness theorems',
    'hydra game',
    'Presburger arithmetic',
    'Wang tiles',
    'resolution',
    'automated theorem proving',
  ],
  ...moduleShareMetadata('logic'),
};

export default function LogicOverview() {
  return (
    <ModuleOverviewLayout
      name="Mathematical Logic"
      route="/logic"
      accentColor="blue"
      icon={<LogicIcon size={64} />}
      pages={LOGIC_PAGES}
      room={<LogicRoom />}
    >
      <p className="text-lg text-foreground/80">
        What exactly is a proof? Can a machine find them all? And what must every machine miss? Around 1930, Kurt Gödel gave two surprising answers. Every sentence that follows from some rules has a proof, so a patient machine will find it. But take any list of rules that a machine can read, that never contradicts itself, and that covers simple arithmetic. It leaves some question about whole numbers open. Across <strong>{demoCount(getModule('logic'))} interactive demonstrations</strong> you can build proofs that are checked line by line, play sentences as games, outwit liars, run a proof as a program, and look inside the sentence that says it has no proof.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also:{' '}
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink> for the ways mathematicians argue,{' '}
        <ModuleLink href="/set-theory">Set Theory</ModuleLink> for the things most of mathematics is about,{' '}
        <ModuleLink href="/model-theory">Model Theory</ModuleLink> for worlds and what sentences can say about them,{' '}
        <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for what machines can do at all,{' '}
        <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for what they can do quickly,{' '}
        <ModuleLink href="/homotopy-type-theory">Homotopy Type Theory</ModuleLink> for proofs as paths, and{' '}
        <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for logic made of switches.
      </p>
    </ModuleOverviewLayout>
  );
}
