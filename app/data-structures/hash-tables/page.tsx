import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { HashTableDemo } from '@/components/DataStructures/HashTables/HashTableDemo';
import { LoadFactorDemo } from '@/components/DataStructures/HashTables/LoadFactorDemo';
import { BirthdayDemo } from '@/components/DataStructures/HashTables/BirthdayDemo';

export default function HashTablesPage() {
  return (
    <DataStructuresPageLayout slug="hash-tables">
      <PageHeader title="Hash Tables">
        <p>
          An array finds item i in one step because i is a position. A hash table extends that to keys that are not positions, like words or names: a hash function turns the key
          into a number, and the number, modulo the table size, is a slot. If the slot holds the key, the search is over in one step. The difficulty is that two keys can land in
          the same slot, and everything about hash tables is about handling that well.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Hashing Into Slots">
          <p>
            Insert words into a 16-slot table and watch where they land. When a slot is taken, chaining keeps a list in each slot; linear probing tries the next slot, and the
            next, until one is free. Then switch to a weak hash and press Attack.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <HashTableDemo />
        </ClientOnly>
        <Prose>
          <p>
            Both methods are from the first years of computing. Hans Peter Luhn proposed hashing with chaining in an IBM memo in January 1953, and Gene Amdahl, Elaine McGraw and
            Arthur Samuel used linear probing in an IBM 701 assembler in 1954. Deleting from a probing table is the subtle part: emptying the slot would break the chain of probes
            that later keys followed, so it gets a tombstone instead, which searches step over and inserts may reuse.
          </p>
          <p>
            The attack works because every hash is public. Sum of letters sends all anagrams to one slot. The polynomial hash gives “Aa” and “BB” the same value, so all strings
            built from those two blocks collide too, in every table size. Then every search walks one long chain and the table is a slow list. In 2003 Scott Crosby and Dan Wallach
            showed such attacks on real software, and in December 2011 Alexander Klink and Julian Wälde showed that web servers in PHP, Java, Python and Ruby could be stalled by a
            single request full of colliding keys. Several languages responded by seeding their hashes randomly at startup, and many have since adopted SipHash (Aumasson and Bernstein, 2012), a
            hash keyed by a secret.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Constant Time, If Not Too Full">
          <p>
            How many probes does a search take? Fill a table of 1,024 slots with random keys and measure, for every load factor α, the fraction of slots in use. The strip at the
            top shows the probing table’s slots.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <LoadFactorDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="chaining"
          statement={
            <>
              If a hash sends each key to each of m slots with equal chance, independently, then with n keys stored a search for an absent key compares with α = n/m keys on average,
              and a search for a stored key with at most 1 + α/2.
            </>
          }
        >
          <p>
            An absent key’s search walks its slot’s whole chain. Each of the n keys is in that slot with chance 1/m, so the chain’s expected length is n/m = α. For a stored key,
            average over the order of insertion: the i-th key inserted was appended behind the earlier keys in its slot, of which there are (i − 1)/m on average, so finding it
            takes 1 + (i − 1)/m comparisons, and the average over i = 1 … n is 1 + (n − 1)/2m &lt; 1 + α/2.
          </p>
        </TheoremProof>
        <Formula>linear probing in a large table: ½(1 + 1/(1 − α)) probes to find a key, ½(1 + 1/(1 − α)²) to miss one</Formula>
        <Prose>
          <p>
            Donald Knuth worked these formulas out in the summer of 1962 and wrote them up in 1963, and later called it his first analysis of an algorithm. They are the limit for a large table; the
            dashed curves above use his exact sums for 1,024 slots, which are lower when the table is nearly full. The cost depends on α,
            not on n, so a table that resizes to keep α below a constant (doubling, as in{' '}
            <Link href="/data-structures/dynamic-arrays" className={LINK}>
              Dynamic Arrays
            </Link>
            ) answers in constant expected time at any size. That is the precise sense of “a hash table lookup is O(1)”: on average, for a good hash, with the load kept bounded.
          </p>
        </Prose>
        <DeepDive title="A forty-year-old conjecture overturned (2025)" accentColor="cyan">
          <p>
            In 1985 Andrew Yao proved that a classical form of open addressing, uniform probing, has the best possible average search cost among tables that always take the first free slot they find. He
            conjectured more: that no open-addressed table
            that never moves keys after inserting them, and always takes the first free slot it finds, can do better for its worst key than about 1/δ expected probes when a fraction δ of
            the slots is empty.
          </p>
          <p>
            Martín Farach-Colton, Andrew Krapivin and William Kuszmaul disproved it, in a paper in the proceedings of the FOCS 2024 conference that was posted publicly in January 2025 (arXiv 2501.02305). Their “funnel hashing” takes the first
            free slot it finds and reaches O(log²(1/δ)) expected probes in the worst case, and “elastic hashing”, which may skip free slots, reaches O(1) on average and O(log(1/δ))
            in the worst case. They also prove lower bounds showing both results are the best possible for their classes. Krapivin found the idea as an undergraduate at Rutgers,
            without knowing of Yao’s conjecture, as Quanta Magazine reported in February 2025. The result is about the limits of a model; the tables in today’s software are not
            changed by it yet.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Collisions Come Early">
          <p>
            Even a perfect hash cannot avoid collisions for long. How many keys can go into m slots before two share one? Choose m, including 365, and compare the exact chance with
            simulation.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={520}>
          <BirthdayDemo />
        </ClientOnly>
        <Prose>
          <p>
            The same square root bounds fingerprints and checksums: a 32-bit hash has about 4.3 billion values, but among 77,000 random items two will probably share one. This is
            why content-addressed systems use hashes of 128 bits or more, and why the birthday bound shapes the design of cryptographic hashes (see{' '}
            <ModuleLink href="/cryptography">Cryptography</ModuleLink>). The probability itself is worked out in <ModuleLink href="/probability">Probability</ModuleLink>.
          </p>
        </Prose>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>A hash function maps a key to a slot; with no collision, insert and search take one step.</li>
          <li>Collisions come early (likely after about √m keys), so tables chain them in lists or probe for another slot.</li>
          <li>Expected cost depends on the load factor α, not the size: keep α bounded by resizing and every operation is constant time on average.</li>
          <li>Linear probing is fast while α is moderate but its clusters grow quickly past about 0.7; deletions leave tombstones.</li>
          <li>A public, weak hash lets an attacker force every key into one slot; randomly seeded and keyed hashes defend against it.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/data-structures/probabilistic-structures" className={LINK}>
            Probabilistic Structures
          </Link>{' '}
          for structures built entirely from hashes, and <ModuleLink href="/algorithms/string-matching">Algorithms: String Matching</ModuleLink> for a rolling hash that searches
          text.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
