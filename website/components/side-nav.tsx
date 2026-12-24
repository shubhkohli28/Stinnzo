'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, LazyMotion, domAnimation, m } from 'motion/react';
import BrandLogo from '../app/brand-logo';
import { setShowroomUnlocked } from '../lib/showroom-visit-lock';
import styles from './side-nav.module.css';

type NavItem = {
  href: string;
  label: string;
  match: (pathname: string) => boolean;
  badge?: string;
  icon: 'home' | 'products' | 'brands' | 'showroom' | 'enquiry';
};

const PRIMARY_ITEMS: NavItem[] = [
  { href: '/?home=1', label: 'Home', match: (p) => p === '/', icon: 'home' },
  { href: '/products', label: 'Products', match: (p) => p.startsWith('/products') || p === '/catalog' || p.startsWith('/configure'), icon: 'products' },
  { href: '/brands', label: 'Brands', match: (p) => p.startsWith('/brands'), icon: 'brands' },
  { href: '/studios', label: 'The showroom', match: (p) => p.startsWith('/studios'), badge: 'LOCKED', icon: 'showroom' },
  { href: '/enquiry', label: 'Enquiry', match: (p) => p.startsWith('/enquiry') || p === '/stinnzo-studio', icon: 'enquiry' },
];

function NavIcon({ name }: { name: NavItem['icon'] }) {
  switch (name) {
    case 'home':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5" />
          <path d="M9.5 21v-6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v6" />
        </svg>
      );
    case 'products':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
        </svg>
      );
    case 'brands':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 3.5 7.8 12 12.6l8.5-4.8L12 3Z" />
          <path d="m3.5 12.2 8.5 4.8 8.5-4.8" />
          <path d="m3.5 16.6 8.5 4.8 8.5-4.8" />
        </svg>
      );
    case 'showroom':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="11" width="16" height="9.5" rx="2.2" />
          <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
          <circle cx="12" cy="15.7" r="1.15" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'enquiry':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8.5 8.5 0 0 1-12.5 7.5L3.5 21l1.5-4.8A8.5 8.5 0 1 1 21 12Z" />
          <path d="M8.5 12h7" />
          <path d="M12 8.5v7" />
        </svg>
      );
  }
}

function SidebarToggleIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <line x1="9.5" y1="4" x2="9.5" y2="20" />
      {open ? <path d="m16 10-2 2 2 2" /> : <path d="m14 10 2 2-2 2" />}
    </svg>
  );
}

export default function SideNav() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const [portalHidden, setPortalHidden] = useState(false);

  useLayoutEffect(() => {
    const computeHidden = () => {
      if (pathname !== '/') return false;
      if (window.location.search.includes('home=1')) return false;
      return document.body.dataset.portalActive !== 'false';
    };

    const sync = () => {
      const hidden = computeHidden();
      setPortalHidden(hidden);
      document.body.dataset.navRail = hidden ? 'hidden' : 'visible';
    };

    sync();

    const onPortalEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ active?: boolean }>).detail;
      if (typeof detail?.active === 'boolean') {
        const hidden = pathname === '/' && detail.active;
        setPortalHidden(hidden);
        document.body.dataset.navRail = hidden ? 'hidden' : 'visible';
      } else {
        sync();
      }
    };

    window.addEventListener('stinnzo-portal', onPortalEvent);
    return () => {
      window.removeEventListener('stinnzo-portal', onPortalEvent);
    };
  }, [pathname]);

  useEffect(() => {
    setExpanded(false);
    if (!pathname.startsWith('/studios')) {
      setShowroomUnlocked(false);
    }
  }, [pathname]);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  if (portalHidden) {
    return null;
  }

  return (
    <LazyMotion features={domAnimation}>
      {/* Desktop slim icon rail (collapsed state, inspired by minimal workspace rails) */}
      <aside className={styles.rail} aria-label="Quick navigation rail">
        <div className={styles.railTop}>
          <button
            type="button"
            className={styles.railToggle}
            onClick={() => setExpanded(true)}
            aria-label="Open navigation sidebar"
            aria-expanded={expanded}
            data-tooltip="Open menu"
          >
            <SidebarToggleIcon open={false} />
          </button>

          <nav className={styles.railNav} aria-label="Main navigation">
            {PRIMARY_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={active ? `${styles.railLink} ${styles.railLinkActive}` : styles.railLink}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  data-tooltip={item.label}
                >
                  <NavIcon name={item.icon} />
                </Link>
              );
            })}
          </nav>
        </div>

        <div className={styles.railBottom}>
          <Link
            href="/"
            className={styles.railLink}
            aria-label="Replay 3D STINNZO WORLD intro"
            data-tooltip="3D World Intro"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="7.5" />
              <path d="M12 7.5v4.5l3 1.8" />
            </svg>
          </Link>
        </div>
      </aside>

      {/* Mobile compact floating trigger when sidebar is closed */}
      {!expanded && (
        <button
          type="button"
          className={styles.mobileTrigger}
          onClick={() => setExpanded(true)}
          aria-label="Open navigation menu"
          aria-expanded={expanded}
        >
          <span className={styles.mobileTriggerIcon}>
            <SidebarToggleIcon open={false} />
          </span>
          <span className={styles.mobileTriggerWord}>
            STINNZ<em>O</em>
          </span>
        </button>
      )}

      {/* Expanded side panel drawer */}
      <AnimatePresence>
        {expanded && (
          <>
            <m.div
              key="side-nav-backdrop"
              className={styles.backdrop}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setExpanded(false)}
              aria-hidden="true"
            />

            <m.aside
              key="side-nav-drawer"
              className={styles.drawer}
              aria-label="Site navigation"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className={styles.drawerHeader}>
                <Link href="/?home=1" className={styles.drawerBrand} onClick={() => setExpanded(false)} aria-label="Stinnzo home">
                  <BrandLogo />
                </Link>

                <div className={styles.drawerHeaderActions}>
                  <Link
                    href="/products"
                    className={styles.drawerIconBtn}
                    onClick={() => setExpanded(false)}
                    aria-label="Search products"
                    title="Catalog & Search"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="6.5" />
                      <path d="m20 20-4.2-4.2" />
                    </svg>
                  </Link>

                  <button
                    type="button"
                    className={styles.drawerIconBtn}
                    onClick={() => setExpanded(false)}
                    aria-label="Close sidebar"
                    title="Close sidebar"
                  >
                    <SidebarToggleIcon open />
                  </button>
                </div>
              </div>

              <div className={styles.drawerScroll}>
                <nav className={styles.drawerSection} aria-label="Primary pages">
                  {PRIMARY_ITEMS.map((item) => {
                    const active = item.match(pathname);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setExpanded(false)}
                        className={active ? `${styles.drawerLink} ${styles.drawerLinkActive}` : styles.drawerLink}
                        aria-current={active ? 'page' : undefined}
                      >
                        <span className={styles.drawerLinkIcon}>
                          <NavIcon name={item.icon} />
                        </span>
                        <span className={styles.drawerLinkLabel}>{item.label}</span>
                        {item.badge && <span className={styles.drawerBadge}>{item.badge}</span>}
                      </Link>
                    );
                  })}
                </nav>

                <div className={styles.drawerDivider} />

                <div className={styles.drawerGroup}>
                  <span className={styles.drawerGroupTitle}>Explore</span>
                  <Link
                    href="/brands/bos-mini"
                    onClick={() => setExpanded(false)}
                    className={pathname.startsWith('/brands/bos-mini') ? `${styles.drawerSubLink} ${styles.drawerSubLinkActive}` : styles.drawerSubLink}
                  >
                    <span>BOS-MINI Motorcycle Series</span>
                    <span aria-hidden="true">↗</span>
                  </Link>
                  <Link
                    href="/products/x80"
                    onClick={() => setExpanded(false)}
                    className={pathname === '/products/x80' ? `${styles.drawerSubLink} ${styles.drawerSubLinkActive}` : styles.drawerSubLink}
                  >
                    <span>Diamond X80 Concept</span>
                    <span aria-hidden="true">↗</span>
                  </Link>
                  <Link href="/" onClick={() => setExpanded(false)} className={styles.drawerSubLink}>
                    <span>Replay STINNZO WORLD</span>
                    <span aria-hidden="true">↺</span>
                  </Link>
                </div>
              </div>

              <div className={styles.drawerFooter}>
                <div className={styles.drawerIdentity}>
                  <span className={styles.drawerAvatar} aria-hidden="true">S</span>
                  <div className={styles.drawerIdentityCopy}>
                    <strong>STINNZO WORLD</strong>
                    <span>Interactive 3D Showroom</span>
                  </div>
                </div>
              </div>
            </m.aside>
          </>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
}
