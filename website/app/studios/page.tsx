import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import StudioShell from './studio-shell';

export const metadata: Metadata = {
  title: 'Interactive showroom | STINNZO',
  description: 'Explore five interactive STINNZO concept experiences: product gallery, hardware configuration, software simulation, comparison and packaging.',
};

export default async function StudiosPage({ searchParams }: { searchParams: Promise<{ studio?: string; concept?: string }> }) {
  const { studio, concept } = await searchParams;
  if (studio === 'oem') redirect('/stinnzo-studio');
  return <StudioShell initialStudio={studio ?? 'explore'} initialConcept={concept ?? ''} />;
}
