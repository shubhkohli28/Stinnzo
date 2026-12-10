import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import ProductPage, { concepts } from '../../products/product-page';

type Props = { params: Promise<{ concept: string }> };

export function generateStaticParams() {
  return Object.keys(concepts).map(concept => ({ concept }));
}

function getConcept(concept: string) {
  if (!Object.hasOwn(concepts, concept)) notFound();
  return concept as keyof typeof concepts;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = getConcept((await params).concept);
  return { title: `${concepts[id].name} concept | STINNZO`, description: concepts[id].description };
}

export default async function Concept({ params }: Props) {
  const id = getConcept((await params).concept);
  if (id === 'x80') redirect('/products/x80');
  return <ProductPage id={id} />;
}
