'use client';

import { usePathname } from 'next/navigation';
import styles from './landing.module.css';

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === '/';

  // Keep the root landing route unobstructed so the STINNZO WORLD 3D portal owns frame 0.
  if (isHome) {
    return <>{children}</>;
  }

  return (
    <div className={styles.routeTransitionShell}>
      <div className={styles.routeTransitionPage} key={pathname}>
        {children}
      </div>
    </div>
  );
}
