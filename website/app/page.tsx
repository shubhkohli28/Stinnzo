import Image from 'next/image';
import Reveal from './reveal';
import HeroDevice from './hero-device';

const studios = [
  { id: 'explore', name: 'Explore Androids', type: 'MODEL GALLERY', text: 'Browse sample infotainment systems.' },
  { id: 'build', name: 'Build My Android', type: 'HARDWARE CONFIGURATOR', text: 'Choose the components in your system.' },
  { id: 'sim', name: 'Experience Android', type: '3D CABIN & SIMULATOR', text: 'Get in the driver’s seat and try the in-dash Android display.' },
  { id: 'compare', name: 'Compare Technology', type: 'TECHNICAL COMPARISON', text: 'Inspect up to four systems side by side.' },
  { id: 'box', name: 'Build My Box', type: 'PACKAGING STUDIO', text: 'Design a signature retail package.' },
  { id: 'oem', name: 'OEM & ODM Studio', type: 'PRIVATE LABEL', text: 'Develop an illustrative system for your brand.' },
];
const products = [
  { name: 'Diamond', label: '01 / THE DETAIL', image: '/collection/diamond.webp', description: 'A study in form and finish.' },
  { name: 'X80', label: '02 / THE DISPLAY', image: '/collection/x80.webp', description: 'A wider view of what’s possible.' },
  { name: 'TS7', label: '03 / THE ENGINEERING', image: '/collection/ts7.webp', description: 'A closer look behind the screen.' },
];
function Mark() { return <span className="mark" aria-hidden="true"><svg viewBox="0 0 38 30"><path d="M12 2h25l-5 7H18l-2 3H4zm-8 12h22l-5 6H0zm19-2h11L22 28H1l5-7h11z"/></svg></span> }
export default function Home() { return <>
  <Reveal/><header className="header"><a className="brand" href="#top" aria-label="Stinnzo home"><Mark/><span>STINNZO</span><small>EXPERIENCE</small></a><nav aria-label="Main navigation"><a href="#story">Our vision</a><a href="#products">Products</a><a href="/studios">The showroom</a></nav><a className="header-link" href="/studios">Open the showroom <span>↗</span></a></header>
  <main id="top">
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><i/> THE STINNZO EXPERIENCE <span> / CONCEPT SHOWROOM</span></div><h1>Beyond<br/>the <em>dashboard.</em></h1><p>A new perspective on the space between you and the road.</p><div className="hero-actions"><a className="button light" href="#products">Explore products <span>↗</span></a><a className="text-link" href="#story">Discover the story <span>↓</span></a></div><div className="hero-meta"><span>DESIGNED TO BE EXPLORED</span><span>01 — 03</span></div></div><div className="hero-image"><HeroDevice/><div className="image-label"><span>CONCEPT STUDY / 01</span><strong>X80</strong><small>AN INTERACTIVE SHOWROOM CONCEPT</small></div></div><div className="hero-side">AUTOMOTIVE EXPERIENCE &nbsp; / &nbsp; STINNZO</div></section>
    <div className="ticker"><span>AN EXPERIENCE IN MOTION</span><span>✳</span><span>CONCEPTS FOR THE ROAD AHEAD</span><span>✳</span><span>EXPLORE THE POSSIBILITIES</span><span>✳</span></div>
    <section className="story reveal" id="story"><div className="section-index"><span>01 / THE IDEA</span><span>THE SPACE IN BETWEEN</span></div><div className="story-main"><div className="eyebrow dark"><i/> A DIFFERENT POINT OF VIEW</div><h2>More than a screen.<br/><em>A part of the journey.</em></h2><div className="story-bottom"><p>The dashboard is where technology meets the everyday. Explore a concept showroom that brings that experience into focus.</p><a className="circle-arrow" href="#products" aria-label="Explore the product concepts">↗</a></div></div></section>
    <section className="products reveal" id="products"><div className="products-heading"><div><div className="eyebrow"><i/> THE CONCEPT COLLECTION</div><h2>Meet the<br/><em>possibilities.</em></h2></div><p>Three perspectives. One place to explore.<br/><span>Concept renders · Illustrative demo content</span></p></div><div className="product-grid">{products.map(p=><article className="product-card" key={p.name}><a className="product-card-link" href={p.name === "X80" ? "/products/x80" : `/showroom/${p.name.toLowerCase()}`} aria-label={`Explore ${p.name} concept`}><div className="product-image"><span className="product-image-art" style={{backgroundImage:`url(${p.image})`}} aria-hidden="true"/><span className="card-label">{p.label}</span><span className="card-badge">CONCEPT</span></div><div className="product-info"><div><h3>{p.name}</h3><p>{p.description}</p></div><span className="product-number" aria-hidden="true">↗</span></div><span className="card-action">Explore {p.name} concept <span aria-hidden="true">↗</span></span></a></article>)}</div></section>
    <section className="studios reveal" id="studios" aria-labelledby="studios-title">
      <div className="studio-heading">
        <div>
          <div className="eyebrow dark"><i/> SIX INTERACTIVE STUDIOS</div>
          <h2 id="studios-title">Choose your<br/><em>experience.</em></h2>
        </div>
        <p>Move from first impressions to detailed choices with six working concept tools.</p>
      </div>
      <div className="studio-grid">
        {studios.map(studio => (
          <a className="studio-card" key={studio.id} href={`/studios?studio=${studio.id}`} aria-labelledby={`studio-${studio.id}`}>
            <div className="studio-card-surface">
              <div className="studio-art">
                <Image
                  src={`/experiences/${studio.id}.webp`}
                  alt=""
                  width={1200}
                  height={600}
                  sizes="(max-width: 540px) 88vw, (max-width: 800px) 44vw, 29vw"
                />
              </div>
              <div className="studio-card-copy">
                <span className="studio-category">{studio.type}</span>
                <div className="studio-card-title">
                  <h3 id={`studio-${studio.id}`}>{studio.name}</h3>
                  <span className="studio-card-arrow" aria-hidden="true" />
                </div>
                <p>{studio.text}</p>
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
    <section className="closing reveal" id="experiences"><div><div className="eyebrow dark"><i/> THE SHOWROOM</div><h2>See the bigger<br/><em>picture.</em></h2></div><div className="closing-copy"><p>From the screen to the details behind it, this is a first look at the Stinnzo experience.</p><a className="button dark-button" href="/studios">Explore all six studios <span>↗</span></a><small>Product discovery, system building, simulation, comparison, packaging and OEM/ODM tools are ready to explore.</small></div></section>
  </main><footer><a className="brand" href="#top"><Mark/><span>STINNZO</span></a><span>AN AUTOMOTIVE EXPERIENCE CONCEPT</span><a href="#top">BACK TO TOP ↑</a><small>Concept imagery and illustrative demo content.</small></footer>
</> }
