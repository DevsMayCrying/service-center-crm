import { api } from '../api/client'
import type { LeadPayload } from '../types/lead'
export async function submitLead(payload: LeadPayload) {
  const endpoint = (import.meta.env.VITE_LEAD_ENDPOINT as string | undefined) || '/public/leads'
  const { data } = await api.post(endpoint, payload)
  return data
}
