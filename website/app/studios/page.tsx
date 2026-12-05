import type { Metadata } from 'next';
import StudioShell from './studio-shell';

export const metadata: Metadata = {
  title: 'Interactive showroom | STINNZO',
  description: 'Explore six interactive STINNZO concept experiences: product gallery, hardware configuration, software simulation, comparison, packaging and OEM/ODM planning.',
};

export default async function StudiosPage({ searchParams }: { searchParams: Promise<{ studio?: string; concept?: string }> }) {
  const { studio, concept } = await searchParams;
  return <StudioShell initialStudio={studio ?? 'explore'} initialConcept={concept ?? ''} />;
}
