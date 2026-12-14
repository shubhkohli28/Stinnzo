'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import EnquiryEmblem3D from './enquiry-emblem-3d';
import styles from '../app/landing.module.css';

type EnquiryTab = 'brands' | 'oem-odm' | 'general';

const ENQUIRY_TABS: { id: EnquiryTab; num: string; label: string; note: string }[] = [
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

export default function EnquiryStudio() {
  const [activeTab, setActiveTab] = useState<EnquiryTab>('brands');
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [openFaqId, setOpenFaqId] = useState<string>(COMMON_FAQS[0].id);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const activeIndex = ENQUIRY_TABS.findIndex((t) => t.id === activeTab);
  const currentTab = ENQUIRY_TABS[activeIndex] ?? ENQUIRY_TABS[0];

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function switchTab(nextTab: EnquiryTab) {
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
    <main className={styles.enquiryStudioMain}>
      {/* Editorial Hero Band with interactive 3D emblem */}
      <section className={styles.enquiryHeroBand}>
        <div className={styles.enquiryHeroCopy}>
          <span className={styles.enquiryKicker}>STINNZO CONCIERGE DESK</span>
          <h1 className={styles.enquiryHeroTitle}>
            Start a <em>conversation.</em>
          </h1>
          <p className={styles.enquiryHeroLead}>
            Partner with BOS-MINI, commission an OEM / ODM hardware line, or ask our technical team directly.
          </p>
        </div>

        <div className={styles.enquiryHeroDial}>
          <EnquiryEmblem3D activeIndex={activeIndex} />
        </div>
      </section>

      {/* Clear Two-Part Split: Left = Common FAQs | Right = 3 Enquiry Options + Form */}
      <section className={styles.enquirySplit}>
        {/* Left Part: Common FAQs */}
        <aside className={styles.enquiryFaqLeft} aria-labelledby="common-faqs-title">
          <div className={styles.enquiryColumnHead}>
            <span className={styles.enquiryPartLabel}>01 · KNOWLEDGE BASE</span>
            <h2 id="common-faqs-title">Common FAQs</h2>
            <p>Quick answers on BOS-MINI partnerships, OEM/ODM specs, and support.</p>
          </div>

          <div className={styles.editorialFaqList}>
            {COMMON_FAQS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id} className={styles.editorialFaqRow}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                    className={styles.editorialFaqTrigger}
                  >
                    <span className={styles.editorialFaqNum}>{item.num}</span>
                    <span className={styles.editorialFaqQuestion}>{item.question}</span>
                    <span
                      className={
                        isOpen
                          ? `${styles.editorialFaqCross} ${styles.editorialFaqCrossOpen}`
                          : styles.editorialFaqCross
                      }
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className={styles.faqAnswerWrap}
                      >
                        <p className={styles.editorialFaqAnswer}>{item.answer}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Part: Brands Enquiry / OEM-ODM / General Query + Form */}
        <div className={styles.enquiryDeskRight}>
          <div className={styles.enquiryColumnHead}>
            <span className={styles.enquiryPartLabel}>02 · DIRECT ENQUIRY DESK</span>
            <h2>{currentTab.label}</h2>
            <p>{currentTab.note}</p>
          </div>

          <nav className={styles.enquiryTrackNav} role="tablist" aria-label="Enquiry type">
            {ENQUIRY_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => switchTab(tab.id)}
                  className={isSelected ? `${styles.enquiryTrackBtn} ${styles.enquiryTrackBtnActive}` : styles.enquiryTrackBtn}
                >
                  <span className={styles.enquiryTrackNum}>{tab.num}</span>
                  <span className={styles.enquiryTrackLabel}>{tab.label}</span>
                  {isSelected && (
                    <motion.span
                      layoutId="enquiryRule"
                      className={styles.enquiryTrackRule}
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <AnimatePresence mode="wait">
            {submittedRef ? (
              <motion.div
                key="submitted"
                className={styles.enquiryReceipt}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className={styles.enquiryReceiptCode}>REF · {submittedRef}</span>
                <h3>Enquiry logged, {form.name}.</h3>
                <p>
                  Your <strong>{currentTab.label}</strong> brief is queued under <strong>{submittedRef}</strong>. Our desk will reply to <strong>{form.email}</strong>.
                </p>
                <button
                  type="button"
                  className={styles.enquiryActionBtn}
                  onClick={() => {
                    setForm(INITIAL_FORM);
                    setSubmittedRef(null);
                  }}
                >
                  <span>New enquiry</span>
                  <span aria-hidden="true">↗</span>
                </button>
              </motion.div>
            ) : (
              <motion.form
                key={activeTab}
                onSubmit={handleSubmit}
                className={styles.editorialForm}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className={styles.editorialRow}>
                  <label className={styles.editorialField}>
                    <span>Full Name *</span>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="Your name"
                    />
                  </label>

                  <label className={styles.editorialField}>
                    <span>Email Address *</span>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="you@company.com"
                    />
                  </label>
                </div>

                <div className={styles.editorialRow}>
                  <label className={styles.editorialField}>
                    <span>Phone / WhatsApp {activeTab === 'general' ? '(Optional)' : '*'}</span>
                    <input
                      type="tel"
                      required={activeTab !== 'general'}
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="+91 / +1 ..."
                    />
                  </label>

                  {activeTab !== 'general' ? (
                    <label className={styles.editorialField}>
                      <span>{activeTab === 'brands' ? 'Business / Brand Name *' : 'Company / Organization *'}</span>
                      <input
                        type="text"
                        required
                        value={form.company}
                        onChange={(e) => updateField('company', e.target.value)}
                        placeholder="Company or store name"
                      />
                    </label>
                  ) : (
                    <label className={styles.editorialField}>
                      <span>Query Topic *</span>
                      <select
                        value={form.topic}
                        onChange={(e) => updateField('topic', e.target.value)}
                      >
                        <option>Product Specifications &amp; Fitment</option>
                        <option>Compatibility (CarPlay / Android Auto)</option>
                        <option>Warranty &amp; Technical Support</option>
                        <option>Media / Showroom Access</option>
                        <option>Other</option>
                      </select>
                    </label>
                  )}
                </div>

                {activeTab === 'brands' && (
                  <>
                    <div className={styles.editorialRow}>
                      <label className={styles.editorialField}>
                        <span>Brand of Interest *</span>
                        <select
                          value={form.brandInterest}
                          onChange={(e) => updateField('brandInterest', e.target.value)}
                        >
                          <option>BOS-MINI (Smart Motorcycle Screens)</option>
                          <option>Stinnzo Hardware Lineup</option>
                          <option>Both BOS-MINI &amp; Stinnzo</option>
                        </select>
                      </label>

                      <label className={styles.editorialField}>
                        <span>Partnership Type *</span>
                        <select
                          value={form.partnershipType}
                          onChange={(e) => updateField('partnershipType', e.target.value)}
                        >
                          <option>Authorized Dealer / Installer</option>
                          <option>Regional Distributor</option>
                          <option>Retail Chain / E-Commerce</option>
                          <option>Co-Branding / Media</option>
                        </select>
                      </label>
                    </div>

                    <label className={styles.editorialField}>
                      <span>Location (City / Country) *</span>
                      <input
                        type="text"
                        required
                        value={form.location}
                        onChange={(e) => updateField('location', e.target.value)}
                        placeholder="City, State / Country"
                      />
                    </label>

                    <label className={styles.editorialField}>
                      <span>Enquiry Details *</span>
                      <textarea
                        rows={3}
                        required
                        value={form.message}
                        onChange={(e) => updateField('message', e.target.value)}
                        placeholder="Share your territory, showroom setup, or estimated monthly volume..."
                      />
                    </label>
                  </>
                )}

                {activeTab === 'oem-odm' && (
                  <>
                    <div className={styles.editorialRow}>
                      <label className={styles.editorialField}>
                        <span>Program Type *</span>
                        <select
                          value={form.programType}
                          onChange={(e) => updateField('programType', e.target.value)}
                        >
                          <option>OEM — Custom Branding on Existing Hardware</option>
                          <option>ODM — Full Custom Hardware &amp; Software</option>
                        </select>
                      </label>

                      <label className={styles.editorialField}>
                        <span>Target Product Line *</span>
                        <select
                          value={form.productLine}
                          onChange={(e) => updateField('productLine', e.target.value)}
                        >
                          <option>Android Head Units (X80 / Diamond / TS7)</option>
                          <option>Smart Motorcycle Screens</option>
                          <option>4K &amp; Dual-Lens Dashcams</option>
                          <option>LED Lighting &amp; Projectors</option>
                          <option>Carbon Audio Systems</option>
                          <option>Full Multi-Category Lineup</option>
                        </select>
                      </label>
                    </div>

                    <div className={styles.editorialRow}>
                      <label className={styles.editorialField}>
                        <span>Estimated Quantity (MOQ) *</span>
                        <select
                          value={form.quantity}
                          onChange={(e) => updateField('quantity', e.target.value)}
                        >
                          <option>100 – 250 units</option>
                          <option>250 – 1,000 units</option>
                          <option>1,000 – 5,000 units</option>
                          <option>5,000+ units</option>
                        </select>
                      </label>

                      <label className={styles.editorialField}>
                        <span>Sales Referral</span>
                        <input
                          type="text"
                          value={form.salesReferral}
                          onChange={(e) => updateField('salesReferral', e.target.value)}
                          placeholder="Rep name or referral code (optional)"
                        />
                      </label>
                    </div>

                    <label className={styles.editorialField}>
                      <span>Location *</span>
                      <input
                        type="text"
                        required
                        value={form.location}
                        onChange={(e) => updateField('location', e.target.value)}
                        placeholder="City, State / Country"
                      />
                    </label>

                    <label className={styles.editorialField}>
                      <span>Extra Notes</span>
                      <textarea
                        rows={3}
                        value={form.extraNotes}
                        onChange={(e) => updateField('extraNotes', e.target.value)}
                        placeholder="Custom boot animation, launcher UI, packaging specs, target timeline..."
                      />
                    </label>
                  </>
                )}

                {activeTab === 'general' && (
                  <label className={styles.editorialField}>
                    <span>Your Message *</span>
                    <textarea
                      rows={4}
                      required
                      value={form.message}
                      onChange={(e) => updateField('message', e.target.value)}
                      placeholder="Ask anything about Stinnzo hardware, fitment, or orders..."
                    />
                  </label>
                )}

                {error && (
                  <p className={styles.gateError} role="alert">
                    {error}
                  </p>
                )}

                <div className={styles.editorialSubmitRow}>
                  <button type="submit" disabled={submitting} className={styles.enquiryActionBtn}>
                    <span>{submitting ? 'Submitting…' : `Send ${currentTab.label}`}</span>
                    <span className={styles.enquiryActionArrow} aria-hidden="true">↗</span>
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </section>
    </main>
  );
}
