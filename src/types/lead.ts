export interface LeadPayload {
  messenger: 'Telegram'|'WhatsApp'|'Звонок'; username: string; noTelegram: boolean;
  device: string; problem: string; preferredTime: string; privacy: boolean; marketing: boolean;
}
