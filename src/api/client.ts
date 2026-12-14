import axios from 'axios'
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 10000, withCredentials: true })
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('service-phone-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
api.interceptors.response.use((response) => response, (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    localStorage.removeItem('service-phone-token')
    localStorage.removeItem('service-phone-user')
  }
  return Promise.reject(error)
})
