export interface LeadPayload {
  name: string; messenger: 'Telegram'|'VK'|'Звонок'; username: string; noTelegram: boolean; phone: string;
  device: string; problem: string; preferredTime: string; privacy: boolean; marketing: boolean;
}
