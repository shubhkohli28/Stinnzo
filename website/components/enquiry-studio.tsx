'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { memo, useCallback, useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, LazyMotion, domAnimation, m } from 'motion/react';
const EnquiryEmblem3D = dynamic(() => import('./enquiry-emblem-3d'), {
  ssr: false,
  loading: () => <div aria-hidden="true" className="h-44 w-44 lg:h-48 lg:w-48" />,
});
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Globe,
  Home,
  LayoutGrid,
  Layers,
  Lock,
  MessageCircle,
  PanelLeft,
  Search,
  Settings,
  X,
} from 'lucide-react';

const LIME = '#B7D800';
const DARK_TEXT = '#0b0d0a';

const primaryItems = [
  { label: 'Home', icon: Home, href: '/' },
  { label: 'Showroom', icon: LayoutGrid, href: '/studios' },
  { label: 'Collections', icon: Layers, href: '/catalog' },
  { label: 'Lock', icon: Lock, href: '#' },
];

const ENQUIRY_TABS: { id: string; num: string; label: string; note: string }[] = [
  {
    id: 'brands',
    num: '01',
    label: 'Brands Enquiry',
    note: 'Authorized retail, regional distribution, and BOS-MINI partner network.',
  },
  {
    id: 'oem-odm',
    num: '02',
    label: 'OEM / ODM',
    note: 'Private-label hardware programs, custom launcher UI, and bespoke packaging.',
  },
  {
    id: 'general',
    num: '03',
    label: 'General Query',
    note: 'Vehicle fitment, product specifications, technical support, and press.',
  },
];

const COMMON_FAQS = [
  {
    id: 'oem-vs-odm',
    num: '01',
    question: 'What is the difference between OEM and ODM with Stinnzo?',
    answer:
      'OEM puts your brand identity, boot animation, launcher skin, and retail box onto proven Stinnzo or BOS-MINI hardware. ODM covers full bespoke mechanical tooling, custom PCB configurations, and tailored firmware built with our engineering team.',
  },
  {
    id: 'moq-lead',
    num: '02',
    question: 'What are typical minimum order quantities (MOQ) and lead times?',
    answer:
      'OEM custom-branded runs typically begin at 100–250 units per model with sample validation in 7–14 days. Full ODM hardware programs are scoped by display size, tooling requirements, and target rollout schedule.',
  },
  {
    id: 'brands-dealer',
    num: '03',
    question: 'How do I become an authorized dealer for BOS-MINI or Stinnzo?',
    answer:
      'Select Brands Enquiry, enter your store or distribution territory details, and choose your preferred brand lineup. Our partner desk reviews regional coverage and shares dealer pricing tiers.',
  },
  {
    id: 'custom-ui',
    num: '04',
    question: 'Can Stinnzo customize boot logos, launcher UI, and packaging?',
    answer:
      'Yes. We support custom splash logos, tailored Android launcher layouts, laser-etched bezels, and printed retail packaging. List any customization goals inside Extra Notes under OEM / ODM.',
  },
  {
    id: 'compatibility',
    num: '05',
    question: 'Do Stinnzo screens and BOS-MINI units support wireless CarPlay & Android Auto?',
    answer:
      'Yes. Our current Android automotive displays and BOS-MINI smart motorcycle screens (Crystal, Onyx, Neo) support wireless Apple CarPlay, Android Auto, and dual-camera feeds.',
  },
  {
    id: 'warranty',
    num: '06',
    question: 'What warranty and after-sales support is included?',
    answer:
      'Every unit carries factory hardware warranty coverage along with firmware support and installation wiring documentation. Use General Query anytime for model-specific technical help.',
  },
];

type FormState = {
  name: string;
  email: string;
  phone: string;
  company: string;
  brandInterest: string;
  partnershipType: string;
  programType: string;
  productLine: string;
  quantity: string;
  salesReferral: string;
  location: string;
  extraNotes: string;
  topic: string;
  message: string;
};

const INITIAL_FORM: FormState = {
  name: '',
  email: '',
  phone: '',
  company: '',
  brandInterest: 'BOS-MINI (Smart Motorcycle Screens)',
  partnershipType: 'Authorized Dealer / Installer',
  programType: 'OEM — Custom Branding on Existing Hardware',
  productLine: 'Android Head Units (X80 / Diamond / TS7)',
  quantity: '100 – 250 units',
  salesReferral: '',
  location: '',
  extraNotes: '',
  topic: 'Product Specifications & Fitment',
  message: '',
};

const INPUT_BASE =
  'w-full rounded-xl bg-[#191c21] border border-white/20 px-3.5 text-base sm:text-sm text-white placeholder:text-neutral-400 transition-[border-color,box-shadow] duration-200 focus:outline-none focus:border-[#B7D800] focus:ring-2 focus:ring-[#B7D800]/30';

const LABEL_CLASS = 'block text-xs font-semibold tracking-wide text-neutral-200 mb-2';

const FaqCard = memo(function FaqCard({
  openFaqId,
  setOpenFaqId,
  searchQuery,
  setSearchQuery,
}: {
  openFaqId: string;
  setOpenFaqId: (id: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}) {
  const filteredFaqs = COMMON_FAQS.filter(
    (item) =>
      !searchQuery ||
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  function toggleFaq(id: string) {
    setOpenFaqId(openFaqId === id ? '' : id);
  }

  return (
    <aside
      className="lg:col-span-6 bg-[#111316]/85 backdrop-blur-md border border-white/10 rounded-[24px] p-4 sm:p-7 md:p-8 h-full flex flex-col"
      aria-labelledby="common-faqs-title"
    >
      <div className="flex-1 flex flex-col">
        <div>
          <span className="text-[10px] font-semibold tracking-[0.18em] text-[#B7D800]">
            01 · KNOWLEDGE BASE
          </span>
          <h2 id="common-faqs-title" className="text-2xl font-bold tracking-tight text-white mt-1.5">
            Common FAQs
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Quick answers on BOS-MINI partnerships, OEM/ODM specs, and support.
          </p>
        </div>

        <div className="relative mt-5">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topics, OEM/ODM, or support specs..."
            className="h-11 w-full rounded-xl bg-white/[0.04] border border-white/10 pl-10 pr-4 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#B7D800]/50 transition-colors"
          />
        </div>

        <div className="mt-4">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id} className="overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleFaq(item.id)}
                    className={`bg-transparent hover:bg-white/[0.03] border-0 border-b border-white/[0.06] text-left flex items-center justify-between gap-4 w-full px-4 py-3.5 cursor-pointer ${isOpen ? 'rounded-xl bg-white/[0.04] border border-white/10 border-l-2 border-l-[#B7D800] shadow-[inset_4px_0_16px_-8px_rgba(183,216,0,0.25)]' : ''}`}
                  >
                    <span className="shrink-0 text-[11px] font-semibold tracking-[0.14em] text-[#B7D800]">
                      {item.num}
                    </span>
                    <span className="flex-1 text-sm font-medium text-white leading-snug">
                      {item.question}
                    </span>
                    {isOpen ? (
                      <X className="shrink-0 h-5 w-5 text-[#B7D800] stroke-2" />
                    ) : (
                      <ChevronDown className="shrink-0 h-5 w-5 text-neutral-400 stroke-1.5" />
                    )}
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <m.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="px-4"
                      >
                        <p className="py-3 text-sm text-neutral-400 leading-relaxed">
                          {item.answer}
                        </p>
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          ) : (
            <div className="px-4 py-8 text-center">
              <p className="text-sm text-neutral-500">No matching topics found.</p>
            </div>
          )}
        </div>

        <div className="mt-auto pt-5 flex flex-wrap items-center gap-2.5 border-t border-white/[0.06]">
          <span className="text-xs font-semibold text-neutral-300 mr-1">
            Direct Line
          </span>
          <div className="flex flex-wrap gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] border border-white/10 px-3 py-1.5 text-[11px] text-neutral-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#B7D800]" />
              <span>24h Response</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] border border-white/10 px-3 py-1.5 text-[11px] text-neutral-300">
              <Globe className="w-3.5 h-3.5 text-neutral-400" />
              <span>Global Shipping</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] border border-white/10 px-3 py-1.5 text-[11px] text-neutral-300">
              <Settings className="w-3.5 h-3.5 text-neutral-400" />
              <span>Direct Engineering</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
});

const Sidebar = memo(function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-16 flex-col items-center border-r border-white/5 bg-[#0a0b0c] py-6 md:flex" aria-label="Concierge navigation">
      <Link
        href="/"
        aria-label="STINNZO concierge desk"
        className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-white/70 transition-colors hover:border-white/20 hover:text-white"
      >
        <PanelLeft className="h-4 w-4" strokeWidth={1.5} />
      </Link>
      <div className="my-6 h-px w-6 bg-white/10" aria-hidden="true" />
      <nav className="flex flex-1 flex-col items-center gap-3" aria-label="Concierge navigation">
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
        <div className="mt-auto" />
        <button
          type="button"
          aria-label="Chat / Enquiry"
          aria-pressed="true"
          title="Chat / Enquiry"
          className="grid h-10 w-10 place-items-center rounded-xl bg-[#161b10] border border-[#B7D800]/40 text-[#B7D800]"
        >
          <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </nav>
    </aside>
  );
});

const BrandsFieldsPanel = memo(function BrandsFieldsPanel({
  hidden,
  form,
  updateField,
}: {
  hidden: boolean;
  form: FormState;
  updateField: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
}) {
  return (
    <div hidden={hidden} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col">
          <label className={LABEL_CLASS}>Brand of Interest *</label>
          <select
            value={form.brandInterest}
            onChange={(e) => updateField('brandInterest', e.target.value)}
            className={`h-11 ${INPUT_BASE} pr-8 text-xs truncate`}
          >
            <option>BOS-MINI (Smart Motorcycle Screens)</option>
            <option>Stinnzo Hardware Lineup</option>
            <option>Both BOS-MINI &amp; Stinnzo</option>
          </select>
        </div>
        <div className="flex flex-col">
          <label className={LABEL_CLASS}>Partnership Type *</label>
          <select
            value={form.partnershipType}
            onChange={(e) => updateField('partnershipType', e.target.value)}
            className={`h-11 ${INPUT_BASE} pr-8 text-xs truncate`}
          >
            <option>Authorized Dealer / Installer</option>
            <option>Regional Distributor</option>
            <option>Retail Chain / E-Commerce</option>
            <option>Co-Branding / Media</option>
          </select>
        </div>
      </div>
      <div className="flex flex-col">
        <label className={LABEL_CLASS}>Location (City / Country) *</label>
        <input
          type="text"
          required={!hidden}
          value={form.location}
          onChange={(e) => updateField('location', e.target.value)}
          placeholder="City, State / Country"
          className={`h-11 ${INPUT_BASE}`}
        />
      </div>
      <div className="flex flex-col">
        <label className={LABEL_CLASS}>Enquiry Details *</label>
        <textarea
          rows={3}
          required={!hidden}
          value={form.message}
          onChange={(e) => updateField('message', e.target.value)}
          placeholder="Share your territory, showroom setup, or estimated monthly volume…"
          className={`min-h-[88px] py-2.5 resize-none ${INPUT_BASE}`}
        />
      </div>
    </div>
  );
});

const OemFieldsPanel = memo(function OemFieldsPanel({
  hidden,
  form,
  updateField,
}: {
  hidden: boolean;
  form: FormState;
  updateField: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
}) {
  return (
    <div hidden={hidden} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col">
          <label className={LABEL_CLASS}>Program Type *</label>
          <select
            value={form.programType}
            onChange={(e) => updateField('programType', e.target.value)}
            className={`h-11 ${INPUT_BASE} pr-8 text-xs truncate`}
          >
            <option>OEM — Custom Branding on Existing Hardware</option>
            <option>ODM — Full Custom Hardware</option>
          </select>
        </div>
        <div className="flex flex-col">
          <label className={LABEL_CLASS}>Target Product Line *</label>
          <select
            value={form.productLine}
            onChange={(e) => updateField('productLine', e.target.value)}
            className={`h-11 ${INPUT_BASE} pr-8 text-xs truncate`}
          >
            <option>Android Head Units (X80 / Diamond / TS7)</option>
            <option>Smart Motorcycle Screens</option>
            <option>4K &amp; Dual-Lens Dashcams</option>
            <option>LED Lighting &amp; Projectors</option>
            <option>Carbon Audio Systems</option>
            <option>Full Multi-Category Lineup</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col">
          <label className={LABEL_CLASS}>Estimated Quantity (MOQ) *</label>
          <select
            value={form.quantity}
            onChange={(e) => updateField('quantity', e.target.value)}
            className={`h-11 ${INPUT_BASE} pr-8 text-xs truncate`}
          >
            <option>100 – 250 units</option>
            <option>250 – 1,000 units</option>
            <option>1,000 – 5,000 units</option>
            <option>5,000+ units</option>
          </select>
        </div>
        <div className="flex flex-col">
          <label className={LABEL_CLASS}>Sales Referral</label>
          <input
            type="text"
            value={form.salesReferral}
            onChange={(e) => updateField('salesReferral', e.target.value)}
            placeholder="Rep name or referral code (optional)"
            className={`h-11 ${INPUT_BASE}`}
          />
        </div>
      </div>
      <div className="flex flex-col">
        <label className={LABEL_CLASS}>Location *</label>
        <input
          type="text"
          required={!hidden}
          value={form.location}
          onChange={(e) => updateField('location', e.target.value)}
          placeholder="City, State / Country"
          className={`h-11 ${INPUT_BASE}`}
        />
      </div>
      <div className="flex flex-col">
        <label className={LABEL_CLASS}>Extra Notes</label>
        <textarea
          rows={3}
          value={form.extraNotes}
          onChange={(e) => updateField('extraNotes', e.target.value)}
          placeholder="Custom boot animation, launcher UI, packaging specs, target timeline…"
          className={`min-h-[88px] py-2.5 resize-none ${INPUT_BASE}`}
        />
      </div>
    </div>
  );
});

const GeneralFieldsPanel = memo(function GeneralFieldsPanel({
  hidden,
  form,
  updateField,
}: {
  hidden: boolean;
  form: FormState;
  updateField: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
}) {
  return (
    <div hidden={hidden} className="flex flex-col gap-4">
      <div className="flex flex-col">
        <label className={LABEL_CLASS}>Your Message *</label>
        <textarea
          rows={4}
          required={!hidden}
          value={form.message}
          onChange={(e) => updateField('message', e.target.value)}
          placeholder="Ask anything about Stinnzo hardware, fitment, or orders…"
          className={`min-h-[88px] py-2.5 resize-none ${INPUT_BASE}`}
        />
      </div>
    </div>
  );
});

export default function EnquiryStudio() {
  const [activeTab, setActiveTab] = useState<string>('brands');
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [openFaqId, setOpenFaqId] = useState<string>(COMMON_FAQS[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  // Defer the decorative Three.js emblem until the browser has idle time.
  const [showEmblem, setShowEmblem] = useState(false);
  useEffect(() => {
    let timeoutId: number | undefined;
    let idleId: number | undefined;
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(() => setShowEmblem(true), { timeout: 1800 });
    } else {
      timeoutId = window.setTimeout(() => setShowEmblem(true), 900);
    }
    return () => {
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, []);

  const activeIndex = ENQUIRY_TABS.findIndex((t) => t.id === activeTab);
  const currentTab = ENQUIRY_TABS[activeIndex] ?? ENQUIRY_TABS[0];

  const updateField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  function switchTab(nextTab: string) {
    setActiveTab(nextTab);
    setError(null);
    setSubmittedRef(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: activeTab, ...form }),
      });
      const data = (await response.json().catch(() => null)) as {
        referenceId?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.referenceId) {
        setError(data?.error ?? 'Please check the required fields and try again.');
        setSubmitting(false);
        return;
      }

      setSubmittedRef(data.referenceId);
      setSubmitting(false);
    } catch {
      setError('Could not submit right now. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <LazyMotion features={domAnimation}>
      <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <Image
        src="/image.webp"
        alt=""
        fill
        priority
        quality={65}
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0b0c0e]/70 via-[#0b0c0e]/55 to-[#0b0c0e]/85" />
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

    <div className="min-h-screen w-full overflow-x-hidden overflow-y-auto relative z-10 bg-transparent">
      <Sidebar />

      <main className="relative flex flex-col px-5 py-10 md:pl-16">
        <section className="max-w-[1220px] mx-auto w-full pt-10 pb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B7D800]" />
                <span className="text-[11px] font-semibold tracking-[0.18em] text-[#B7D800]">
                  STINNZO CONCIERGE DESK
                </span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight leading-[1.05] text-white">
                Start a{' '}
                <span className="text-[#B7D800]">conversation.</span>
              </h1>
              <p className="text-sm text-neutral-200 max-w-md leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                Partner with BOS-MINI, commission an OEM / ODM hardware line, or ask our technical team directly.
              </p>
            </div>

              <div className="relative w-44 h-44 lg:w-48 lg:h-48 shrink-0 cursor-pointer select-none">
                {showEmblem ? (
                  <EnquiryEmblem3D activeIndex={activeIndex} />
                ) : (
                  <div aria-hidden="true" className="h-full w-full rounded-full border border-white/10 bg-white/[0.02]" />
                )}
              </div>
          </div>
        </section>

        <section className="mt-4 sm:mt-8 lg:mt-12 max-w-[1220px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pb-12">
          <FaqCard
            openFaqId={openFaqId}
            setOpenFaqId={setOpenFaqId}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
          />

          <div
            className="lg:col-span-6 bg-[#111316]/85 backdrop-blur-md border border-white/10 rounded-[24px] p-4 sm:p-7 md:p-8 h-full min-h-[560px] flex flex-col"
          >
            <div className="flex-1 flex flex-col">
              <div>
                <span className="text-[10px] font-semibold tracking-[0.18em] text-[#B7D800]">
                  02 · DIRECT ENQUIRY DESK
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-white mt-1.5">
                  {currentTab.label}
                </h2>
                <p className="text-sm text-neutral-300 leading-relaxed mt-2">{currentTab.note}</p>
              </div>

              <nav className="mt-5 grid grid-cols-3 gap-1 rounded-xl bg-white/[0.04] border border-white/10 p-1" role="tablist" aria-label="Enquiry type">
                {ENQUIRY_TABS.map((tab) => {
                  const isSelected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => switchTab(tab.id)}
                      className={`rounded-lg min-h-11 py-2 px-1 sm:px-2 flex flex-wrap items-center justify-center gap-1.5 text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B7D800] ${
                        isSelected
                          ? `bg-[#B7D800] text-[#0b0d0a] font-semibold border-0`
                          : `bg-transparent border-0 text-neutral-400 hover:text-white`
                      }`}
                    >
                      <span className={`font-bold ${isSelected ? 'text-[#0b0d0a]' : 'text-[#B7D800]'}`}>
                        {tab.num}
                      </span>
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>

              <AnimatePresence>
                {submittedRef ? (
                  <m.div
                    key="submitted"
                    className="mt-5 space-y-3"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <span className="text-xs font-bold tracking-wider text-[#B7D800]">
                      REF · {submittedRef}
                    </span>
                    <h3 className="text-xl font-semibold text-white">Enquiry logged, {form.name}.</h3>
                    <p className="text-sm text-neutral-400 leading-1.6">
                      Your <strong className="text-white">{currentTab.label}</strong> brief is queued under{' '}
                      <strong className="text-white">{submittedRef}</strong>. Our desk will reply to{' '}
                      <strong className="text-white">{form.email}</strong>.
                    </p>
                    <button
                      type="button"
                      className="mt-2 flex items-center gap-2 rounded-lg bg-[#141619]/40 border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/[0.08]"
                      onClick={() => {
                        setForm(INITIAL_FORM);
                        setSubmittedRef(null);
                      }}
                    >
                      <span>New enquiry</span>
                      <span aria-hidden="true">↗</span>
                    </button>
                  </m.div>
                ) : (
                  <form
                    key="enquiry-form"
                    onSubmit={handleSubmit}
                    className="mt-5 flex-1 flex flex-col gap-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col">
                        <label className={LABEL_CLASS}>Full Name *</label>
                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => updateField('name', e.target.value)}
                          placeholder="Your name"
                          className={`h-11 ${INPUT_BASE}`}
                        />
                      </div>
                      <div className="flex flex-col">
                        <label className={LABEL_CLASS}>Email Address *</label>
                        <input
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) => updateField('email', e.target.value)}
                          placeholder="you@company.com"
                          className={`h-11 ${INPUT_BASE}`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col">
                        <label className={LABEL_CLASS}>Phone / WhatsApp *</label>
                        <input
                          type="tel"
                          required
                          value={form.phone}
                          onChange={(e) => updateField('phone', e.target.value)}
                          placeholder="+91 / +1 ..."
                          className={`h-11 ${INPUT_BASE}`}
                        />
                      </div>
                      <div hidden={activeTab === 'general'} className="flex flex-col">
                        <label className={LABEL_CLASS}>
                          {activeTab === 'brands' ? 'Business / Brand Name *' : 'Company / Organization *'}
                        </label>
                        <input
                          type="text"
                          required={activeTab !== 'general'}
                          value={form.company}
                          onChange={(e) => updateField('company', e.target.value)}
                          placeholder="Company or store name"
                          className={`h-11 ${INPUT_BASE}`}
                        />
                      </div>
                      <div hidden={activeTab !== 'general'} className="flex flex-col">
                        <label className={LABEL_CLASS}>Query Topic *</label>
                        <select
                          value={form.topic}
                          onChange={(e) => updateField('topic', e.target.value)}
                          className={`h-11 ${INPUT_BASE} pr-8 text-xs truncate`}
                        >
                          <option>Product Specifications &amp; Fitment</option>
                          <option>Compatibility (CarPlay / Android Auto)</option>
                          <option>Warranty &amp; Technical Support</option>
                          <option>Media / Showroom Access</option>
                          <option>Other</option>
                        </select>
                      </div>
                    </div>

                    <BrandsFieldsPanel
                      hidden={activeTab !== 'brands'}
                      form={form}
                      updateField={updateField}
                    />
                    <OemFieldsPanel
                      hidden={activeTab !== 'oem-odm'}
                      form={form}
                      updateField={updateField}
                    />
                    <GeneralFieldsPanel
                      hidden={activeTab !== 'general'}
                      form={form}
                      updateField={updateField}
                    />

                    {error && (
                      <p role="alert" className="rounded-lg border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">
                        {error}
                      </p>
                    )}

                    <div className="mt-auto pt-1">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="min-h-12 w-full rounded-xl bg-[#B7D800] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B7D800] hover:brightness-105 active:scale-[0.99] text-[#0b0d0a] font-semibold text-sm flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        <span>{submitting ? 'Submitting…' : `Send ${currentTab.label}`}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>
      </main>

      <footer className="max-w-[1220px] mx-auto px-6 md:px-10 py-5 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
        <Link href="/?home=1" aria-label="Stinnzo home" className="flex items-center gap-2">
          <PanelLeft className="h-5 w-5" strokeWidth={1.5} />
          <span className="text-xs font-bold tracking-wider text-white">
            STINNZ<span className="text-[#B7D800]">O</span>
          </span>
        </Link>
        <span className="text-[10px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">
          BRANDS · OEM / ODM · GENERAL ENQUIRY
        </span>
        <a href="#top" className="text-[10px] font-semibold tracking-[0.16em] text-neutral-400 hover:text-white transition-colors">
          BACK TO TOP ↑
        </a>
      </footer>
    </div>
    </LazyMotion>
  );
}
