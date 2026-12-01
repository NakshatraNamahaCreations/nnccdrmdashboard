// Thin REST client for the NNC Sales backend (deployed on Vercel).
// Override with VITE_API_URL in a .env file if you run a different backend.
const BASE = import.meta.env.VITE_API_URL || 'https://salesnnccrm.vercel.app/api'
const TOKEN_KEY = 'nnc_token'

export const COLLECTION_NAMES = [
  'parties', 'items', 'invoices', 'quotations', 'proformas', 'deliveryChallans',
  'creditNotes', 'purchases', 'purchaseOrders', 'debitNotes', 'paymentsIn',
  'paymentsOut', 'expenses', 'ewayBills', 'bankAccounts',
]

// ---- Token storage ----
export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set: (t) => { try { localStorage.setItem(TOKEN_KEY, t) } catch {} },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY) } catch {} },
}

// Fired when the server rejects our token, so the app can return to the login screen.
export const AUTH_EXPIRED_EVENT = 'nnc:auth-expired'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(path, options = {}) {
  const token = tokenStore.get()
  let res
  try {
    res = await fetch(BASE + path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new ApiError('Cannot reach the server. Check your internet connection or API URL.', 0)
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    if (res.status === 401 && token && !path.startsWith('/auth/login')) {
      tokenStore.clear()
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
    throw new ApiError(body.error || `Request failed (${res.status})`, res.status)
  }
  return res.json()
}

export const api = {
  // ---- Auth ----
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => request('/auth/me'),
  changePassword: (currentPassword, newPassword) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),

  // ---- Data ----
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
