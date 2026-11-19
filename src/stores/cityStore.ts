import { defineStore } from 'pinia'
import { ref } from 'vue'
export const useCityStore = defineStore('landing-city', () => {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('landing-city') : null
  const city = ref(saved || 'moscow')
  function setCity(value: string) { city.value = value; localStorage.setItem('landing-city', value) }
  return { city, setCity }
})
