import type { Metadata } from 'next';
import StudioShell from '../studios/studio-shell';

export const metadata: Metadata = {
  title: 'STINNZO Studio | OEM & ODM concept experience',
  description: 'Explore an illustrative OEM/ODM concept workspace for hardware, software, product identity and packaging.',
};

export default function StinnzoStudioPage() {
  return <StudioShell initialStudio="oem" initialConcept="" standalone />;
}
