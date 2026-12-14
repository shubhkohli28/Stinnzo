'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import BrandLogo from '../app/brand-logo';
import styles from '../app/landing.module.css';

export default function ShowroomGate() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/showroom-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? 'Incorrect password. Please try again.');
        setShakeKey((k) => k + 1);
        setSubmitting(false);
        return;
      }

      router.refresh();
    } catch {
      setError('Could not verify right now. Please try again.');
      setShakeKey((k) => k + 1);
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.landingRoot}>
      <header className={styles.landingHeader}>
        <Link className="brand" href="/?home=1" aria-label="Stinnzo home">
          <BrandLogo />
        </Link>
        <nav className={styles.landingNav} aria-label="Main navigation">
          <Link href="/?home=1">Home</Link>
          <Link href="/products">Products</Link>
          <Link href="/brands">Brands</Link>
          <Link href="/studios" aria-current="page">The showroom</Link>
          <Link href="/enquiry">Enquiry</Link>
        </nav>
      </header>

      <main className={styles.gateMain}>
        <div className={styles.podiumAtmosphere} aria-hidden="true" />
        <motion.section
          key={shakeKey}
          className={styles.gateCard}
          aria-labelledby="showroom-gate-title"
          initial={{ opacity: 0, y: 18 }}
          animate={
            shakeKey > 0
              ? { opacity: 1, y: 0, x: [0, -8, 8, -6, 6, 0] }
              : { opacity: 1, y: 0, x: 0 }
          }
          transition={{ duration: shakeKey > 0 ? 0.36 : 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            <span>AUTHORIZED ACCESS · THE SHOWROOM</span>
          </div>
          <h1 id="showroom-gate-title" className={styles.gateTitle}>
            Enter the <em>showroom.</em>
          </h1>
          <p className={styles.gateSubtitle}>
            This interactive showroom is restricted to authorized visitors. Enter your access password to continue.
          </p>

          <form onSubmit={handleSubmit} className={styles.gateForm}>
            <label htmlFor="showroom-password" className={styles.gateLabel}>
              Access password
            </label>
            <div className={styles.gateInputWrap}>
              <input
                id="showroom-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                autoFocus
                required
                className={styles.gateInput}
              />
              <button
                type="button"
                className={styles.gateToggleBtn}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {error && (
              <p className={styles.gateError} role="alert">
                {error}
              </p>
            )}

            <button type="submit" disabled={submitting} className={styles.gateSubmitBtn}>
              <span>{submitting ? 'Verifying…' : 'Unlock Showroom'}</span>
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          <Link href="/?home=1" className={styles.gateBackLink}>
            ← Back to Home
          </Link>
        </motion.section>
      </main>
    </div>
  );
}
