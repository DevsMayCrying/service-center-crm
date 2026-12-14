import { defineStore } from 'pinia'
import { ref } from 'vue'
export const useConsentStore = defineStore('landing-consent', () => {
  const consent = ref(typeof localStorage !== 'undefined' ? localStorage.getItem('landing-cookie-consent') : null)
  function accept() { consent.value = 'accepted'; localStorage.setItem('landing-cookie-consent', 'accepted') }
  return { consent, accept }
})
