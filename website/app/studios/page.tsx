import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import ShowroomGate from '../../components/showroom-gate';
import { SHOWROOM_COOKIE_NAME, verifyShowroomToken } from '../../lib/showroom-auth';
import StudioShell from './studio-shell';

export const metadata: Metadata = {
  title: 'Interactive showroom | STINNZO',
  description: 'Explore five interactive STINNZO concept experiences: product gallery, hardware configuration, software simulation, comparison and packaging.',
};

export default async function StudiosPage({
  searchParams,
}: {
  searchParams: Promise<{ studio?: string; concept?: string }>;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SHOWROOM_COOKIE_NAME)?.value;

  if (!verifyShowroomToken(token)) {
    return <ShowroomGate />;
  }

  const { studio, concept } = await searchParams;
  if (studio === 'oem') redirect('/enquiry');
  return <StudioShell initialStudio={studio ?? 'explore'} initialConcept={concept ?? ''} />;
}
