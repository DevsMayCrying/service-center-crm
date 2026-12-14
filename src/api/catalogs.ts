import { api } from './client'

export interface DeviceType { id: string; name: string; category: string; sortOrder: number; active: boolean }
export interface RepairService { id: string; name: string; description: string | null; price: number; duration: number; active: boolean; deviceType: { id: string; name: string } | null }
export interface Supplier { id: string; name: string; phone: string | null; email: string | null; address: string | null; _count?: { parts: number } }
export interface SparePart { id: string; sku: string | null; name: string; description: string | null; unit: string; price: number; active: boolean; supplier: { id: string; name: string } | null }

export async function listDeviceTypes() { const { data } = await api.get<{ data: DeviceType[] }>('/catalogs/device-types'); return data.data }
export async function createDeviceType(input: { name: string; category: string; sortOrder?: number }) { const { data } = await api.post<{ data: DeviceType }>('/catalogs/device-types', input); return data.data }
export async function deleteDeviceType(id: string) { await api.delete(`/catalogs/device-types/${encodeURIComponent(id)}`) }

export async function listServices() { const { data } = await api.get<{ data: RepairService[] }>('/catalogs/services'); return data.data }
export async function createService(input: { name: string; description?: string; price: number; duration?: number; deviceTypeId?: string | null }) { const { data } = await api.post<{ data: RepairService }>('/catalogs/services', input); return data.data }
export async function deleteService(id: string) { await api.delete(`/catalogs/services/${encodeURIComponent(id)}`) }

export async function listSuppliers() { const { data } = await api.get<{ data: Supplier[] }>('/catalogs/suppliers'); return data.data }
export async function createSupplier(input: { name: string; phone?: string; email?: string; address?: string }) { const { data } = await api.post<{ data: Supplier }>('/catalogs/suppliers', input); return data.data }
export async function deleteSupplier(id: string) { await api.delete(`/catalogs/suppliers/${encodeURIComponent(id)}`) }

export async function listParts() { const { data } = await api.get<{ data: SparePart[] }>('/catalogs/parts'); return data.data }
export async function createPart(input: { name: string; sku?: string; description?: string; unit?: string; price: number; supplierId?: string | null }) { const { data } = await api.post<{ data: SparePart }>('/catalogs/parts', input); return data.data }
export async function deletePart(id: string) { await api.delete(`/catalogs/parts/${encodeURIComponent(id)}`) }
