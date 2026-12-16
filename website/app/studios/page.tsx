import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import ShowroomAccessGuard from '../../components/showroom-access-guard';

export const metadata: Metadata = {
  title: 'Interactive showroom | STINNZO',
  description: 'Explore five interactive STINNZO concept experiences: product gallery, hardware configuration, software simulation, comparison and packaging.',
};

export default async function StudiosPage({
  searchParams,
}: {
  searchParams: Promise<{ studio?: string; concept?: string }>;
}) {
  const { studio, concept } = await searchParams;
  if (studio === 'oem') redirect('/enquiry');
  return <ShowroomAccessGuard initialStudio={studio ?? 'explore'} initialConcept={concept ?? ''} />;
}
