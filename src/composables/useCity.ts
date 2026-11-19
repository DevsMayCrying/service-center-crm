import { computed } from 'vue'
import { useCityStore } from '../stores/cityStore'
import { cities } from '../data/cities'
export function useCity() { const store = useCityStore(); const city = computed(() => cities.find((item) => item.id === store.city) || cities[0]!); return { city, setCity: store.setCity } }
