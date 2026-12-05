import { notFound, redirect } from 'next/navigation';
const concepts = {
  diamond: { name: 'Diamond', image: '/diamond.webp', description: 'A study in form and finish.' },
  x80: { name: 'X80', image: '/x80.webp', description: 'A wider view of what’s possible.' },
  ts7: { name: 'TS7', image: '/ts7.webp', description: 'A closer look behind the screen.' },
};
export function generateStaticParams() { return Object.keys(concepts).map(concept => ({ concept })); }
export default async function Concept({ params }: { params: Promise<{ concept: string }> }) {
  const { concept } = await params;
  if (concept === 'x80') redirect('/products/x80');
  const item = concepts[concept as keyof typeof concepts];
  if (!item) notFound();
  return <main className="placeholder"><a className="placeholder-back" href="/#products">← Back to concepts</a><div className="placeholder-layout"><div><div className="eyebrow"><i/> CONCEPT SHOWROOM / ILLUSTRATIVE DEMO</div><h1>{item.name}<em> concept.</em></h1><p>{item.description}</p><div className="placeholder-notice"><strong>Explore this concept direction</strong><p>This concept render is illustrative. Use the working gallery and hardware studio to explore the wider STINNZO system.</p></div><div className="concept-actions"><a className="button light" href="/studios?studio=explore">Open concept gallery <span>↗</span></a><a className="button concept-secondary" href="/studios?studio=build">Explore hardware studio <span>↗</span></a></div></div><div className="placeholder-image" role="img" aria-label={`${item.name} concept render`} style={{backgroundImage:`url(${item.image})`}} /></div></main>;
}
