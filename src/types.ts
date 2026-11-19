export type UserRole = 'client' | 'staff' | 'admin'
export interface AppUser { id: string; name: string; role: UserRole; telegram?: string }
export interface ServiceOrder { id: string; customer: string; device: string; issue: string; status: string; date: string; price: number }
