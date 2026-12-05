import type { Metadata } from 'next';
import ProductVisual from './viewer';
import styles from './x80.module.css';

export const metadata: Metadata = { title: 'X80 concept | STINNZO', description: 'Explore the illustrative X80 concept in the STINNZO showroom.' };
const highlights = [
  { number: '01', title: 'A wider perspective', text: 'A panoramic display concept imagined for the dashboard.' },
  { number: '02', title: 'Considered form', text: 'A study of the screen, frame and their place in the cabin.' },
  { number: '03', title: 'Made to explore', text: 'A starting point for a future interactive showroom experience.' },
];
export default function X80Page() {
  return <>
    <header className={styles.header}>
      <a href="/" className={styles.brand} aria-label="Stinnzo home"><svg viewBox="0 0 38 30" aria-hidden="true"><path d="M12 2h25l-5 7H18l-2 3H4zm-8 12h22l-5 6H0zm19-2h11L22 28H1l5-7h11z"/></svg>STINNZO <span>EXPERIENCE</span></a>
      <a href="/#products" className={styles.headerBack}>← <span>Concept collection</span></a>
    </header>
    <main id="top">
      <section className={styles.intro} aria-labelledby="x80-title">
        <div className={styles.introCopy}><p className={styles.eyebrow}><span/> THE CONCEPT COLLECTION / 02</p><h1 id="x80-title">X80<span>.</span></h1><p className={styles.lead}>A wider view of <em>what’s possible.</em></p><p className={styles.description}>Explore an infotainment concept imagined for the space between the dashboard and the road ahead.</p><p className={styles.demoLabel}>CONCEPT RENDER · ILLUSTRATIVE DEMO CONTENT</p><div className={styles.actions}><a className="button light" href="#configure">Configure this concept <span aria-hidden="true">↗</span></a><a className={styles.secondary} href="/#products">← Back to collection</a></div></div>
        <ProductVisual />
      </section>
      <section className={styles.highlights} aria-labelledby="highlights-title"><div className={styles.sectionHead}><div><p className={styles.eyebrow}><span/> A CLOSER LOOK</p><h2 id="highlights-title">An idea in <em>focus.</em></h2></div><p>Illustrative highlights for the X80 concept. These are design ideas, not confirmed specifications.</p></div><div className={styles.highlightGrid}>{highlights.map(item => <article key={item.number} className={styles.highlight}><span>{item.number} / CONCEPT DETAIL</span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div></section>
      <section className={styles.next} id="configure" aria-labelledby="configure-title"><div><p className={styles.eyebrow}><span/> THE NEXT EXPERIENCE</p><h2 id="configure-title">Make it <em>yours.</em></h2></div><div><p>The X80 configurator is coming in a later stage of this prototype. No options are available to select yet.</p><a className={styles.nextLink} href="/#products">Explore the concept collection <span aria-hidden="true">↗</span></a></div></section>
    </main>
    <footer className={styles.footer}><a href="/">STINNZO</a><span>CONCEPT IMAGERY · ILLUSTRATIVE DEMO CONTENT</span><a href="#top">BACK TO TOP ↑</a></footer>
  </>;
}
