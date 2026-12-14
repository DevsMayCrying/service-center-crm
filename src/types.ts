export type UserRole = 'client' | 'staff' | 'admin'
export interface AppUser { id: string; email: string; name: string; phone?: string | null; role: UserRole }
export type OrderStatus = 'new' | 'diagnostics' | 'repair' | 'ready' | 'issued' | 'cancelled'
export interface OrderStatusHistory { id: string; from: OrderStatus | null; to: OrderStatus; comment: string | null; createdAt: string }
export interface OrderTask { id: string; title: string; completed: boolean; assignedToId: string | null; assignee: { id: string; name: string } | null }
export interface OrderFeedback { id: string; orderId: string; userId: string | null; rating: number; comment: string | null; createdAt: string }
export interface StaffMember { id: string; name: string; role: 'ADMIN' | 'TECHNICIAN' }
export interface ServiceOrder {
  id: string
  number: number
  customer: string
  customerName: string
  phone: string
  device: string
  issue: string
  status: OrderStatus
  date: string
  price: number
  amount: number
  notes: string | null
  assignedTo: StaffMember | null
  tasks: OrderTask[]
  history: OrderStatusHistory[]
  feedback?: OrderFeedback | null
}
