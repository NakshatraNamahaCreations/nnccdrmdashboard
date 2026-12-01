// Thin REST client for the NNC Sales backend (deployed on Vercel).
// Override with VITE_API_URL in a .env file if you run a different backend.
const BASE = import.meta.env.VITE_API_URL || 'https://salesnnccrm.vercel.app/api'

export const COLLECTION_NAMES = [
  'parties', 'items', 'invoices', 'quotations', 'proformas', 'deliveryChallans',
  'creditNotes', 'purchases', 'purchaseOrders', 'debitNotes', 'paymentsIn',
  'paymentsOut', 'expenses', 'ewayBills', 'bankAccounts',
]

async function request(path, options) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`${res.status} ${text}`)
  }
  return res.json()
}

export const api = {
  list: (name) => request(`/${name}`),
  create: (name, item) => request(`/${name}`, { method: 'POST', body: JSON.stringify(item) }),
  update: (name, id, patch) => request(`/${name}/${id}`, { method: 'PUT', body: JSON.stringify(patch) }),
  remove: (name, id) => request(`/${name}/${id}`, { method: 'DELETE' }),
  getSettings: () => request('/settings'),
  saveSettings: (patch) => request('/settings', { method: 'PUT', body: JSON.stringify(patch) }),
  reset: () => request('/admin/reset', { method: 'POST' }),

  // Load every collection + settings in one shot (used on app start).
  async bootstrap() {
    const results = await Promise.all(COLLECTION_NAMES.map((n) => api.list(n)))
    const collections = Object.fromEntries(COLLECTION_NAMES.map((n, i) => [n, results[i]]))
    const settings = await api.getSettings()
    return { collections, settings }
  },
}
