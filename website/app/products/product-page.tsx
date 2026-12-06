import ProductVisual from './x80/viewer';
import styles from './x80/x80.module.css';

export const concepts = {
  diamond: {
    number: '01', name: 'Diamond', lead: 'A study in', emphasis: 'form and finish.',
    description: 'A faceted display frame and a warm, crystalline interface give the Diamond concept its character.',
    configure: '/studios?studio=build',
    highlights: [
      ['Faceted frame', 'The chamfered metal perimeter catches light around the glass.'],
      ['Crystalline interface', 'A gold-toned geometric motif brings warmth to the dark display.'],
      ['Integrated hardware', 'Rotate the model to see its mounting details and rear connections.'],
    ],
  },
  x80: {
    number: '02', name: 'X80', lead: 'A wider view of', emphasis: 'what’s possible.',
    description: 'Explore an infotainment concept imagined for the space between the dashboard and the road ahead.',
    configure: '/configure/x80',
    highlights: [
      ['A wider perspective', 'A panoramic display concept imagined for the dashboard.'],
      ['Considered form', 'A study of the screen, frame and their place in the cabin.'],
      ['Made to explore', 'Open the hardware studio to explore display, interface and system choices.'],
    ],
  },
  ts7: {
    number: '03', name: 'TS7', lead: 'A closer look', emphasis: 'behind the screen.',
    description: 'Explore a panoramic display paired with a red, finned module that puts the hardware in view.',
    configure: '/studios?studio=build',
    highlights: [
      ['Two-part assembly', 'Inspect the display and electronics module together from different angles.'],
      ['Finned enclosure', 'A red metal housing makes the module’s cooling surfaces easy to see.'],
      ['Connection layout', 'The model shows the connector bank, rear housing and mounting details.'],
    ],
  },
};

export default function ProductPage({ id }: { id: keyof typeof concepts }) {
  const concept = concepts[id];
  const configureLabel = id === 'x80' ? 'Configure this concept' : 'Open hardware studio';

  return <>
    <header className={styles.header}>
      <a href="/" className={styles.brand} aria-label="Stinnzo home"><svg viewBox="0 0 38 30" aria-hidden="true"><path d="M12 2h25l-5 7H18l-2 3H4zm-8 12h22l-5 6H0zm19-2h11L22 28H1l5-7h11z"/></svg>STINNZO <span>EXPERIENCE</span></a>
      <a href="/#products" className={styles.headerBack}>← <span>Concept collection</span></a>
    </header>
    <main id="top">
      <section className={styles.intro} aria-labelledby="concept-title">
        <div className={styles.introCopy}>
          <p className={styles.eyebrow}><span/> THE CONCEPT COLLECTION / {concept.number}</p>
          <h1 id="concept-title">{concept.name}<span>.</span></h1>
          <p className={styles.lead}>{concept.lead} <em>{concept.emphasis}</em></p>
          <p className={styles.description}>{concept.description}</p>
          <div className={styles.actions}>
            <a className="button light" href={concept.configure}>{configureLabel} <span aria-hidden="true">↗</span></a>
            <a className={styles.secondary} href={id === 'x80' ? '/studios?studio=build' : '/studios?studio=explore'}>
              {id === 'x80' ? 'Open hardware studio' : 'Open concept gallery'} ↗
            </a>
          </div>
        </div>
        <ProductVisual key={id} id={id} name={concept.name} />
      </section>
      <section className={styles.highlights} aria-labelledby="highlights-title">
        <div className={styles.sectionHead}>
          <div><p className={styles.eyebrow}><span/> A CLOSER LOOK</p><h2 id="highlights-title">An idea in <em>focus.</em></h2></div>
          <p>Illustrative design highlights for the {concept.name} concept.</p>
        </div>
        <div className={styles.highlightGrid}>
          {concept.highlights.map(([title, description]) => (
            <article key={title} className={styles.highlight}><h3>{title}</h3><p>{description}</p></article>
          ))}
        </div>
      </section>
      <section className={styles.next} id="configure" aria-labelledby="configure-title">
        <div><p className={styles.eyebrow}><span/> THE NEXT EXPERIENCE</p><h2 id="configure-title">Make it <em>yours.</em></h2></div>
        <div>
          <p>Explore illustrative display, finish and interface choices.</p>
          <a className={styles.nextLink} href={concept.configure}>{configureLabel} <span aria-hidden="true">↗</span></a>
          <a className={styles.nextLink} href="/studios?studio=sim">Launch software simulator <span aria-hidden="true">↗</span></a>
        </div>
      </section>
    </main>
    <footer className={styles.footer}><a href="/">STINNZO</a><span>ILLUSTRATIVE CONCEPT MODELS</span><a href="#top">BACK TO TOP ↑</a></footer>
  </>;
}
