export interface Category { slug: string; title: string; image: string }
export const categories: Category[] = [
  { slug: 'iphone', title: 'iPhone', image: '/img/iphone.webp' },
  { slug: 'watch', title: 'Apple Watch', image: '/img/apple-watch.webp' },
  { slug: 'ipad', title: 'iPad', image: '/img/ipad.webp' },
  { slug: 'macbook', title: 'MacBook', image: '/img/macbook.webp' },
  { slug: 'imac', title: 'iMac', image: '/img/imac.webp' },
  { slug: 'other', title: 'Дополнительно', image: '/img/other.webp' },
]
