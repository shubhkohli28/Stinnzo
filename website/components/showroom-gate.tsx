'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Home,
  Layers,
  LayoutGrid,
  Lock,
  MessageSquarePlus,
  PanelLeft,
} from 'lucide-react';

const primaryItems = [
  { label: 'Home', icon: Home, href: '/' },
  { label: 'Showroom', icon: LayoutGrid, href: '/studios' },
  { label: 'Collections', icon: Layers, href: '/catalog' },
  { label: 'Enquiry', icon: MessageSquarePlus, href: '/enquiry' },
];

export default function ShowroomGate({ onAuthorized }: { onAuthorized: () => void }) {
  const [passphrase, setPassphrase] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cardRef = useRef<HTMLElement>(null);

  function triggerShake() {
    const card = cardRef.current;
    if (!card) return;
    card.classList.remove('animate-gate-shake');
    void card.offsetWidth;
    card.classList.add('animate-gate-shake');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/showroom-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passphrase }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? 'Incorrect password. Please try again.');
        triggerShake();
        return;
      }

      onAuthorized();
    } catch {
      setError('Could not verify right now. Please try again.');
      triggerShake();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#07080a]">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <img src="/image.webp" alt="" className="h-full w-full object-cover opacity-30 blur-[2px]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(120,92,64,0.10),transparent_45%)]" />
        <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.035)_0_1px,transparent_1px_16px)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(214,184,146,0.16),transparent_48%)]" />
        <div className="absolute left-1/2 top-[-14%] h-[520px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(214,184,146,0.20),transparent_68%)] blur-3xl" />
        <div className="absolute inset-x-0 bottom-0 h-[46%] bg-[linear-gradient(to_top,rgba(7,8,10,0.80)_0%,rgba(7,8,10,0.45)_45%,transparent_100%)]" />
        <div className="absolute bottom-0 left-1/2 h-[240px] w-[560px] -translate-x-1/2 rounded-t-[180px] bg-[#0d0f11] ring-1 ring-white/5" />
        <div className="absolute bottom-0 left-1/2 h-[170px] w-[400px] -translate-x-1/2 rounded-t-[140px] bg-[#0a0c0e]" />
        <div className="absolute bottom-0 left-1/2 h-[110px] w-[260px] -translate-x-1/2 rounded-t-[110px] bg-[#08090b]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_22%,rgba(0,0,0,0.45)_100%)]" />
      </div>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-16 flex-col items-center border-r border-white/5 bg-[#0a0b0c] py-6 md:flex">
        <Link
          href="/"
          aria-label="STINNZO private access"
          className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-white/70 transition-colors hover:border-white/20 hover:text-white"
        >
          <PanelLeft className="h-4 w-4" strokeWidth={1.5} />
        </Link>
        <div className="my-6 h-px w-6 bg-white/10" aria-hidden="true" />
        <nav className="flex flex-1 flex-col items-center gap-3" aria-label="Private access">
          {primaryItems.map(({ label, icon: Icon, href }) => (
            <Link
              key={label}
              href={href}
              aria-label={label}
              title={label}
              className="grid h-10 w-10 place-items-center rounded-xl text-white/40 transition-colors hover:bg-white/5 hover:text-white/70"
            >
              <Icon className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          ))}
          <button
            type="button"
            aria-label="Private Access"
            aria-pressed="true"
            title="Private Access"
            className="grid h-10 w-10 place-items-center rounded-xl bg-[#161b10] border border-[#B7D800]/40 text-[#B7D800]"
          >
            <Lock className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </nav>
      </aside>

      <main className="relative flex min-h-screen items-center justify-center px-5 py-10 md:pl-16">
        <section
          ref={cardRef}
          aria-labelledby="showroom-gate-title"
          className="w-full max-w-[460px] rounded-[24px] border border-white/10 bg-[#141619]/60 p-10 text-center shadow-[0_30px_90px_-20px_rgba(183,216,0,0.12)] backdrop-blur-2xl md:p-12"
        >
          <div className="inline-flex items-center justify-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#a3e635]" />
            <span className="text-[11px] font-semibold tracking-[0.18em] text-[#a3e635]">PRIVATE ACCESS</span>
          </div>

          <h1 id="showroom-gate-title" className="mt-4 text-[40px] md:text-[44px] font-bold leading-[1.06] tracking-tight text-white">
            Enter the
            <br />
            <span className="text-[#a3e635]">showroom.</span>
          </h1>
          <p className="mt-3 text-[13px] md:text-sm text-neutral-400 whitespace-nowrap">
            Enter your access passphrase to unlock interactive studios.
          </p>

          <form onSubmit={handleSubmit} className="mt-8">
            <label htmlFor="showroom-password" className="sr-only">
              Access passphrase
            </label>
            <div className="relative">
              <input
                id="showroom-password"
                type={showPassword ? 'text' : 'password'}
                value={passphrase}
                onChange={(event) => setPassphrase(event.currentTarget.value)}
                placeholder="Enter passphrase"
                autoComplete="current-password"
                required
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'showroom-gate-error' : undefined}
                className="h-12 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 pr-11 text-white placeholder:text-neutral-500 focus:border-[#B7D800]/60 focus:outline-none focus:ring-1 focus:ring-[#B7D800]/25 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? 'Hide passphrase' : 'Show passphrase'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 bg-transparent border-0 shadow-none p-1 text-neutral-500 hover:text-[#a3e635] transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <p id="showroom-gate-error" role="alert" className="mt-2 text-xs text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#a3e635] text-sm font-semibold text-[#0b0d0a] transition-all hover:bg-[#b2f042] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? 'Verifying…' : 'Unlock Showroom'}
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </form>

          <Link
            href="/products"
            className="mt-6 inline-flex items-center gap-1.5 text-xs text-neutral-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Hardware Archive
          </Link>
        </section>
      </main>
    </div>
  );
}