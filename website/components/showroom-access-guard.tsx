'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import ShowroomGate from './showroom-gate';
import StudioShell from '../app/studios/studio-shell';
import { isShowroomUnlocked, setShowroomUnlocked } from '../lib/showroom-visit-lock';

export default function ShowroomAccessGuard({
  initialStudio,
  initialConcept,
}: {
  initialStudio: string;
  initialConcept: string;
}) {
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState<boolean>(() => isShowroomUnlocked());

  // Re-lock whenever leaving /studios or restoring from browser bfcache.
  useEffect(() => {
    if (!pathname.startsWith('/studios')) {
      setShowroomUnlocked(false);
      setAuthorized(false);
    }
  }, [pathname]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setShowroomUnlocked(false);
        setAuthorized(false);
      }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  if (!authorized) {
    return (
      <ShowroomGate
        onAuthorized={() => {
          setShowroomUnlocked(true);
          setAuthorized(true);
        }}
      />
    );
  }

  return <StudioShell initialStudio={initialStudio} initialConcept={initialConcept} />;
}
