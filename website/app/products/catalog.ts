export type ProductCategory = 'android' | 'other';

export type Product = {
  name: string;
  label: string;
  image: string;
  description: string;
  href: string;
  category: ProductCategory;
};

export const products = [
  {
    name: 'Diamond',
    label: '01 / THE DETAIL',
    image: '/collection/diamond.webp',
    description: 'A study in form and finish.',
    href: '/showroom/diamond',
    category: 'android',
  },
  {
    name: 'X80',
    label: '02 / THE DISPLAY',
    image: '/collection/x80.webp',
    description: 'A wider view of what’s possible.',
    href: '/products/x80',
    category: 'android',
  },
  {
    name: 'TS7',
    label: '03 / THE ENGINEERING',
    image: '/collection/ts7.webp',
    description: 'A closer look behind the screen.',
    href: '/showroom/ts7',
    category: 'android',
  },
] satisfies Product[];
