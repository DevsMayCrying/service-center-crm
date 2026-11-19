import axios from 'axios'
import type { LeadPayload } from '../types/lead'
export async function submitLead(payload: LeadPayload) {
  const endpoint = (import.meta.env.VITE_LEAD_ENDPOINT as string | undefined) || '/api/lead'
  // TODO: configure real production endpoint via VITE_LEAD_ENDPOINT
  const response = await axios.post(endpoint, payload)
  return response.data
}
