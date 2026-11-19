export interface Category { slug: string; title: string; price: string; icon: string }
export const categories: Category[] = [
  { slug: 'iphone', title: 'iPhone', price: 'от 6 900 ₽', icon: '◫' },
  { slug: 'watch', title: 'Apple Watch', price: 'от 5 900 ₽', icon: '◉' },
  { slug: 'ipad', title: 'iPad', price: 'от 10 900 ₽', icon: '▭' },
  { slug: 'macbook', title: 'MacBook', price: 'от 10 900 ₽', icon: '▰' },
  { slug: 'imac', title: 'iMac', price: 'от 15 900 ₽', icon: '▣' },
  { slug: 'other', title: 'Дополнительно', price: 'от 1 900 ₽', icon: '+' },
]
