'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import BrandLogo from '../brand-logo';
import CabinStudio from './cabin-studio';
import styles from './showroom.module.css';

const studios = [
  { id: 'explore', number: '01', title: 'Explore Androids', category: 'Model gallery', description: 'Browse sample infotainment systems and concept directions.' },
  { id: 'build', number: '02', title: 'Build My Android', category: 'Configurator', description: 'Choose components and inspect your system as you build.' },
  { id: 'sim', number: '03', title: 'Experience Android', category: 'Cabin & software', description: 'Explore the 3D cabin and try the Android interface.' },
  { id: 'compare', number: '04', title: 'Compare Technology', category: 'Technical comparison', description: 'Compare up to four systems side by side.' },
  { id: 'box', number: '05', title: 'Build My Box', category: 'Packaging studio', description: 'Design a branded retail package and explore its panels.' },
  { id: 'oem', number: '06', title: 'OEM & ODM Studio', category: 'Private label', description: 'Shape a starting brief for a branded product.' },
] as const;

const showroomStudios = studios.filter((studio) => studio.id !== 'oem');
type StudioId = (typeof studios)[number]['id'];

const HARDWARE_FAMILIES = ['TS7', 'T100', 'T133', 'MTK8163', 'T9', 'T5', 'A100', 'NWD8581', 'RK3320'] as const;

const VIEW_MODES = [
  ['front', 'Front'],
  ['rear', 'Rear'],
  ['inside', 'Board'],
  ['exploded', 'Explode'],
] as const;

type HardwarePreview = {
  type: 'stinnzo-hardware-preview';
  route: 'explore' | 'build';
  family: string;
  architecture: string;
  rows: [string, string][];
  view: string;
};

const CABIN_SPECS = [
  ['Display', '10″ In-Cell'],
  ['RAM / Storage', '4 / 64 GB'],
  ['Wireless', 'Wi-Fi + 4G SIM'],
  ['Wireless CarPlay', 'Included'],
  ['Android Auto', 'Included'],
  ['Audio', 'DSP audio'],
  ['Cameras', 'Front, rear + 360°'],
] as const;

const BOX_SPECS = [
  ['Material', 'Recycled corrugated board'],
  ['Dimensions', '28 × 25 × 7 CM'],
  ['Finish', 'Soft-touch laminate'],
  ['Structure', '5-panel tuck-end'],
  ['Print', 'STINNZO / Aurora A1'],
  ['Features', 'CarPlay · 360° · DSP'],
] as const;

export default function StudioShell({ initialStudio, initialConcept, standalone = false }: { initialStudio: string; initialConcept: string; standalone?: boolean }) {
  const first = studios.find((studio) => studio.id === initialStudio)?.id ?? 'explore';
  const [active, setActive] = useState<StudioId>(first);
  const [androidMode, setAndroidMode] = useState<'cabin' | 'software'>('cabin');
  const [filter, setFilter] = useState<string>('TS7');
  const [viewerView, setViewerView] = useState<string>('front');
  const frameRef = useRef<HTMLIFrameElement>(null);
  const cabinRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<HardwarePreview | null>(null);
  const [iframeRoute, setIframeRoute] = useState<StudioId>(first);
  const [iframeReload, setIframeReload] = useState(0);
  const [iframeStatus, setIframeStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [embedHeight, setEmbedHeight] = useState<number | null>(null);
  const iframeRouteRef = useRef<StudioId>(first);
  const viewerZoomRef = useRef(1);
  const showCabin = active === 'sim' && androidMode === 'cabin';
  const activeRef = useRef<StudioId>(first);
  activeRef.current = active;

  const isHardware = active === 'explore' || active === 'build';
  const hardware = preview?.route === active ? preview : null;
  const activeCount = filter === 'all' ? 0 : 1;
  const totalFamilies = HARDWARE_FAMILIES.length;

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const frame = frameRef.current;
      if (event.origin !== window.location.origin || event.source !== frame?.contentWindow) return;
      const data = event.data as HardwarePreview | {
        type: 'stinnzo-box-expand' | 'stinnzo-hardware-filter-change' | 'stinnzo-studio-route' | 'stinnzo-embed-height';
        route?: string;
        family?: string;
        height?: number;
      };
      if (data?.type === 'stinnzo-embed-height') {
        if (typeof data.height === 'number' && Number.isFinite(data.height)) {
          setEmbedHeight(Math.min(5000, Math.max(480, Math.ceil(data.height))));
        }
        return;
      }
      if (data?.type === 'stinnzo-hardware-preview') {
        if (!HARDWARE_FAMILIES.some(id => id === data.family)) return;
        setPreview(data);
        setViewerView(data.view);
        if (data.route === 'build') setFilter(data.family);
        return;
      }
      if (data?.type === 'stinnzo-box-expand') {
        enterFullscreen();
        return;
      }
      if (data?.type === 'stinnzo-hardware-filter-change') {
        setFilter(data.family ?? 'all');
        return;
      }
      if (data?.type !== 'stinnzo-studio-route') return;
      const studio = studios.find((item) => item.id === data.route);
      if (!studio) return;
      if (studio.id === 'sim' && activeRef.current !== 'sim') setAndroidMode('cabin');
      setActive(studio.id);
      iframeRouteRef.current = studio.id;
    }
    window.addEventListener('message', onMessage);
    // The iframe can finish loading before React attaches its message listener.
    frameRef.current?.contentWindow?.postMessage(
      { type: 'stinnzo-hardware-filter', family: 'all' }, window.location.origin
    );
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // An iframe load event alone does not prove that its application rendered.
  useEffect(() => {
    if (iframeStatus !== 'loading') return;
    const timeout = window.setTimeout(() => setIframeStatus('error'), 20000);
    return () => window.clearTimeout(timeout);
  }, [iframeStatus, iframeReload]);

  function selectFamily(family: string) {
    setFilter(family);
    frameRef.current?.contentWindow?.postMessage(
      { type: 'stinnzo-hardware-filter', family }, window.location.origin
    );
  }

  function sendViewerControl(payload: { view?: string; zoom?: number; rotate?: number }) {
    const child = frameRef.current?.contentWindow;
    if (child) child.postMessage({ type: 'stinnzo-viewer-control', ...payload }, window.location.origin);
  }

  function selectView(view: string) {
    setViewerView(view);
    sendViewerControl({ view });
  }

  function rotateViewer() {
    sendViewerControl({ rotate: 30 });
  }

  function zoomViewer(delta: number) {
    const next = Math.min(1.6, Math.max(0.6, viewerZoomRef.current + delta * 0.15));
    viewerZoomRef.current = next;
    sendViewerControl({ zoom: next });
  }

  function selectStudio(id: StudioId) {
    if (id === active) return;
    if (id === 'sim') setAndroidMode('cabin');
    setActive(id);
    setPreview(null);
    setEmbedHeight(null);
    setFilter('all');
    if (iframeRouteRef.current !== id) {
      setIframeStatus('loading');
      iframeRouteRef.current = id;
      setIframeRoute(id);
      setIframeReload((count) => count + 1);
    }
  }

  function configureFamily() {
    const frame = frameRef.current;
    if (!frame || !hardware) return;
    frame.contentWindow?.postMessage(
      { type: 'stinnzo-configure-family', family: hardware.family }, window.location.origin
    );
    frame.focus({ preventScroll: true });
    frame.scrollIntoView({ block: 'nearest' });
  }

  function enterFullscreen() {
    const experience = showCabin ? cabinRef.current : frameRef.current;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void experience?.requestFullscreen?.();
  }

  const selected = studios.find((studio) => studio.id === active)!;
  const isBox = active === 'box';
  const isBuild = active === 'build';
  const isCompare = active === 'compare';
  const panel = isBox
    ? { name: 'Aurora A1', subtitle: 'Recycled corrugated board · 28 × 25 × 7 CM', rows: BOX_SPECS }
    : active === 'sim'
      ? { name: 'TS7', subtitle: 'Octa-core infotainment platform', rows: CABIN_SPECS }
      : {
          name: hardware?.family ?? 'Loading…',
          subtitle: hardware ? `${hardware.architecture} infotainment platform` : '',
          rows: hardware?.rows ?? [],
        };
  const pageTitleId = standalone ? 'stinnzo-studio-title' : 'showroom-title';

  return (
    <>
      <main className={styles.showroomPage} id="top">
        {standalone ? (
          <section className={styles.showroomHero} aria-labelledby={pageTitleId}>
            <p className={styles.showroomKicker}>PRIVATE LABEL PROGRAMME</p>
            <h1 id={pageTitleId} className={styles.showroomTitle}>
              STINNZO Studio<span>.</span>
            </h1>
            <p className={styles.showroomLead}>
              Explore an illustrative OEM/ODM workspace for shaping a product direction across hardware, software, identity and packaging.
            </p>
          </section>
        ) : (
          <section className={`${styles.showroomHero} ${active !== 'explore' ? styles.showroomHeroCompact : ''}`} aria-labelledby={pageTitleId}>
            <p className={styles.showroomKicker}>THE SHOWROOM</p>
            <h1 id={pageTitleId} className={styles.showroomTitle}>
              The showroom<span>.</span>
            </h1>
            <p className={styles.showroomLead}>
              Choose a concept experience and explore the system from product design to software and brand development.
            </p>

            <nav className={styles.showroomStudios} aria-label="Showroom experiences">
              {showroomStudios.map((studio) => (
                <button
                  key={studio.id}
                  type="button"
                  aria-current={active === studio.id ? 'page' : undefined}
                  onClick={() => selectStudio(studio.id)}
                  className={active === studio.id ? `${styles.showroomStudioBtn} ${styles.showroomStudioBtnActive}` : styles.showroomStudioBtn}
                >
                  <span className={styles.showroomStudioNumber}>{studio.number}</span>
                  <span className={styles.showroomStudioCopy}>
                    <span className={styles.showroomStudioTitle}>{studio.title}</span>
                    <span className={styles.showroomStudioCategory}>{studio.category}</span>
                  </span>
                  <span className={styles.showroomStudioArrow} aria-hidden="true">↗</span>
                </button>
              ))}
            </nav>

            {isHardware && (
            <div className={styles.showroomFilters}>
              <span className={styles.showroomFilterLabel}>HARDWARE FAMILIES</span>
              <div className={styles.showroomFilterRow}>
                <button
                  type="button"
                  aria-pressed={filter === 'all'}
                  onClick={() => selectFamily('all')}
                  className={filter === 'all' ? `${styles.showroomFilterPill} ${styles.showroomFilterPillActive}` : styles.showroomFilterPill}
                >
                  <span className={styles.showroomFilterDot} aria-hidden="true" />
                  All
                </button>
                {HARDWARE_FAMILIES.map((family) => (
                  <button
                    key={family}
                    type="button"
                    aria-pressed={filter === family}
                    onClick={() => selectFamily(family)}
                    className={filter === family ? `${styles.showroomFilterPill} ${styles.showroomFilterPillActive}` : styles.showroomFilterPill}
                  >
                    <span className={styles.showroomFilterDot} aria-hidden="true" />
                    {family}
                  </button>
                ))}
              </div>
              <div className={styles.showroomFilterCounter}>
                <span className={styles.showroomFilterCount}>{filter === 'all' ? 'All' : `${activeCount} active`}</span>
                <span aria-hidden="true">·</span>
                <span className={styles.showroomFilterTotal}>{totalFamilies} families</span>
              </div>
            </div>
            )}
          </section>
        )}

        {!standalone && (
          <section className={styles.showroomShowcase} aria-label={selected.title}>
            <div className={styles.showroomShowcaseCard}>
              <div
                className={`${styles.showroomShowcaseGrid} ${active === 'compare' ? styles.compareFull : ''}`}
              >
                <div className={styles.showroomPreview}>
                  {active !== 'compare' && (
                    <div className={styles.showroomPreviewHeader}>
                      <div>
                        <p className={`${styles.showroomSectionLabel} ${isBox ? styles.boxSectionLabel : ''}`}>
                          {isBox ? 'PACKAGING STUDIO' : 'COLLECTION PREVIEW'}
                        </p>
                        <h2 className={styles.showroomPreviewTitle}>{panel.name}</h2>
                      </div>
                      <div className={styles.showroomPreviewActions}>
                        {active === 'sim' && (
                          <div className={styles.showroomModeGroup} role="group" aria-label="Choose Android experience">
                            <button type="button" aria-pressed={androidMode === 'cabin'} onClick={() => setAndroidMode('cabin')}>
                              3D Cabin
                            </button>
                            <button type="button" aria-pressed={androidMode === 'software'} onClick={() => setAndroidMode('software')}>
                              Software
                            </button>
                          </div>
                        )}
                        {!isBox && (
                          <button type="button" onClick={enterFullscreen} className={styles.showroomSpecBtnFrosted}>
                            Expand ↗
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  <div className={`${styles.showroomPreviewFrame} ${isBox ? styles.boxFrame : ''} ${isBuild ? styles.buildFrame : ''} ${isCompare ? styles.compareFrame : ''}`} style={embedHeight && !isBox ? { height: `${embedHeight}px`, minHeight: `${embedHeight}px` } : undefined}>
                    {showCabin && (
                      <div ref={cabinRef} style={{ width: '100%', height: '100%' }}>
                        <CabinStudio />
                      </div>
                    )}
                    <iframe
                      ref={frameRef}
                      key={iframeReload}
                      className={styles.showroomPreviewEmbed}
                      hidden={showCabin}
                      scrolling={isBox ? "auto" : "no"}
                      src={`/STINNZO-Experience.html?embed=1${initialConcept === 'x80' ? '&concept=x80' : ''}#${iframeRoute}`}
                      onLoad={() => {
                        const child = frameRef.current?.contentWindow;
                        if (!child) return;
                        try {
                          const root = child.document.querySelector('#main');
                          if (!root?.firstElementChild) {
                            setIframeStatus('error');
                            return;
                          }
                        } catch {
                          setIframeStatus('error');
                          return;
                        }
                        const hash = child.location.hash.slice(1);
                        if (hash && hash !== iframeRouteRef.current) iframeRouteRef.current = hash as StudioId;
                        if (child.location.hash.slice(1) !== activeRef.current) child.location.hash = activeRef.current;
                        if (isHardware) selectFamily(filter);
                        setIframeStatus('ready');
                      }}
                      onError={() => setIframeStatus('error')}
                      title={`STINNZO ${selected.title} interactive experience`}
                      allow="fullscreen"
                      allowFullScreen
                    />
                    {!showCabin && iframeStatus !== 'ready' && (
                      <div className={styles.showroomEmbedState} data-state={iframeStatus} role="status" aria-live="polite">
                        <div className={styles.showroomLoaderBrand}>
                          <span className={styles.showroomLoaderMark}>S<span>.</span></span>
                          <span>STINNZO <i> / </i> INTERACTIVE STUDIO</span>
                        </div>
                        {iframeStatus === 'loading' ? (
                          <>
                            <div className={styles.showroomLoaderVisual} aria-hidden="true">
                              <span className={styles.showroomLoaderOrbit} />
                              <span className={styles.showroomLoaderCore}>S<span>.</span></span>
                            </div>
                            <p className={styles.showroomLoaderEyebrow}>NOW PREPARING</p>
                            <strong>{selected.title}</strong>
                            <span className={styles.showroomLoaderDescription}>Building your interactive showroom experience.</span>
                            <span className={styles.showroomLoaderTrack} aria-hidden="true"><i /></span>
                            <span className={styles.showroomLoaderFoot}>PLEASE WAIT <i>·</i> THIS MAY TAKE A MOMENT</span>
                          </>
                        ) : (
                          <>
                            <span className={styles.showroomLoaderErrorMark} aria-hidden="true">!</span>
                            <p className={styles.showroomLoaderEyebrow}>CONNECTION INTERRUPTED</p>
                            <strong>We couldn't open this experience.</strong>
                            <span className={styles.showroomLoaderDescription}>Check your connection, then try loading the studio again.</span>
                            <button
                              type="button"
                              onClick={() => {
                                setIframeStatus('loading');
                                setIframeRoute(activeRef.current);
                                iframeRouteRef.current = activeRef.current;
                                setIframeReload(count => count + 1);
                              }}
                            >
                              Retry experience <span aria-hidden="true">↗</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  {!showCabin && active !== 'compare' && active !== 'box' && (
                    <div className={styles.showroomViewerControls}>
                      <div className={styles.showroomViewGroup}>
                        {VIEW_MODES.map(([value, label]) => (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={viewerView === value}
                            onClick={() => selectView(value)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <div className={styles.showroomZoomGroup}>
                        <button type="button" onClick={rotateViewer} aria-label="Rotate 30 degrees">↻</button>
                        <button type="button" onClick={() => zoomViewer(-1)} aria-label="Zoom out">−</button>
                        <button type="button" onClick={() => zoomViewer(1)} aria-label="Zoom in">+</button>
                      </div>
                    </div>
                  )}
                  <div className={styles.showroomPreviewMeta}>
                    <span>NOW EXPLORING / {selected.number}</span>
                    <span aria-hidden="true">·</span>
                    <strong>{active === 'sim' ? (showCabin ? '3D cabin' : 'Software simulator') : selected.category}</strong>
                  </div>
                </div>

                {active !== 'compare' && (
                  <div className={`${styles.showroomSpecs} ${isBox ? styles.boxSpecs : ''}`}>
                    <p className={`${styles.showroomSectionLabel} ${isBox ? styles.boxSectionLabel : ''}`}>
                      {isBox ? 'PACKAGING SPECIFICATION' : 'DEMONSTRATION DATA'}
                    </p>
                    <h2 className={`${styles.showroomPreviewTitle} ${isBox ? styles.boxSpecTitle : ''}`}>
                      {panel.name}
                    </h2>
                    <p className={styles.showroomSpecSubtitle}>
                      {panel.subtitle}
                    </p>
                    <div className={styles.showroomSpecRows}>
                      {panel.rows.map(([label, value]) => (
                        <div key={label} className={styles.showroomSpecRow}>
                          <span className={styles.showroomSpecLabel}>{label}</span>
                          <span className={styles.showroomSpecValue}>{value}</span>
                        </div>
                      ))}
                    </div>
                    {isBox && (
                      <p className={styles.boxSpecNote}>Dieline PDF &amp; MOQ breakdown included</p>
                    )}
                    {active === 'explore' ? (
                      <button
                        type="button"
                        className={`${styles.showroomSpecBtn} ${styles.showroomSpecBtnConfigure}`}
                        disabled={!hardware || (filter !== 'all' && filter !== hardware.family)}
                        onClick={configureFamily}
                      >
                        <span>Configure this family</span>
                        <span aria-hidden="true">↗</span>
                      </button>
                    ) : (
                      <Link href="/enquiry" className={`${styles.showroomSpecBtn} ${styles.showroomSpecBtnConfigure}`}>
                        <span>{isBox ? 'Request packaging spec' : 'Enquire about this system'}</span>
                        <span aria-hidden="true">↗</span>
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        <footer className={styles.showroomFooter}>
          <Link className="brand" href="/?home=1"><BrandLogo/></Link>
          <span>ILLUSTRATIVE CONCEPT EXPERIENCES</span>
          <Link href="/?home=1">BACK TO HOME ↑</Link>
        </footer>
      </main>
    </>
  );
}