import type { Metadata } from 'next';
import ProductPage, { concepts } from '../product-page';

export const metadata: Metadata = {
  title: 'X80 concept | STINNZO',
  description: concepts.x80.description,
};

export default function X80Page() {
  return <ProductPage id="x80" />;
}
