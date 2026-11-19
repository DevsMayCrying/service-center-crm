export interface Service { title: string; price: string; category: string }
export const mobileServices: Service[] = [
  { title:'Замена дисплейного модуля iPhone', price:'от 9 900 ₽', category:'iPhone' },
  { title:'Замена аккумулятора iPhone', price:'от 6 900 ₽', category:'iPhone' },
  { title:'Замена стекла дисплея iPad', price:'от 10 900 ₽', category:'iPad' },
  { title:'Замена переднего стекла Apple Watch', price:'от 5 900 ₽', category:'Apple Watch' },
  { title:'Замена дисплея Apple Watch', price:'от 8 900 ₽', category:'Apple Watch' },
  { title:'Замена заднего стекла iPhone', price:'от 6 900 ₽', category:'iPhone' },
]
export const computerServices: Service[] = [
  { title:'Замена матрицы MacBook', price:'от 41 900 ₽', category:'MacBook' },
  { title:'Замена аккумулятора MacBook', price:'от 17 900 ₽', category:'MacBook' },
  { title:'Ремонт материнской платы MacBook', price:'от 20 900 ₽', category:'MacBook' },
  { title:'Комплексная чистка MacBook', price:'от 10 900 ₽', category:'MacBook' },
  { title:'Замена накопителя iMac', price:'от 15 900 ₽', category:'iMac' },
  { title:'Замена оперативной памяти iMac', price:'от 15 900 ₽', category:'iMac' },
]
