'use client';

import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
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
      <motion.div
        key={`curtain-${pathname}`}
        className={styles.routeCurtain}
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden="true"
      >
        <span className={styles.routeCurtainEdge} />
      </motion.div>

      <motion.div
        key={`page-${pathname}`}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </div>
  );
}
