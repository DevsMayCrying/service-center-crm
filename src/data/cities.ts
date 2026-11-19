export interface City { id: 'moscow'|'spb'|'nn'; name: string; short: string; address: string; phone: string }
export const cities: City[] = [
  { id: 'moscow', name: 'Москва', short: 'Москва', address: 'ул. Казакова, 7', phone: '+7 495 000-00-00' },
  { id: 'spb', name: 'Санкт-Петербург', short: 'СПб', address: 'ул. Тележная, 25-27', phone: '+7 812 000-00-00' },
  { id: 'nn', name: 'Нижний Новгород', short: 'НН', address: 'ул. Минина, 22/4', phone: '+7 831 000-00-00' },
]
