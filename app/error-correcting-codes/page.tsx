import type { Metadata } from 'next';
import { CodesRoom } from '@/components/Codes/Room/CodesRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ErrorCorrectingCodesIcon } from '@/components/shared/ModuleIcons';
import { ERROR_CORRECTING_CODES_PAGES } from '@/lib/error-correcting-codes-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('error-correcting-codes'),
  description:
    'Scribble on a QR code and watch it decode, drill a hole in a disc, and receive a photo of Mars through noise. See how damaged messages come back whole.',
  keywords: [
    'error-correcting codes',
    'error correction',
    'coding theory',
    'QR code error correction',
    'how QR codes work',
    'Hamming code',
    'Hamming distance',
    'parity check',
    'check digit',
    'Luhn algorithm',
    'ISBN check digit',
    'linear codes',
    'syndrome decoding',
    'CRC',
    'CRC-32',
    'finite fields',
    'GF(256)',
    'Reed–Solomon',
    'Berlekamp–Massey',
    'interleaving',
    'CIRC',
    'compact disc error correction',
    'Mariner 9',
    'Hadamard code',
    'Viterbi algorithm',
    'convolutional codes',
    'Shannon limit',
    'LDPC codes',
    'belief propagation',
    'turbo codes',
    'polar codes',
    'erasure coding',
    'RAID',
    'fountain codes',
    'quantum error correction',
    'surface code',
  ],
  ...moduleShareMetadata('error-correcting-codes'),
};

export default function ErrorCorrectingCodesOverview() {
  return (
    <ModuleOverviewLayout
      name="Error-Correcting Codes"
      route="/error-correcting-codes"
      accentColor="blue"
      icon={<ErrorCorrectingCodesIcon size={64} />}
      pages={ERROR_CORRECTING_CODES_PAGES}
      room={<CodesRoom />}
    >
      <p className="text-lg text-foreground/80">
        How can a message arrive perfectly when part of it has been destroyed? The answer is to add structure, so that every damaged message is still closest to only one real one. Richard Hamming worked out the first
        efficient way in the late 1940s, after a computer kept abandoning his weekend work. The same idea now guards bank account numbers, memory chips, discs, data centres, phone calls and the pictures sent back by spacecraft.
        Here everything is encoded, damaged and decoded live, across <strong>{demoCount(getModule('error-correcting-codes'))} interactive demonstrations</strong>, on data you choose. Scribble on a working QR code and
        watch each block being repaired, scratch a compact disc, receive a photograph of Mars through noise, step through the message passing used in Wi-Fi and 5G, lose disks and rebuild them, and run a decoder for a
        quantum computer. Every decoder here can also fail, and the demos show you when it gives up and when it is confidently wrong.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/information-theory">Information Theory</ModuleLink> for entropy and channel capacity,{' '}
        <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink> for the arithmetic behind Reed–Solomon codes,{' '}
        <ModuleLink href="/sphere-packing">Sphere Packing</ModuleLink> for codes as packed spheres,{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the matrices behind linear codes,{' '}
        <ModuleLink href="/cryptography">Cryptography</ModuleLink> for protection against people rather than accidents,{' '}
        <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for bits, memory and networks, and{' '}
        <ModuleLink href="/quantum">Quantum Computing</ModuleLink> for the qubits that quantum codes protect.
      </p>
      <p className="text-xs text-muted-foreground mt-3">QR Code is a registered trademark of DENSO WAVE INCORPORATED in Japan and in other countries.</p>
    </ModuleOverviewLayout>
  );
}
