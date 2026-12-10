import Image from 'next/image';
import Link from 'next/link';
import BrandLogo from './brand-logo';
import Reveal from './reveal';
import HeroDevice from './hero-device';
import { products } from './products/catalog';

const studios = [
  { id: 'explore', name: 'Explore Androids', type: 'MODEL GALLERY', text: 'Browse sample infotainment systems.' },
  { id: 'build', name: 'Build My Android', type: 'HARDWARE CONFIGURATOR', text: 'Choose the components in your system.' },
  { id: 'sim', name: 'Experience Android', type: '3D CABIN & SIMULATOR', text: 'Get in the driver’s seat and try the in-dash Android display.' },
  { id: 'compare', name: 'Compare Technology', type: 'TECHNICAL COMPARISON', text: 'Inspect up to four systems side by side.' },
  { id: 'box', name: 'Build My Box', type: 'PACKAGING STUDIO', text: 'Design a signature retail package.' },
  { id: 'oem', name: 'OEM & ODM Studio', type: 'PRIVATE LABEL', text: 'Develop an illustrative system for your brand.' },
];
export default function Home() { return <>
 <Reveal/><header className="header"><a className="brand" href="/" aria-label="Stinnzo home"><BrandLogo/></a><nav aria-label="Main navigation"><a href="/products">Products</a><a href="/catalog">Large catalog</a><a href="/brands">Brands</a><a href="/studios">The showroom</a><a href="/stinnzo-studio">Studio</a></nav></header>
  <main id="top">
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><i/> THE STINNZO EXPERIENCE <span> / CONCEPT SHOWROOM</span></div><h1>Beyond<br/>the <em>dashboard.</em></h1><p>A new perspective on the space between you and the road.</p><div className="hero-actions"><a className="button light" href="/products">Explore products <span>↗</span></a><a className="text-link" href="/studios">Explore the showroom <span>↗</span></a></div><div className="hero-meta"><span>DESIGNED TO BE EXPLORED</span><span>01 — 03</span></div></div><div className="hero-image"><HeroDevice/><div className="image-label"><span>CONCEPT STUDY / 01</span><strong>X80</strong><small>AN INTERACTIVE SHOWROOM CONCEPT</small></div></div><div className="hero-side">AUTOMOTIVE EXPERIENCE &nbsp; / &nbsp; STINNZO</div></section>
    <section className="products reveal" id="products"><div className="products-heading"><div><div className="eyebrow"><i/> THE CONCEPT COLLECTION</div><h2>Meet the<br/><em>possibilities.</em></h2></div><Link className="products-explore" href="/products">Explore more <span aria-hidden="true">↗</span></Link></div><div className="product-grid">{products.map(p=><article className="product-card" key={p.name}><a className="product-card-link" href={p.href} aria-label={`Explore ${p.name} concept`}><div className="product-image"><span className="product-image-art" style={{backgroundImage:`url(${p.image})`}} aria-hidden="true"/><span className="card-label">{p.label}</span><span className="card-badge">CONCEPT</span></div><div className="product-info"><div><h3>{p.name}</h3><p>{p.description}</p></div><span className="product-number" aria-hidden="true">↗</span></div><span className="card-action">Explore {p.name} concept <span aria-hidden="true">↗</span></span></a></article>)}</div></section>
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
          <a className="studio-card" key={studio.id} href={studio.id === 'oem' ? '/stinnzo-studio' : `/studios?studio=${studio.id}`} aria-labelledby={`studio-${studio.id}`}>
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
    <section className="closing reveal" id="experiences"><div><div className="eyebrow dark"><i/> THE SHOWROOM</div><h2>See the bigger<br/><em>picture.</em></h2></div><div className="closing-copy"><p>From the screen to the details behind it, this is a first look at the Stinnzo experience.</p><a className="button dark-button" href="/studios">Explore the showroom <span>↗</span></a><small>Explore product discovery, system building, simulation, comparison and packaging.</small></div></section>
  </main><footer><a className="brand" href="/"><BrandLogo/></a><span>AN AUTOMOTIVE EXPERIENCE CONCEPT</span><a href="#top">BACK TO TOP ↑</a><small>Concept imagery and illustrative demo content.</small></footer>
</> }
